"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Bookmark,
  Check,
  Copy,
  Edit3,
  FolderPlus,
  GitFork,
  Globe,
  Heart,
  History,
  Lock,
  Share2,
  Trash2,
  Users,
} from "lucide-react";
import { api } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { formatRelativeDate, getToolBadgeStyle, getVisibilityMeta } from "@/lib/utils";
import type { Collection, PromptDetail } from "@/types";
import { AppShell } from "@/components/AppShell";
import { RetroAvatar } from "@/components/ui/RetroAvatar";
import { RetroBadge, RetroButton, RetroLoadingGrid, RetroWindow } from "@/components/ui/RetroPrimitives";

export default function PromptDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const router = useRouter();

  const [prompt, setPrompt] = useState<PromptDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [variables, setVariables] = useState<Record<string, string>>({});
  const [collections, setCollections] = useState<Collection[]>([]);
  const [showColPicker, setShowColPicker] = useState(false);

  useEffect(() => {
    setLoading(true);
    api
      .getPrompt(id)
      .then((res) => {
        setPrompt(res);
        setError(null);
      })
      .catch((err: unknown) => setError((err as Error).message || "Unable to load prompt"))
      .finally(() => setLoading(false));
  }, [id]);

  const placeholders = useMemo(() => {
    if (!prompt) return [];
    const matches = Array.from(prompt.content.matchAll(/\{\{([a-zA-Z0-9_ -]+)\}\}/g)).map((m) => m[1].trim());
    return Array.from(new Set(matches));
  }, [prompt]);

  const renderedContent = useMemo(() => {
    if (!prompt) return "";
    let out = prompt.content;
    for (const key of placeholders) {
      const val = variables[key];
      if (val && val.trim()) {
        out = out.replaceAll(`{{${key}}}`, val);
      }
    }
    return out;
  }, [prompt, placeholders, variables]);

  const handleCopy = async () => {
    if (!prompt) return;
    try {
      const res = await api.copyPrompt(prompt.id);
      const textToCopy = placeholders.some((k) => variables[k]?.trim()) ? renderedContent : res.content;
      await navigator.clipboard.writeText(textToCopy);
      setPrompt((p) => (p ? { ...p, copy_count: res.copy_count } : p));
      setCopied(true);
      toast({ title: "Copied to clipboard!" });
      setTimeout(() => setCopied(false), 1800);
    } catch {
      await navigator.clipboard.writeText(renderedContent);
      toast({ title: "Copied to clipboard!" });
    }
  };

  const handleShare = async () => {
    if (!prompt) return;
    if (prompt.visibility === "PRIVATE") {
      toast({
        title: "Private Prompt",
        description: "Private prompts cannot be shared via public link. Change visibility to Public or Connections first.",
        kind: "info",
      });
      return;
    }
    const url = window.location.href;
    await navigator.clipboard.writeText(url);
    toast({
      title: "Link copied!",
      description:
        prompt.visibility === "CONNECTIONS"
          ? "Only your accepted connections can open this link."
          : "Anyone with this link can view this public prompt.",
    });
  };

  const handleLike = async () => {
    if (!prompt) return;
    if (!user) return router.push("/login");
    try {
      const updated = prompt.is_liked ? await api.unlikePrompt(prompt.id) : await api.likePrompt(prompt.id);
      setPrompt((p) => (p ? { ...p, ...updated } : p));
    } catch (err: unknown) {
      toast({ title: "Error", description: (err as Error).message, kind: "error" });
    }
  };

  const handleBookmark = async () => {
    if (!prompt) return;
    if (!user) return router.push("/login");
    try {
      const updated = prompt.is_bookmarked
        ? await api.unbookmarkPrompt(prompt.id)
        : await api.bookmarkPrompt(prompt.id);
      setPrompt((p) => (p ? { ...p, ...updated } : p));
      toast({ title: updated.is_bookmarked ? "Bookmarked!" : "Bookmark removed" });
    } catch (err: unknown) {
      toast({ title: "Error", description: (err as Error).message, kind: "error" });
    }
  };

  const handleRemix = async () => {
    if (!prompt) return;
    if (!user) return router.push("/login");
    try {
      const remixed = await api.remixPrompt(prompt.id);
      toast({ title: "Remixed into your library!", description: "You can now customize your own copy." });
      router.push(`/prompts/${remixed.id}/edit`);
    } catch (err: unknown) {
      toast({ title: "Remix failed", description: (err as Error).message, kind: "error" });
    }
  };

  const handleDuplicate = async () => {
    if (!prompt) return;
    if (!user) return router.push("/login");
    try {
      const dup = await api.remixPrompt(prompt.id);
      toast({ title: "Prompt Duplicated!" });
      router.push(`/prompts/${dup.id}/edit`);
    } catch (err: unknown) {
      toast({ title: "Duplicate failed", description: (err as Error).message, kind: "error" });
    }
  };

  const handleDelete = async () => {
    if (!prompt) return;
    if (!window.confirm("Delete this prompt permanently?")) return;
    try {
      await api.deletePrompt(prompt.id);
      toast({ title: "Prompt deleted" });
      router.push("/prompts");
    } catch (err: unknown) {
      toast({ title: "Delete failed", description: (err as Error).message, kind: "error" });
    }
  };

  const toggleColPicker = async () => {
    if (!showColPicker) {
      const cols = await api.listCollections("mine").catch(() => []);
      setCollections(cols);
    }
    setShowColPicker((s) => !s);
  };

  if (loading) {
    return (
      <AppShell>
        <RetroLoadingGrid count={2} />
      </AppShell>
    );
  }

  if (error || !prompt) {
    return (
      <AppShell>
        <RetroWindow title="ACCESS_DENIED.ERR" accent="pink" className="max-w-lg mx-auto my-10">
          <div className="p-8 text-center bg-white dark:bg-[#18183A] space-y-4">
            <Lock className="w-12 h-12 mx-auto text-[#FF4FD8]" />
            <h1 className="font-display font-bold text-2xl">Prompt Unavailable</h1>
            <p className="text-sm text-[#101027]/75 dark:text-[#DCCBFF]/80">
              {error || "This prompt does not exist or is private."}
            </p>
            <Link href="/discover" className="inline-block">
              <RetroButton variant="blue">Back to Discover</RetroButton>
            </Link>
          </div>
        </RetroWindow>
      </AppShell>
    );
  }

  const vis = getVisibilityMeta(prompt.visibility);
  const VisIcon = prompt.visibility === "PUBLIC" ? Globe : prompt.visibility === "CONNECTIONS" ? Users : Lock;

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center gap-1.5 font-mono text-xs font-bold hover:text-[#8B5CF6] dark:hover:text-[#C7FF6B]"
          >
            <ArrowLeft className="w-4 h-4" /> Back
          </button>

          {prompt.is_owner && (
            <div className="flex items-center gap-2">
              <RetroButton variant="outline" size="sm" onClick={handleDuplicate}>
                Duplicate
              </RetroButton>
              <Link href={`/prompts/${prompt.id}/edit`}>
                <RetroButton variant="blue" size="sm">
                  <Edit3 className="w-3.5 h-3.5" /> Edit
                </RetroButton>
              </Link>
              <RetroButton variant="danger" size="sm" onClick={handleDelete}>
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </RetroButton>
            </div>
          )}
        </div>

        <RetroWindow title={`PROMPT_${prompt.ai_tool.toUpperCase()}.TXT`} badge={vis.label} accent="purple">
          <div className="p-6 sm:p-8 bg-white dark:bg-[#18183A] space-y-6">
            <div className="flex flex-wrap items-center gap-2">
              <RetroBadge colorClass={getToolBadgeStyle(prompt.ai_tool)}>{prompt.ai_tool}</RetroBadge>
              {prompt.category && (
                <RetroBadge colorClass="bg-[#DCCBFF] text-[#101027]">{prompt.category.name}</RetroBadge>
              )}
              <RetroBadge colorClass={vis.color}>
                <VisIcon className="w-3 h-3" /> {vis.label}
              </RetroBadge>
            </div>

            <div>
              <h1 className="font-display font-bold text-2xl sm:text-3xl text-[#101027] dark:text-[#FFF9F0]">
                {prompt.title}
              </h1>
              <p className="text-base text-[#101027]/80 dark:text-[#DCCBFF]/85 mt-2 leading-relaxed">
                {prompt.description}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 py-3 border-y-2 border-[#101027]/15 dark:border-[#8B5CF6]/40">
              <Link href={`/profile/${prompt.owner.username}`} className="flex items-center gap-3 group">
                <RetroAvatar
                  username={prompt.owner.username}
                  profileImage={prompt.owner.profile_image}
                  size={40}
                  className="w-10 h-10 rounded-xl border-2 border-[#101027] bg-[#DCCBFF] shrink-0 object-cover"
                />
                <div>
                  <p className="font-display font-bold text-sm group-hover:text-[#8B5CF6] dark:group-hover:text-[#C7FF6B]">
                    {prompt.owner.full_name}
                  </p>
                  <p className="font-mono text-xs text-[#101027]/70 dark:text-[#DCCBFF]/75">
                    @{prompt.owner.username} • Updated {formatRelativeDate(prompt.updated_at)}
                  </p>
                </div>
              </Link>

              {prompt.remixed_from && (
                <Link
                  href={`/prompts/${prompt.remixed_from.id}`}
                  className="text-xs font-mono font-bold text-[#8B5CF6] dark:text-[#38BDF8] flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#8B5CF6] bg-[#DCCBFF]/30 dark:bg-[#232354]"
                >
                  <GitFork className="w-3.5 h-3.5" />
                  Remixed from @{prompt.remixed_from.owner_username}: {prompt.remixed_from.title}
                </Link>
              )}
            </div>

            {placeholders.length > 0 && (
              <div className="p-4 rounded-2xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] space-y-3">
                <p className="font-mono text-xs font-bold uppercase text-[#8B5CF6] dark:text-[#C7FF6B]">
                  Live Variable Playground ({placeholders.length} detected)
                </p>
                <div className="grid sm:grid-cols-2 gap-3">
                  {placeholders.map((key) => (
                    <div key={key}>
                      <label className="block font-mono text-xs font-bold mb-1">{`{{${key}}}`}</label>
                      <input
                        type="text"
                        value={variables[key] || ""}
                        onChange={(e) => setVariables((prev) => ({ ...prev, [key]: e.target.value }))}
                        placeholder={`Enter ${key}...`}
                        className="w-full px-3 py-1.5 rounded-lg border-[1.5px] border-[#101027] dark:border-[#8B5CF6] bg-white dark:bg-[#18183A] text-xs font-mono"
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-2xl border-2 border-[#101027] dark:border-[#38BDF8] bg-[#101027] dark:bg-[#09091A] text-[#FFF9F0] overflow-hidden">
              <div className="px-4 py-2 border-b border-white/15 flex items-center justify-between text-xs font-mono text-[#C7FF6B]">
                <span>PROMPT_PAYLOAD.MD</span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#C7FF6B] text-[#101027] font-bold hover:bg-[#38BDF8] transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? "Copied!" : "Copy Prompt"}
                </button>
              </div>
              <pre className="p-5 font-mono text-sm whitespace-pre-wrap leading-relaxed overflow-x-auto">
                {renderedContent}
              </pre>
            </div>

            {prompt.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {prompt.tags.map((t) => (
                  <Link
                    key={t}
                    href={`/discover?tag=${encodeURIComponent(t)}`}
                    className="px-3 py-1 rounded-full border-[1.5px] border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#232354] hover:bg-[#C7FF6B] dark:hover:bg-[#C7FF6B] dark:hover:text-[#101027] font-mono text-xs font-bold"
                  >
                    #{t}
                  </Link>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <RetroButton variant={prompt.is_liked ? "pink" : "outline"} size="sm" onClick={handleLike}>
                <Heart className={`w-4 h-4 ${prompt.is_liked ? "fill-current" : ""}`} />
                Like ({prompt.like_count})
              </RetroButton>

              <RetroButton variant={prompt.is_bookmarked ? "primary" : "outline"} size="sm" onClick={handleBookmark}>
                <Bookmark className={`w-4 h-4 ${prompt.is_bookmarked ? "fill-current" : ""}`} />
                {prompt.is_bookmarked ? "Bookmarked" : "Bookmark"} ({prompt.bookmark_count})
              </RetroButton>

              <RetroButton variant="acid" size="sm" onClick={handleCopy}>
                <Copy className="w-4 h-4" /> Copy ({prompt.copy_count})
              </RetroButton>

              <RetroButton variant="blue" size="sm" onClick={handleRemix}>
                <GitFork className="w-4 h-4" /> Remix ({prompt.remix_count})
              </RetroButton>

              {user && (
                <RetroButton variant="outline" size="sm" onClick={toggleColPicker}>
                  <FolderPlus className="w-4 h-4" /> Add to Collection
                </RetroButton>
              )}

              <RetroButton variant="outline" size="sm" onClick={handleShare}>
                <Share2 className="w-4 h-4" /> Share Link
              </RetroButton>
            </div>

            {showColPicker && (
              <div className="p-4 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#DCCBFF]/35 dark:bg-[#232354] space-y-2">
                <p className="font-mono text-xs font-bold uppercase">Select a collection:</p>
                {collections.length === 0 ? (
                  <p className="text-xs">
                    No collections yet.{" "}
                    <Link href="/collections" className="underline font-bold text-[#8B5CF6] dark:text-[#C7FF6B]">
                      Create a collection
                    </Link>
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {collections.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={async () => {
                          try {
                            await api.addPromptToCollection(c.id, prompt.id);
                            toast({ title: `Added to "${c.name}"` });
                            setShowColPicker(false);
                          } catch (err: unknown) {
                            toast({ title: "Note", description: (err as Error).message, kind: "info" });
                          }
                        }}
                        className="px-3 py-1.5 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-white dark:bg-[#101027] hover:bg-[#C7FF6B] dark:hover:bg-[#C7FF6B] dark:hover:text-[#101027] text-xs font-bold"
                      >
                        + {c.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </RetroWindow>

        {prompt.versions && prompt.versions.length > 0 && (
          <RetroWindow title="VERSION_HISTORY.LOG" badge={`${prompt.versions.length} VERSIONS`} accent="navy">
            <div className="p-5 bg-white dark:bg-[#18183A] space-y-3">
              <div className="flex items-center gap-2 font-display font-bold text-sm">
                <History className="w-4 h-4 text-[#8B5CF6] dark:text-[#C7FF6B]" /> Revision Timeline
              </div>
              <div className="space-y-2.5">
                {prompt.versions.map((v) => (
                  <div
                    key={v.id}
                    className="p-3 rounded-xl border border-[#101027]/25 dark:border-[#8B5CF6]/40 bg-[#FFF9F0] dark:bg-[#101027] text-xs"
                  >
                    <div className="flex items-center justify-between font-mono font-bold">
                      <span className="text-[#8B5CF6] dark:text-[#38BDF8]">
                        v{v.version_number} — {v.title}
                      </span>
                      <span className="text-[#101027]/60 dark:text-[#DCCBFF]/70">{formatRelativeDate(v.created_at)}</span>
                    </div>
                    <p className="font-mono text-[11px] text-[#101027]/80 dark:text-[#FFF9F0]/80 mt-1.5 line-clamp-2">
                      {v.content}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </RetroWindow>
        )}
      </div>
    </AppShell>
  );
}
