"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Compass, Flame, Search, Sparkles, X } from "lucide-react";
import { api } from "@/services/api";
import { AI_TOOLS, cn } from "@/lib/utils";
import type { Category, Prompt, Tag } from "@/types";
import { AppShell } from "@/components/AppShell";
import { PromptCard } from "@/components/PromptCard";
import {
  RetroBadge,
  RetroButton,
  RetroEmptyState,
  RetroLoadingGrid,
  RetroWindow,
} from "@/components/ui/RetroPrimitives";

function DiscoverContent() {
  const searchParams = useSearchParams();
  const [q, setQ] = useState(searchParams.get("q") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [aiTool, setAiTool] = useState(searchParams.get("ai_tool") || "");
  const [tag, setTag] = useState(searchParams.get("tag") || "");
  const [sort, setSort] = useState<"trending" | "newest" | "most_liked" | "most_copied">(
    (searchParams.get("sort") as "trending" | "newest" | "most_liked" | "most_copied") || "trending"
  );
  const [page, setPage] = useState(1);

  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [categories, setCategories] = useState<Category[]>([]);
  const [popularTags, setPopularTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.listCategories().then(setCategories).catch(() => {});
    api.listTags(16).then(setPopularTags).catch(() => {});
  }, []);

  const fetchPrompts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.listPrompts({
        scope: "discover",
        q: q.trim() || undefined,
        category: category || undefined,
        ai_tool: aiTool || undefined,
        tag: tag || undefined,
        sort,
        page,
        page_size: 12,
      });
      setPrompts(res.items);
      setTotalPages(res.total_pages);
      setTotal(res.total);
    } catch {
      setPrompts([]);
    } finally {
      setLoading(false);
    }
  }, [q, category, aiTool, tag, sort, page]);

  useEffect(() => {
    fetchPrompts();
  }, [fetchPrompts]);

  useEffect(() => {
    const paramQ = searchParams.get("q");
    const paramTag = searchParams.get("tag");
    if (paramQ !== null) setQ(paramQ);
    if (paramTag !== null) setTag(paramTag);
  }, [searchParams]);

  const clearFilters = () => {
    setQ("");
    setCategory("");
    setAiTool("");
    setTag("");
    setSort("trending");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <RetroWindow title="DISCOVER_UNIVERSE.EXE" badge={`${total} PROMPTS`} accent="blue">
        <div className="p-5 sm:p-6 bg-gradient-to-r from-[#38BDF8]/15 via-[#FFF9F0] to-[#FF4FD8]/15 dark:from-[#172B4D] dark:via-[#18183A] dark:to-[#331847] space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="font-display font-bold text-2xl sm:text-3xl flex items-center gap-2">
                <Compass className="w-7 h-7 text-[#8B5CF6] dark:text-[#38BDF8]" /> Discover Public Prompts
              </h1>
              <p className="text-sm text-[#101027]/75 dark:text-[#DCCBFF]/80 mt-1">
                Browse trending, newly published, and top-liked prompts shared by the PROMPTPOP community.
              </p>
            </div>
            {(q || category || aiTool || tag) && (
              <RetroButton variant="outline" size="sm" onClick={clearFilters}>
                <X className="w-4 h-4" /> Clear Filters
              </RetroButton>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-6 relative">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#101027]/60 dark:text-[#DCCBFF]/70" />
              <input
                type="text"
                value={q}
                onChange={(e) => {
                  setQ(e.target.value);
                  setPage(1);
                }}
                placeholder="Search title, description, content, or #tag..."
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-white dark:bg-[#101027] text-[#101027] dark:text-[#FFF9F0] focus:outline-none text-sm font-medium"
              />
            </div>

            <div className="md:col-span-3">
              <select
                value={aiTool}
                onChange={(e) => {
                  setAiTool(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-white dark:bg-[#101027] text-[#101027] dark:text-[#FFF9F0] text-sm font-bold"
              >
                <option value="">All AI Tools</option>
                {AI_TOOLS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-3">
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value as typeof sort);
                  setPage(1);
                }}
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#101027] bg-[#C7FF6B] text-[#101027] text-sm font-bold"
              >
                <option value="trending">Trending</option>
                <option value="newest">Recently Published</option>
                <option value="most_liked">Most Liked</option>
                <option value="most_copied">Most Copied</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setCategory("");
                setPage(1);
              }}
              className={cn(
                "px-3 py-1.5 rounded-full border-2 border-[#101027] dark:border-[#8B5CF6] text-xs font-display font-bold transition-all",
                category === ""
                  ? "bg-[#101027] dark:bg-[#C7FF6B] text-[#C7FF6B] dark:text-[#101027]"
                  : "bg-white dark:bg-[#101027] hover:bg-[#DCCBFF] dark:hover:bg-[#232354]"
              )}
            >
              All Categories
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => {
                  setCategory(category === cat.slug ? "" : cat.slug);
                  setPage(1);
                }}
                className={cn(
                  "px-3 py-1.5 rounded-full border-2 border-[#101027] dark:border-[#8B5CF6] text-xs font-display font-bold transition-all",
                  category === cat.slug
                    ? "bg-[#8B5CF6] text-white shadow-[2px_2px_0px_#101027]"
                    : "bg-white dark:bg-[#101027] hover:bg-[#DCCBFF] dark:hover:bg-[#232354]"
                )}
              >
                {cat.name} ({cat.prompt_count})
              </button>
            ))}
          </div>

          {popularTags.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <span className="text-xs font-mono font-bold text-[#101027]/70 dark:text-[#DCCBFF]/80 flex items-center gap-1 mr-1">
                <Flame className="w-3.5 h-3.5 text-[#FF4FD8]" /> Hot Tags:
              </span>
              {popularTags.slice(0, 12).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setTag(tag === t.name ? "" : t.name);
                    setPage(1);
                  }}
                  className={cn(
                    "px-2.5 py-0.5 rounded-md border border-[#101027] dark:border-[#8B5CF6] text-[11px] font-mono font-bold transition-colors",
                    tag === t.name
                      ? "bg-[#FF4FD8] text-white"
                      : "bg-[#FFF9F0] dark:bg-[#101027] hover:bg-[#C7FF6B] dark:hover:bg-[#C7FF6B] dark:hover:text-[#101027]"
                  )}
                >
                  #{t.name}
                </button>
              ))}
            </div>
          )}
        </div>
      </RetroWindow>

      {tag && (
        <div className="flex items-center gap-2">
          <RetroBadge colorClass="bg-[#FF4FD8] text-white">
            <Sparkles className="w-3 h-3" /> Filtering by tag #{tag}
          </RetroBadge>
          <button type="button" onClick={() => setTag("")} className="text-xs underline font-mono">
            Remove tag
          </button>
        </div>
      )}

      {loading ? (
        <RetroLoadingGrid count={6} />
      ) : prompts.length === 0 ? (
        <RetroEmptyState
          title="No matching prompts found"
          description="Try broadening your search terms or clearing active category/tool filters."
          action={
            <RetroButton variant="blue" onClick={clearFilters}>
              Reset All Filters
            </RetroButton>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {prompts.map((p) => (
              <PromptCard key={p.id} prompt={p} />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <RetroButton variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </RetroButton>
              <span className="font-mono text-xs font-bold">
                Page {page} of {totalPages}
              </span>
              <RetroButton
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </RetroButton>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default function DiscoverPage() {
  return (
    <AppShell>
      <Suspense fallback={<RetroLoadingGrid count={6} />}>
        <DiscoverContent />
      </Suspense>
    </AppShell>
  );
}
