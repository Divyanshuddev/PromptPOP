export type PromptVisibility = "PRIVATE" | "CONNECTIONS" | "PUBLIC";
export type CollectionVisibility = "PRIVATE" | "PUBLIC";
export type ConnectionStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "CANCELLED";

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  color?: string | null;
  icon?: string | null;
  prompt_count: number;
}

export interface Tag {
  id: string;
  name: string;
  prompt_count: number;
}

export interface UserPublic {
  id: string;
  username: string;
  full_name: string;
  profile_image?: string | null;
  bio?: string | null;
  created_at: string;
  connections_count: number;
  public_prompts_count: number;
  connection_status?: "NONE" | "PENDING_SENT" | "PENDING_RECEIVED" | "ACCEPTED" | null;
  connection_request_id?: string | null;
}

export interface UserPrivate extends UserPublic {
  email: string;
  notify_on_bookmark: boolean;
  notify_on_like: boolean;
  updated_at: string;
}

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  user: UserPrivate;
}

export interface PromptOwnerSummary {
  id: string;
  username: string;
  full_name: string;
  profile_image?: string | null;
}

export interface PromptRemixedFromSummary {
  id: string;
  title: string;
  owner_username?: string | null;
}

export interface PromptVersion {
  id: string;
  version_number: number;
  title: string;
  description: string;
  content: string;
  created_at: string;
}

export interface Prompt {
  id: string;
  title: string;
  description: string;
  content: string;
  category?: Category | null;
  ai_tool: string;
  visibility: PromptVisibility;
  owner_id: string;
  owner: PromptOwnerSummary;
  tags: string[];
  remixed_from_id?: string | null;
  remixed_from?: PromptRemixedFromSummary | null;
  like_count: number;
  copy_count: number;
  bookmark_count: number;
  remix_count: number;
  is_liked: boolean;
  is_bookmarked: boolean;
  is_owner: boolean;
  created_at: string;
  updated_at: string;
}

export interface PromptDetail extends Prompt {
  versions: PromptVersion[];
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface Connection {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: ConnectionStatus;
  other_user: UserPublic;
  created_at: string;
  updated_at: string;
}

export interface ConnectionRequestsList {
  incoming: Connection[];
  outgoing: Connection[];
}

export interface Collection {
  id: string;
  name: string;
  description?: string | null;
  visibility: CollectionVisibility;
  cover_color?: string | null;
  owner_id: string;
  owner: PromptOwnerSummary;
  prompt_count: number;
  is_owner: boolean;
  created_at: string;
  updated_at: string;
}

export interface CollectionDetail extends Collection {
  prompts: Prompt[];
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  link?: string | null;
  is_read: boolean;
  entity_id?: string | null;
  actor?: PromptOwnerSummary | null;
  created_at: string;
}

export interface NotificationList {
  items: NotificationItem[];
  unread_count: number;
  total: number;
}

export interface DashboardStats {
  total_saved_prompts: number;
  public_prompts: number;
  private_prompts: number;
  connections_prompts: number;
  connections_count: number;
  bookmarks_count: number;
  collections_count: number;
  unread_notifications: number;
}

export interface DashboardData {
  stats: DashboardStats;
  recent_prompts: Prompt[];
  recent_bookmarks: Prompt[];
  trending_prompts: Prompt[];
}

export interface GlobalSearchResult {
  prompts: Prompt[];
  users: UserPublic[];
  categories: Category[];
  tags: Tag[];
}
