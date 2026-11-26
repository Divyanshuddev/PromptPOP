import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { PromptVisibility } from "@/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatRelativeDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffSec = Math.floor((now.getTime() - date.getTime()) / 1000);
  if (diffSec < 60) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export const AI_TOOLS = [
  "ChatGPT",
  "Claude",
  "Gemini",
  "Midjourney",
  "DALL-E",
  "Cursor",
  "Perplexity",
  "Stable Diffusion",
  "Suno",
  "Other",
] as const;

export function getToolBadgeStyle(tool: string): string {
  const normalized = tool.toLowerCase();
  if (normalized.includes("claude")) return "bg-[#DCCBFF] text-[#101027]";
  if (normalized.includes("chatgpt") || normalized.includes("gpt")) return "bg-[#C7FF6B] text-[#101027]";
  if (normalized.includes("gemini")) return "bg-[#38BDF8] text-[#101027]";
  if (normalized.includes("midjourney") || normalized.includes("dall")) return "bg-[#FF4FD8] text-white";
  if (normalized.includes("cursor")) return "bg-[#8B5CF6] text-white";
  return "bg-[#FFF9F0] text-[#101027]";
}

export function getVisibilityMeta(vis: PromptVisibility) {
  switch (vis) {
    case "PUBLIC":
      return { label: "PUBLIC", color: "bg-[#C7FF6B] text-[#101027]", hint: "Visible to everyone" };
    case "CONNECTIONS":
      return { label: "CONNECTIONS", color: "bg-[#38BDF8] text-[#101027]", hint: "Visible to accepted connections" };
    case "PRIVATE":
    default:
      return { label: "PRIVATE", color: "bg-[#DCCBFF] text-[#101027]", hint: "Only visible to you" };
  }
}

export function getAvatarUrl(username: string, image?: string | null): string {
  if (image && image.trim().length > 0) return image;
  return `https://api.dicebear.com/9.x/pixel-art/svg?seed=${encodeURIComponent(username)}`;
}
