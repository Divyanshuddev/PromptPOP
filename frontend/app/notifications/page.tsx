"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, CheckCheck } from "lucide-react";
import { api } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { cn, formatRelativeDate } from "@/lib/utils";
import type { NotificationItem } from "@/types";
import { AppShell } from "@/components/AppShell";
import { RetroAvatar } from "@/components/ui/RetroAvatar";
import {
  RetroBadge,
  RetroButton,
  RetroEmptyState,
  RetroLoadingGrid,
  RetroWindow,
} from "@/components/ui/RetroPrimitives";

export default function NotificationsPage() {
  const { user, loading: authLoading, refreshUnreadCount } = useAuth();
  const { toast } = useToast();
  const router = useRouter();

  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadNotifications = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const res = await api.listNotifications(50);
      setItems(res.items);
      setUnreadCount(res.unread_count);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
      return;
    }
    loadNotifications();
  }, [user, authLoading, router, loadNotifications]);

  const markRead = async (id: string) => {
    try {
      const updated = await api.markNotificationRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? updated : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
      refreshUnreadCount();
    } catch {
      // ignore
    }
  };

  const markAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
      setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
      setUnreadCount(0);
      refreshUnreadCount();
      toast({ title: "All notifications marked as read" });
    } catch (err: unknown) {
      toast({ title: "Error", description: (err as Error).message, kind: "error" });
    }
  };

  if (authLoading || !user) {
    return (
      <AppShell>
        <RetroLoadingGrid count={3} />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-6">
        <RetroWindow title="INBOX_ALERTS.SYS" badge={`${unreadCount} UNREAD`} accent="pink">
          <div className="p-5 sm:p-6 bg-white dark:bg-[#18183A] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-display font-bold text-2xl sm:text-3xl flex items-center gap-2">
                <Bell className="w-7 h-7 text-[#FF4FD8]" /> Notifications
              </h1>
              <p className="text-sm text-[#101027]/75 dark:text-[#DCCBFF]/80 mt-1">
                Connection requests, likes, bookmarks, and remixes from your universe.
              </p>
            </div>
            {unreadCount > 0 && (
              <RetroButton variant="acid" size="sm" onClick={markAllRead}>
                <CheckCheck className="w-4 h-4" /> Mark All Read
              </RetroButton>
            )}
          </div>
        </RetroWindow>

        {loading ? (
          <RetroLoadingGrid count={3} />
        ) : items.length === 0 ? (
          <RetroEmptyState
            title="Inbox zero!"
            description="You have no notifications yet. Share public prompts or connect with creators to get started."
          />
        ) : (
          <div className="space-y-3">
            {items.map((n) => (
              <div
                key={n.id}
                className={cn(
                  "rounded-2xl border-2 border-[#101027] dark:border-[#8B5CF6] p-4 shadow-retro dark:shadow-[4px_4px_0px_#8B5CF6] flex items-start justify-between gap-4 transition-colors",
                  n.is_read ? "bg-white dark:bg-[#18183A]" : "bg-[#C7FF6B]/35 dark:bg-[#24245C]"
                )}
              >
                <div className="flex items-start gap-3 min-w-0">
                  {n.actor ? (
                    <RetroAvatar
                      username={n.actor.username}
                      profileImage={n.actor.profile_image}
                      size={40}
                      className="w-10 h-10 rounded-xl border border-[#101027] bg-[#DCCBFF] shrink-0 object-cover"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-xl border border-[#101027] bg-[#38BDF8] text-[#101027] flex items-center justify-center shrink-0">
                      <Bell className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display font-bold text-sm">{n.title}</span>
                      {!n.is_read && <RetroBadge colorClass="bg-[#FF4FD8] text-white">NEW</RetroBadge>}
                      <span className="font-mono text-[11px] text-[#101027]/60 dark:text-[#DCCBFF]/70">
                        {formatRelativeDate(n.created_at)}
                      </span>
                    </div>
                    <p className="text-sm text-[#101027]/85 dark:text-[#FFF9F0]/90 mt-1">{n.message}</p>
                    {n.link && (
                      <Link
                        href={n.link}
                        onClick={() => !n.is_read && markRead(n.id)}
                        className="inline-block mt-2 text-xs font-mono font-bold text-[#8B5CF6] dark:text-[#C7FF6B] underline"
                      >
                        Open →
                      </Link>
                    )}
                  </div>
                </div>

                {!n.is_read && (
                  <RetroButton variant="outline" size="sm" onClick={() => markRead(n.id)}>
                    Mark Read
                  </RetroButton>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
