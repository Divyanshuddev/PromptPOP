"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bookmark, Compass } from "lucide-react";
import { api } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import type { Prompt } from "@/types";
import { AppShell } from "@/components/AppShell";
import { PromptCard } from "@/components/PromptCard";
import {
  RetroButton,
  RetroEmptyState,
  RetroLoadingGrid,
  RetroWindow,
} from "@/components/ui/RetroPrimitives";

export default function BookmarksPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
      return;
    }
    if (user) {
      api
        .listBookmarks(1, 30)
        .then((res) => {
          setPrompts(res.items);
          setTotal(res.total);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [user, authLoading, router]);

  return (
    <AppShell>
      <div className="space-y-6">
        <RetroWindow title="BOOKMARKS.DAT" badge={`${total} SAVED`} accent="purple">
          <div className="p-5 sm:p-6 bg-white dark:bg-[#18183A] flex items-center justify-between gap-4">
            <div>
              <h1 className="font-display font-bold text-2xl sm:text-3xl flex items-center gap-2">
                <Bookmark className="w-7 h-7 text-[#8B5CF6] dark:text-[#C7FF6B]" /> Bookmarked Prompts
              </h1>
              <p className="text-sm text-[#101027]/75 dark:text-[#DCCBFF]/80 mt-1">
                Quick access to your favorite community and connection prompts.
              </p>
            </div>
            <Link href="/discover">
              <RetroButton variant="blue" size="sm">
                <Compass className="w-4 h-4" /> Discover
              </RetroButton>
            </Link>
          </div>
        </RetroWindow>

        {loading || authLoading ? (
          <RetroLoadingGrid count={6} />
        ) : prompts.length === 0 ? (
          <RetroEmptyState
            title="No bookmarks yet"
            description="Bookmark prompts from Discover or your Connections feed to save them here."
            action={
              <Link href="/discover">
                <RetroButton variant="pink">Explore Public Prompts</RetroButton>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {prompts.map((p) => (
              <PromptCard
                key={p.id}
                prompt={p}
                onUpdated={(updated) => {
                  if (!updated.is_bookmarked) {
                    setPrompts((prev) => prev.filter((item) => item.id !== updated.id));
                    setTotal((t) => Math.max(0, t - 1));
                  }
                }}
              />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
