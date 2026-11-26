import type {
  AuthResponse,
  Category,
  Collection,
  CollectionDetail,
  CollectionVisibility,
  Connection,
  ConnectionRequestsList,
  DashboardData,
  GlobalSearchResult,
  NotificationItem,
  NotificationList,
  PaginatedResponse,
  Prompt,
  PromptDetail,
  PromptVisibility,
  Tag,
  UserPrivate,
  UserPublic,
} from "@/types";

function getApiBase(): string {
  const raw = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api").trim().replace(/\/+$/, "");
  return raw.endsWith("/api") ? raw : `${raw}/api`;
}

const API_BASE = getApiBase();

const ACCESS_KEY = "promptpop_access_token";
const REFRESH_KEY = "promptpop_refresh_token";

export function getStoredTokens() {
  if (typeof window === "undefined") return { access: null, refresh: null };
  return {
    access: window.localStorage.getItem(ACCESS_KEY),
    refresh: window.localStorage.getItem(REFRESH_KEY),
  };
}

export function setStoredTokens(access: string, refresh: string) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ACCESS_KEY, access);
  window.localStorage.setItem(REFRESH_KEY, refresh);
}

export function clearStoredTokens() {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(ACCESS_KEY);
  window.localStorage.removeItem(REFRESH_KEY);
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;
  const { refresh } = getStoredTokens();
  if (!refresh) return null;

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ refresh_token: refresh }),
      });
      if (!res.ok) {
        clearStoredTokens();
        return null;
      }
      const data: AuthResponse = await res.json();
      setStoredTokens(data.access_token, data.refresh_token);
      return data.access_token;
    } catch {
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

async function request<T>(path: string, options: RequestInit = {}, retry = true): Promise<T> {
  const { access } = getStoredTokens();
  const headers: Record<string, string> = {
    ...(options.body ? { "Content-Type": "application/json" } : {}),
    ...(options.headers as Record<string, string> | undefined),
  };
  if (access) {
    headers["Authorization"] = `Bearer ${access}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    credentials: "include",
  });

  if (res.status === 401 && retry && !path.startsWith("/auth/login") && !path.startsWith("/auth/register")) {
    const newAccess = await refreshAccessToken();
    if (newAccess) {
      return request<T>(path, options, false);
    }
  }

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const errData = await res.json();
      if (typeof errData?.detail === "string") {
        detail = errData.detail;
      } else if (Array.isArray(errData?.detail) && errData.detail[0]?.msg) {
        detail = errData.detail[0].msg;
      }
    } catch {
      // ignore parse errors
    }
    throw new ApiError(detail, res.status);
  }

  if (res.status === 204) return {} as T;
  return res.json();
}

export const api = {
  // Auth
  register: (payload: {
    username: string;
    full_name: string;
    email: string;
    password: string;
    profile_image?: string;
  }) => request<AuthResponse>("/auth/register", { method: "POST", body: JSON.stringify(payload) }),

  login: (payload: { email_or_username: string; password: string }) =>
    request<AuthResponse>("/auth/login", { method: "POST", body: JSON.stringify(payload) }),

  logout: () => request<{ message: string }>("/auth/logout", { method: "POST" }),

  getMe: () => request<UserPrivate>("/auth/me"),

  // Users
  listUsers: (params?: { q?: string; page?: number; page_size?: number }) => {
    const sp = new URLSearchParams();
    if (params?.q) sp.set("q", params.q);
    if (params?.page) sp.set("page", String(params.page));
    if (params?.page_size) sp.set("page_size", String(params.page_size));
    const qs = sp.toString();
    return request<PaginatedResponse<UserPublic>>(`/users${qs ? `?${qs}` : ""}`);
  },

  getUserProfile: (userIdOrUsername: string) => request<UserPublic>(`/users/${encodeURIComponent(userIdOrUsername)}`),

  updateMe: (payload: {
    username?: string;
    full_name?: string;
    bio?: string;
    profile_image?: string;
    notify_on_bookmark?: boolean;
    notify_on_like?: boolean;
  }) => request<UserPrivate>("/users/me", { method: "PATCH", body: JSON.stringify(payload) }),

  getUserPrompts: (userIdOrUsername: string, page = 1, page_size = 12) =>
    request<PaginatedResponse<Prompt>>(
      `/users/${encodeURIComponent(userIdOrUsername)}/prompts?page=${page}&page_size=${page_size}`
    ),

  // Prompts
  listPrompts: (params?: {
    scope?: "discover" | "mine" | "connections" | "all";
    q?: string;
    category?: string;
    ai_tool?: string;
    tag?: string;
    visibility?: PromptVisibility;
    sort?: "newest" | "oldest" | "trending" | "most_liked" | "most_copied";
    page?: number;
    page_size?: number;
  }) => {
    const sp = new URLSearchParams();
    if (params?.scope) sp.set("scope", params.scope);
    if (params?.q) sp.set("q", params.q);
    if (params?.category) sp.set("category", params.category);
    if (params?.ai_tool) sp.set("ai_tool", params.ai_tool);
    if (params?.tag) sp.set("tag", params.tag);
    if (params?.visibility) sp.set("visibility", params.visibility);
    if (params?.sort) sp.set("sort", params.sort);
    if (params?.page) sp.set("page", String(params.page));
    if (params?.page_size) sp.set("page_size", String(params.page_size));
    const qs = sp.toString();
    return request<PaginatedResponse<Prompt>>(`/prompts${qs ? `?${qs}` : ""}`);
  },

  getPrompt: (id: string) => request<PromptDetail>(`/prompts/${id}`),

  createPrompt: (payload: {
    title: string;
    description: string;
    content: string;
    category_id?: string | null;
    category_slug?: string | null;
    ai_tool: string;
    visibility: PromptVisibility;
    tags: string[];
  }) => request<PromptDetail>("/prompts", { method: "POST", body: JSON.stringify(payload) }),

  updatePrompt: (
    id: string,
    payload: {
      title?: string;
      description?: string;
      content?: string;
      category_id?: string | null;
      category_slug?: string | null;
      ai_tool?: string;
      visibility?: PromptVisibility;
      tags?: string[];
    }
  ) => request<PromptDetail>(`/prompts/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),

  deletePrompt: (id: string) => request<{ message: string }>(`/prompts/${id}`, { method: "DELETE" }),

  copyPrompt: (id: string) =>
    request<{ id: string; content: string; copy_count: number }>(`/prompts/${id}/copy`, { method: "POST" }),

  remixPrompt: (id: string) => request<PromptDetail>(`/prompts/${id}/remix`, { method: "POST" }),

  likePrompt: (id: string) => request<Prompt>(`/prompts/${id}/like`, { method: "POST" }),

  unlikePrompt: (id: string) => request<Prompt>(`/prompts/${id}/like`, { method: "DELETE" }),

  bookmarkPrompt: (id: string) => request<Prompt>(`/prompts/${id}/bookmark`, { method: "POST" }),

  unbookmarkPrompt: (id: string) => request<Prompt>(`/prompts/${id}/bookmark`, { method: "DELETE" }),

  listBookmarks: (page = 1, page_size = 12) =>
    request<PaginatedResponse<Prompt>>(`/bookmarks?page=${page}&page_size=${page_size}`),

  // Connections
  sendConnectionRequest: (userId: string) =>
    request<Connection>(`/connections/request/${encodeURIComponent(userId)}`, { method: "POST" }),

  acceptConnectionRequest: (requestId: string) =>
    request<Connection>(`/connections/accept/${requestId}`, { method: "POST" }),

  rejectConnectionRequest: (requestId: string) =>
    request<Connection>(`/connections/reject/${requestId}`, { method: "POST" }),

  cancelConnectionRequest: (requestId: string) =>
    request<Connection>(`/connections/cancel/${requestId}`, { method: "POST" }),

  removeConnection: (userId: string) =>
    request<{ message: string }>(`/connections/${encodeURIComponent(userId)}`, { method: "DELETE" }),

  listConnections: () => request<Connection[]>("/connections"),

  listConnectionRequests: () => request<ConnectionRequestsList>("/connections/requests"),

  // Collections
  createCollection: (payload: {
    name: string;
    description?: string;
    visibility: CollectionVisibility;
    cover_color?: string;
  }) => request<CollectionDetail>("/collections", { method: "POST", body: JSON.stringify(payload) }),

  listCollections: (scope: "mine" | "public" | "user" = "mine", userId?: string) => {
    const sp = new URLSearchParams({ scope });
    if (userId) sp.set("user_id", userId);
    return request<Collection[]>(`/collections?${sp.toString()}`);
  },

  getCollection: (id: string) => request<CollectionDetail>(`/collections/${id}`),

  updateCollection: (
    id: string,
    payload: { name?: string; description?: string; visibility?: CollectionVisibility; cover_color?: string }
  ) => request<CollectionDetail>(`/collections/${id}`, { method: "PATCH", body: JSON.stringify(payload) }),

  deleteCollection: (id: string) => request<{ message: string }>(`/collections/${id}`, { method: "DELETE" }),

  addPromptToCollection: (collectionId: string, promptId: string) =>
    request<{ message: string }>(`/collections/${collectionId}/prompts/${promptId}`, { method: "POST" }),

  removePromptFromCollection: (collectionId: string, promptId: string) =>
    request<{ message: string }>(`/collections/${collectionId}/prompts/${promptId}`, { method: "DELETE" }),

  // Notifications
  listNotifications: (limit = 40) => request<NotificationList>(`/notifications?limit=${limit}`),

  markNotificationRead: (id: string) => request<NotificationItem>(`/notifications/${id}/read`, { method: "PATCH" }),

  markAllNotificationsRead: () => request<{ message: string }>("/notifications/read-all", { method: "PATCH" }),

  // Taxonomy, Dashboard & Search
  listCategories: () => request<Category[]>("/categories"),

  listTags: (limit = 24) => request<Tag[]>(`/tags?limit=${limit}`),

  getDashboard: () => request<DashboardData>("/dashboard"),

  searchGlobal: (q: string, sort: "newest" | "popular" = "newest") =>
    request<GlobalSearchResult>(`/search?q=${encodeURIComponent(q)}&sort=${sort}`),
};
