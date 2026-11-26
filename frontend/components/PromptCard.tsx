"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  Bookmark,
  Check,
  Copy,
  Eye,
  FolderPlus,
  GitFork,
  Heart,
  Lock,
  Sparkles,
  Users,
  Globe,
} from "lucide-react";
import { api } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { cn, formatRelativeDate, getToolBadgeStyle, getVisibilityMeta } from "@/lib/utils";
import type { Collection, Prompt } from "@/types";
import { RetroAvatar } from "./ui/RetroAvatar";
import { RetroBadge } from "./ui/RetroPrimitives";

export function PromptCard({
  prompt: initialPrompt,
  onUpdated,
  onRemovedFromCollection,
}: {
  prompt: Prompt;
  onUpdated?: (updated: Prompt) => void;
  onRemovedFromCollection?: (promptId: string) => void;
}) {
  const [prompt, setPrompt] = useState<Prompt>(initialPrompt);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showColPicker, setShowColPicker] = useState(false);
  const [collections, setCollections] = useState<Collection[]>([]);
  const { user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();

  React.useEffect(() => {
    setPrompt(initialPrompt);
  }, [initialPrompt]);

  const vis = getVisibilityMeta(prompt.visibility);
  const VisIcon = prompt.visibility === "PUBLIC" ? Globe : prompt.visibility === "CONNECTIONS" ? Users : Lock;

  const handleCopy = async () => {
    try {
      const res = await api.copyPrompt(prompt.id);
      await navigator.clipboard.writeText(res.content);
      const updated = { ...prompt, copy_count: res.copy_count };
      setPrompt(updated);
      onUpdated?.(updated);
      setCopied(true);
      toast({ title: "Copied to clipboard!", description: "Prompt payload ready to paste." });
      setTimeout(() => setCopied(false), 1800);
    } catch {
      await navigator.clipboard.writeText(prompt.content);
      toast({ title: "Copied to clipboard!" });
    }
  };

  const handleLike = async () => {
    if (!user) {
      toast({ title: "Sign in required", description: "Log in to like prompts.", kind: "info" });
      router.push("/login");
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const updated = prompt.is_liked ? await api.unlikePrompt(prompt.id) : await api.likePrompt(prompt.id);
      setPrompt(updated);
      onUpdated?.(updated);
    } catch (err: unknown) {
      toast({ title: "Could not update like", description: (err as Error).message, kind: "error" });
    } finally {
      setBusy(false);
    }
  };

  const handleBookmark = async () => {
    if (!user) {
      toast({ title: "Sign in required", description: "Log in to bookmark prompts.", kind: "info" });
      router.push("/login");
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const updated = prompt.is_bookmarked
        ? await api.unbookmarkPrompt(prompt.id)
        : await api.bookmarkPrompt(prompt.id);
      setPrompt(updated);
      onUpdated?.(updated);
      toast({
        title: updated.is_bookmarked ? "Saved to Bookmarks" : "Removed from Bookmarks",
        kind: "success",
      });
    } catch (err: unknown) {
      toast({ title: "Could not update bookmark", description: (err as Error).message, kind: "error" });
    } finally {
      setBusy(false);
    }
  };

  const handleRemix = async () => {
    if (!user) {
      toast({ title: "Sign in required", description: "Log in to remix prompts.", kind: "info" });
      router.push("/login");
      return;
    }
    try {
      const remixed = await api.remixPrompt(prompt.id);
      toast({ title: "Prompt Remixed!", description: "Saved a private remix to your library." });
      router.push(`/prompts/${remixed.id}/edit`);
    } catch (err: unknown) {
      toast({ title: "Remix failed", description: (err as Error).message, kind: "error" });
    }
  };

  const openCollectionPicker = async () => {
    if (!user) {
      router.push("/login");
      return;
    }
    if (!showColPicker) {
      try {
        const cols = await api.listCollections("mine");
        setCollections(cols);
      } catch {
        setCollections([]);
      }
    }
    setShowColPicker((s) => !s);
  };

  const addToCol = async (colId: string, colName: string) => {
    try {
      await api.addPromptToCollection(colId, prompt.id);
      toast({ title: "Added to collection", description: colName });
      setShowColPicker(false);
    } catch (err: unknown) {
      toast({ title: "Note", description: (err as Error).message, kind: "info" });
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
      className="relative rounded-2xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-white dark:bg-[#18183A] shadow-retro dark:shadow-[4px_4px_0px_#8B5CF6] hover:shadow-retro-lg dark:hover:shadow-[6px_6px_0px_#FF4FD8] transition-all flex flex-col justify-between overflow-hidden"
    >
      {/* Top chrome strip */}
      <div className="px-4 py-2.5 bg-gradient-to-r from-[#DCCBFF]/70 via-[#FFF9F0] to-[#38BDF8]/25 dark:from-[#262658] dark:via-[#1C1C44] dark:to-[#1E2E5C] border-b-2 border-[#101027] dark:border-[#8B5CF6] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 flex-wrap">
          <RetroBadge colorClass={getToolBadgeStyle(prompt.ai_tool)}>
            <Sparkles className="w-3 h-3" />
            {prompt.ai_tool}
          </RetroBadge>
          {prompt.category && (
            <RetroBadge colorClass="bg-[#FFF9F0] dark:bg-[#101027] text-[#101027] dark:text-[#FFF9F0]">
              {prompt.category.name}
            </RetroBadge>
          )}
        </div>
        <RetroBadge colorClass={vis.color} className="shrink-0">
          <VisIcon className="w-3 h-3" />
          <span className="hidden sm:inline">{vis.label}</span>
        </RetroBadge>
      </div>

      {/* Body */}
      <div className="p-4 flex-1 flex flex-col gap-3">
        <div>
          <Link href={`/prompts/${prompt.id}`} className="group block">
            <h3 className="font-display font-bold text-lg text-[#101027] dark:text-[#FFF9F0] group-hover:text-[#8B5CF6] dark:group-hover:text-[#C7FF6B] transition-colors line-clamp-1">
              {prompt.title}
            </h3>
          </Link>
          <p className="text-sm text-[#101027]/75 dark:text-[#DCCBFF]/85 mt-1 line-clamp-2 leading-relaxed">
            {prompt.description}
          </p>
        </div>

        {/* Code-style prompt preview */}
        <div className="rounded-xl border-[1.5px] border-[#101027] dark:border-[#38BDF8]/50 bg-[#101027] dark:bg-[#09091A] text-[#FFF9F0] p-3 font-mono text-xs leading-relaxed line-clamp-3 relative">
          <span className="text-[#C7FF6B] select-none">&gt;_ </span>
          {prompt.content}
        </div>

        {/* Tags */}
        {prompt.tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {prompt.tags.slice(0, 4).map((tag) => (
              <Link
                key={tag}
                href={`/discover?tag=${encodeURIComponent(tag)}`}
                className="text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md bg-[#FFF9F0] dark:bg-[#232352] text-[#101027] dark:text-[#DCCBFF] border border-[#101027]/30 dark:border-[#8B5CF6]/50 hover:border-[#101027] hover:bg-[#C7FF6B] dark:hover:bg-[#C7FF6B] dark:hover:text-[#101027] transition-colors"
              >
                #{tag}
              </Link>
            ))}
          </div>
        )}

        {prompt.remixed_from && (
          <div className="text-[11px] font-mono text-[#8B5CF6] dark:text-[#38BDF8] flex items-center gap-1">
            <GitFork className="w-3 h-3" />
            Remixed from{" "}
            <Link href={`/prompts/${prompt.remixed_from.id}`} className="underline font-bold">
              {prompt.remixed_from.title}
            </Link>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="px-4 py-3 border-t-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#141432] flex flex-wrap items-center justify-between gap-2">
        <Link href={`/profile/${prompt.owner.username}`} className="flex items-center gap-2 group min-w-0">
          <RetroAvatar
            username={prompt.owner.username}
            profileImage={prompt.owner.profile_image}
            size={28}
            className="w-7 h-7 rounded-lg border-[1.5px] border-[#101027] dark:border-[#8B5CF6] bg-[#DCCBFF] object-cover shrink-0"
          />
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#101027] dark:text-[#FFF9F0] group-hover:text-[#FF4FD8] truncate">
              @{prompt.owner.username}
            </p>
            <p className="text-[10px] font-mono text-[#101027]/60 dark:text-[#DCCBFF]/70">
              {formatRelativeDate(prompt.created_at)}
            </p>
          </div>
        </Link>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={handleLike}
            title="Like prompt"
            className={cn(
              "inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border-[1.5px] border-[#101027] dark:border-[#8B5CF6] text-xs font-mono font-bold transition-colors",
              prompt.is_liked
                ? "bg-[#FF4FD8] text-white"
                : "bg-white dark:bg-[#1E1E46] hover:bg-[#FF4FD8]/20 text-[#101027] dark:text-[#FFF9F0]"
            )}
          >
            <Heart className={cn("w-3.5 h-3.5", prompt.is_liked && "fill-current")} />
            {prompt.like_count}
          </button>

          <button
            type="button"
            onClick={handleBookmark}
            title="Bookmark prompt"
            className={cn(
              "inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border-[1.5px] border-[#101027] dark:border-[#8B5CF6] text-xs font-mono font-bold transition-colors",
              prompt.is_bookmarked
                ? "bg-[#8B5CF6] text-white"
                : "bg-white dark:bg-[#1E1E46] hover:bg-[#DCCBFF] dark:hover:bg-[#2E2E68] text-[#101027] dark:text-[#FFF9F0]"
            )}
          >
            <Bookmark className={cn("w-3.5 h-3.5", prompt.is_bookmarked && "fill-current")} />
          </button>

          <button
            type="button"
            onClick={handleCopy}
            title="Copy prompt content"
            className={cn(
              "inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border-[1.5px] border-[#101027] dark:border-[#8B5CF6] text-xs font-mono font-bold transition-colors",
              copied
                ? "bg-[#C7FF6B] text-[#101027]"
                : "bg-white dark:bg-[#1E1E46] hover:bg-[#C7FF6B] dark:hover:bg-[#C7FF6B] text-[#101027] dark:text-[#FFF9F0] dark:hover:text-[#101027]"
            )}
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{prompt.copy_count}</span>
          </button>

          <button
            type="button"
            onClick={handleRemix}
            title="Remix prompt"
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border-[1.5px] border-[#101027] dark:border-[#8B5CF6] bg-white dark:bg-[#1E1E46] hover:bg-[#38BDF8]/30 text-xs font-mono font-bold text-[#101027] dark:text-[#FFF9F0] transition-colors"
          >
            <GitFork className="w-3.5 h-3.5" />
          </button>

          {user && (
            <button
              type="button"
              onClick={openCollectionPicker}
              title="Add to collection"
              className="inline-flex items-center px-2 py-1.5 rounded-lg border-[1.5px] border-[#101027] dark:border-[#8B5CF6] bg-white dark:bg-[#1E1E46] hover:bg-[#DCCBFF] dark:hover:bg-[#2E2E68] text-xs font-mono font-bold text-[#101027] dark:text-[#FFF9F0] transition-colors"
            >
              <FolderPlus className="w-3.5 h-3.5" />
            </button>
          )}

          <Link
            href={`/prompts/${prompt.id}`}
            title="View details"
            className="inline-flex items-center px-2 py-1.5 rounded-lg border-[1.5px] border-[#101027] dark:border-[#38BDF8] bg-[#101027] dark:bg-[#8B5CF6] text-[#FFF9F0] hover:bg-[#8B5CF6] dark:hover:bg-[#FF4FD8] text-xs font-mono font-bold transition-colors"
          >
            <Eye className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {onRemovedFromCollection && (
        <button
          type="button"
          onClick={() => onRemovedFromCollection(prompt.id)}
          className="w-full py-1.5 bg-[#FF4FD8]/15 hover:bg-[#FF4FD8] hover:text-white border-t-2 border-[#101027] dark:border-[#8B5CF6] text-xs font-mono font-bold transition-colors"
        >
          Remove from Collection
        </button>
      )}

      {showColPicker && (
        <div className="p-3 bg-[#FFF9F0] dark:bg-[#1E1E46] border-t-2 border-[#101027] dark:border-[#8B5CF6] space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-mono font-bold uppercase">Add to Collection:</span>
            <button type="button" onClick={() => setShowColPicker(false)} className="text-xs underline">
              Close
            </button>
          </div>
          {collections.length === 0 ? (
            <p className="text-xs text-[#101027]/70 dark:text-[#DCCBFF]/80">
              No collections yet.{" "}
              <Link href="/collections" className="underline font-bold text-[#8B5CF6] dark:text-[#C7FF6B]">
                Create one
              </Link>
            </p>
          ) : (
            <div className="flex flex-wrap gap-1.5">
              {collections.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => addToCol(c.id, c.name)}
                  className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-[#101027] dark:border-[#8B5CF6] bg-white dark:bg-[#101027] text-[#101027] dark:text-[#FFF9F0] hover:bg-[#C7FF6B] dark:hover:bg-[#C7FF6B] dark:hover:text-[#101027] transition-colors"
                >
                  + {c.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </motion.div>
  );
}
