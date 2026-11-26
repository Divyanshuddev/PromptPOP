"use client";

import React, { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Library, Plus, Search } from "lucide-react";
import { api } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { AI_TOOLS, cn } from "@/lib/utils";
import type { Prompt, PromptVisibility } from "@/types";
import { AppShell } from "@/components/AppShell";
import { PromptCard } from "@/components/PromptCard";
import {
  RetroButton,
  RetroEmptyState,
  RetroLoadingGrid,
  RetroWindow,
} from "@/components/ui/RetroPrimitives";

function MyPromptsContent() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [visibility, setVisibility] = useState<PromptVisibility | "">(
    (searchParams.get("visibility") as PromptVisibility) || ""
  );
  const [aiTool, setAiTool] = useState("");
  const [q, setQ] = useState("");
  const [sort, setSort] = useState<"newest" | "most_liked" | "most_copied">("newest");
  const [page, setPage] = useState(1);

  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const fetchMine = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await api.listPrompts({
        scope: "mine",
        visibility: visibility || undefined,
        ai_tool: aiTool || undefined,
        q: q.trim() || undefined,
        sort,
        page,
        page_size: 12,
      });
      setPrompts(res.items);
      setTotal(res.total);
      setTotalPages(res.total_pages);
    } catch {
      setPrompts([]);
    } finally {
      setLoading(false);
    }
  }, [user, visibility, aiTool, q, sort, page]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
      return;
    }
    fetchMine();
  }, [authLoading, user, router, fetchMine]);

  if (authLoading || !user) {
    return <RetroLoadingGrid count={6} />;
  }

  return (
    <div className="space-y-6">
      <RetroWindow title="MY_PROMPT_VAULT.DIR" badge={`${total} SAVED`} accent="purple">
        <div className="p-5 sm:p-6 bg-white dark:bg-[#18183A] space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-display font-bold text-2xl sm:text-3xl flex items-center gap-2">
                <Library className="w-7 h-7 text-[#8B5CF6] dark:text-[#C7FF6B]" /> My Prompts
              </h1>
              <p className="text-sm text-[#101027]/75 dark:text-[#DCCBFF]/80 mt-1">
                Organize your private vault, connection drops, and public masterpieces.
              </p>
            </div>
            <Link href="/prompts/new">
              <RetroButton variant="pink">
                <Plus className="w-4 h-4" /> New Prompt
              </RetroButton>
            </Link>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { label: "All Prompts", val: "" },
              { label: "Private", val: "PRIVATE" },
              { label: "Connections", val: "CONNECTIONS" },
              { label: "Public", val: "PUBLIC" },
            ].map((tab) => (
              <button
                key={tab.label}
                type="button"
                onClick={() => {
                  setVisibility(tab.val as PromptVisibility | "");
                  setPage(1);
                }}
                className={cn(
                  "px-3.5 py-1.5 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] text-xs font-display font-bold transition-all",
                  visibility === tab.val
                    ? "bg-[#C7FF6B] text-[#101027] shadow-[2px_2px_0px_#101027]"
                    : "bg-[#FFF9F0] dark:bg-[#101027] hover:bg-[#DCCBFF] dark:hover:bg-[#232354]"
                )}
              >
                {tab.label}
              </button>
            ))}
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
                placeholder="Search your prompts..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] focus:bg-white dark:focus:bg-[#1E1E46] focus:outline-none text-sm"
              />
            </div>
            <div className="md:col-span-3">
              <select
                value={aiTool}
                onChange={(e) => {
                  setAiTool(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] text-sm font-bold"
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
                onChange={(e) => setSort(e.target.value as typeof sort)}
                className="w-full px-3 py-2 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] text-sm font-bold"
              >
                <option value="newest">Newest First</option>
                <option value="most_liked">Most Liked</option>
                <option value="most_copied">Most Copied</option>
              </select>
            </div>
          </div>
        </div>
      </RetroWindow>

      {loading ? (
        <RetroLoadingGrid count={6} />
      ) : prompts.length === 0 ? (
        <RetroEmptyState
          title="No prompts in this view"
          description="Create a new prompt or clear your active filters to see your library."
          action={
            <Link href="/prompts/new">
              <RetroButton variant="pink">
                <Plus className="w-4 h-4" /> Create Prompt
              </RetroButton>
            </Link>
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
            <div className="flex justify-center gap-3 pt-4">
              <RetroButton variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Prev
              </RetroButton>
              <span className="font-mono text-xs font-bold self-center">
                Page {page} / {totalPages}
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

export default function MyPromptsPage() {
  return (
    <AppShell>
      <Suspense fallback={<RetroLoadingGrid count={6} />}>
        <MyPromptsContent />
      </Suspense>
    </AppShell>
  );
}
