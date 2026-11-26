"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  Compass,
  FolderKanban,
  Globe,
  Library,
  Lock,
  Plus,
  TrendingUp,
  Users,
} from "lucide-react";
import { api } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import type { DashboardData } from "@/types";
import { AppShell } from "@/components/AppShell";
import { PromptCard } from "@/components/PromptCard";
import {
  RetroBadge,
  RetroButton,
  RetroEmptyState,
  RetroLoadingGrid,
  RetroWindow,
} from "@/components/ui/RetroPrimitives";

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
      return;
    }
    if (user) {
      api
        .getDashboard()
        .then(setData)
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [user, authLoading, router]);

  if (authLoading || (!user && loading)) {
    return (
      <AppShell>
        <RetroLoadingGrid count={6} />
      </AppShell>
    );
  }

  if (!user) return null;

  const stats = data?.stats;

  return (
    <AppShell>
      <div className="space-y-8">
        <RetroWindow title="COMMAND_CENTER.SYS" badge="ONLINE" accent="purple">
          <div className="p-6 sm:p-8 bg-gradient-to-r from-[#8B5CF6]/15 via-[#FFF9F0] to-[#38BDF8]/20 dark:from-[#26265A] dark:via-[#18183A] dark:to-[#172B4D] flex flex-col md:flex-row md:items-center justify-between gap-5">
            <div>
              <RetroBadge colorClass="bg-[#C7FF6B] text-[#101027]">SYSTEM READY</RetroBadge>
              <h1 className="font-display font-bold text-2xl sm:text-3xl mt-2">
                Welcome back, {user.full_name} <span className="text-[#FF4FD8]">@{user.username}</span>
              </h1>
              <p className="text-sm text-[#101027]/75 dark:text-[#DCCBFF]/80 mt-1">
                Manage your prompt universe, check connection drops, or craft a brand-new template.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link href="/prompts/new">
                <RetroButton variant="pink">
                  <Plus className="w-4 h-4" /> Create Prompt
                </RetroButton>
              </Link>
              <Link href="/discover">
                <RetroButton variant="outline">
                  <Compass className="w-4 h-4" /> Explore Public
                </RetroButton>
              </Link>
            </div>
          </div>
        </RetroWindow>

        {loading || !stats ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="h-28 rounded-2xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-white dark:bg-[#18183A] animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: "Total Saved Prompts",
                value: stats.total_saved_prompts,
                icon: <Library className="w-5 h-5 text-[#101027]" />,
                bg: "bg-[#C7FF6B]",
                href: "/prompts",
              },
              {
                label: "Public Prompts",
                value: stats.public_prompts,
                icon: <Globe className="w-5 h-5 text-[#101027]" />,
                bg: "bg-[#38BDF8]",
                href: "/prompts?visibility=PUBLIC",
              },
              {
                label: "Private Prompts",
                value: stats.private_prompts,
                icon: <Lock className="w-5 h-5 text-[#101027]" />,
                bg: "bg-[#DCCBFF]",
                href: "/prompts?visibility=PRIVATE",
              },
              {
                label: "Connections",
                value: stats.connections_count,
                icon: <Users className="w-5 h-5 text-white" />,
                bg: "bg-[#FF4FD8]",
                href: "/connections",
              },
            ].map((card) => (
              <Link
                key={card.label}
                href={card.href}
                className="rounded-2xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-white dark:bg-[#18183A] p-4 sm:p-5 shadow-retro dark:shadow-[4px_4px_0px_#8B5CF6] hover:-translate-y-1 transition-transform flex flex-col justify-between gap-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-mono font-bold uppercase text-[#101027]/70 dark:text-[#DCCBFF]/80">
                    {card.label}
                  </span>
                  <span
                    className={`w-9 h-9 rounded-xl border-[1.5px] border-[#101027] flex items-center justify-center ${card.bg}`}
                  >
                    {card.icon}
                  </span>
                </div>
                <p className="font-display font-bold text-3xl">{card.value}</p>
              </Link>
            ))}
          </div>
        )}

        {stats && (
          <div className="flex flex-wrap gap-3">
            <Link
              href="/bookmarks"
              className="px-4 py-2 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-white dark:bg-[#18183A] hover:bg-[#DCCBFF]/60 dark:hover:bg-[#232354] text-xs font-mono font-bold flex items-center gap-2"
            >
              <Bookmark className="w-4 h-4 text-[#8B5CF6] dark:text-[#C7FF6B]" /> {stats.bookmarks_count} Bookmarked Prompts
            </Link>
            <Link
              href="/collections"
              className="px-4 py-2 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-white dark:bg-[#18183A] hover:bg-[#DCCBFF]/60 dark:hover:bg-[#232354] text-xs font-mono font-bold flex items-center gap-2"
            >
              <FolderKanban className="w-4 h-4 text-[#38BDF8]" /> {stats.collections_count} Collections
            </Link>
            <Link
              href="/prompts?visibility=CONNECTIONS"
              className="px-4 py-2 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-white dark:bg-[#18183A] hover:bg-[#DCCBFF]/60 dark:hover:bg-[#232354] text-xs font-mono font-bold flex items-center gap-2"
            >
              <Users className="w-4 h-4 text-[#FF4FD8]" /> {stats.connections_prompts} Connection-Only Prompts
            </Link>
          </div>
        )}

        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-xl sm:text-2xl">Your Recent Prompts</h2>
            <Link href="/prompts" className="text-sm font-display font-bold text-[#8B5CF6] dark:text-[#C7FF6B] underline">
              View All
            </Link>
          </div>
          {loading ? (
            <RetroLoadingGrid count={3} />
          ) : data && data.recent_prompts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {data.recent_prompts.map((p) => (
                <PromptCard key={p.id} prompt={p} />
              ))}
            </div>
          ) : (
            <RetroEmptyState
              title="Your vault is empty!"
              description="Create your first AI prompt to organize your workflow across ChatGPT, Claude, Gemini, or Midjourney."
              action={
                <Link href="/prompts/new">
                  <RetroButton variant="pink">
                    <Plus className="w-4 h-4" /> Create First Prompt
                  </RetroButton>
                </Link>
              }
            />
          )}
        </section>

        {data && data.recent_bookmarks.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-xl sm:text-2xl flex items-center gap-2">
                <Bookmark className="w-5 h-5 text-[#8B5CF6] dark:text-[#C7FF6B]" /> Recently Bookmarked
              </h2>
              <Link href="/bookmarks" className="text-sm font-display font-bold text-[#8B5CF6] dark:text-[#C7FF6B] underline">
                All Bookmarks
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {data.recent_bookmarks.map((p) => (
                <PromptCard key={p.id} prompt={p} />
              ))}
            </div>
          </section>
        )}

        {data && data.trending_prompts.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-xl sm:text-2xl flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-[#FF4FD8]" /> Trending in the Universe
              </h2>
              <Link href="/discover" className="text-sm font-display font-bold text-[#8B5CF6] dark:text-[#C7FF6B] underline">
                Discover More
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {data.trending_prompts.map((p) => (
                <PromptCard key={p.id} prompt={p} />
              ))}
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}
