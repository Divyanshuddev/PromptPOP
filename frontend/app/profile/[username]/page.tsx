"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Calendar, Edit3, FolderKanban, Globe, UserCheck, UserPlus, Users } from "lucide-react";
import { api } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { RetroAvatar } from "@/components/ui/RetroAvatar";
import type { Collection, Prompt, UserPublic } from "@/types";
import { AppShell } from "@/components/AppShell";
import { PromptCard } from "@/components/PromptCard";
import {
  RetroBadge,
  RetroButton,
  RetroEmptyState,
  RetroLoadingGrid,
  RetroWindow,
} from "@/components/ui/RetroPrimitives";

export default function UserProfilePage() {
  const { username } = useParams<{ username: string }>();
  const { user: me } = useAuth();
  const { toast } = useToast();
  const router = useRouter();

  const [profile, setProfile] = useState<UserPublic | null>(null);
  const [prompts, setPrompts] = useState<Prompt[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const [u, pRes, cols] = await Promise.all([
        api.getUserProfile(username),
        api.getUserPrompts(username, 1, 24),
        api.listCollections("user", username),
      ]);
      setProfile(u);
      setPrompts(pRes.items);
      setCollections(cols);
      setError(null);
    } catch (err: unknown) {
      setError((err as Error).message || "User not found");
    } finally {
      setLoading(false);
    }
  }, [username]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleConnect = async () => {
    if (!me) {
      router.push("/login");
      return;
    }
    if (!profile) return;
    try {
      await api.sendConnectionRequest(profile.id);
      toast({ title: "Connection request sent!" });
      loadProfile();
    } catch (err: unknown) {
      toast({ title: "Error", description: (err as Error).message, kind: "error" });
    }
  };

  const handleAccept = async () => {
    if (!profile?.connection_request_id) return;
    try {
      await api.acceptConnectionRequest(profile.connection_request_id);
      toast({ title: "Connection accepted!" });
      loadProfile();
    } catch (err: unknown) {
      toast({ title: "Error", description: (err as Error).message, kind: "error" });
    }
  };

  const handleRemove = async () => {
    if (!profile) return;
    try {
      await api.removeConnection(profile.id);
      toast({ title: "Connection updated" });
      loadProfile();
    } catch (err: unknown) {
      toast({ title: "Error", description: (err as Error).message, kind: "error" });
    }
  };

  if (loading) {
    return (
      <AppShell>
        <RetroLoadingGrid count={3} />
      </AppShell>
    );
  }

  if (error || !profile) {
    return (
      <AppShell>
        <RetroEmptyState title="Creator Not Found" description={error || "This profile does not exist."} />
      </AppShell>
    );
  }

  const isMe = me?.id === profile.id;

  return (
    <AppShell>
      <div className="space-y-8">
        <RetroWindow title={`PROFILE_${profile.username.toUpperCase()}.USR`} accent="pink">
          <div className="p-6 sm:p-8 bg-gradient-to-r from-[#DCCBFF]/40 via-white to-[#38BDF8]/15 dark:from-[#262658] dark:via-[#18183A] dark:to-[#172B4D] flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-5">
              <RetroAvatar
                username={profile.username}
                profileImage={profile.profile_image}
                size={96}
                className="w-24 h-24 rounded-2xl border-2 border-[#101027] dark:border-[#8B5CF6] shadow-retro bg-[#DCCBFF] object-cover shrink-0"
              />
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display font-bold text-2xl sm:text-3xl">{profile.full_name}</h1>
                  <RetroBadge colorClass="bg-[#C7FF6B] text-[#101027]">@{profile.username}</RetroBadge>
                </div>
                <p className="text-sm text-[#101027]/80 dark:text-[#DCCBFF]/85 max-w-xl">
                  {profile.bio || "Prompt crafter exploring the PROMPTPOP universe."}
                </p>
                <div className="flex flex-wrap gap-4 text-xs font-mono font-bold text-[#101027]/70 dark:text-[#DCCBFF]/80 pt-1">
                  <span className="flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-[#8B5CF6] dark:text-[#C7FF6B]" /> {profile.connections_count}{" "}
                    Connections
                  </span>
                  <span className="flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5 text-[#38BDF8]" /> {profile.public_prompts_count} Public Prompts
                  </span>
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#FF4FD8]" /> Joined{" "}
                    {new Date(profile.created_at).toLocaleDateString("en-US", { month: "short", year: "numeric" })}
                  </span>
                </div>
              </div>
            </div>

            <div className="shrink-0">
              {isMe ? (
                <Link href="/settings">
                  <RetroButton variant="outline">
                    <Edit3 className="w-4 h-4" /> Edit Profile
                  </RetroButton>
                </Link>
              ) : profile.connection_status === "ACCEPTED" ? (
                <RetroButton variant="acid" onClick={handleRemove}>
                  <UserCheck className="w-4 h-4" /> Connected (Remove)
                </RetroButton>
              ) : profile.connection_status === "PENDING_SENT" ? (
                <RetroButton variant="outline" onClick={handleRemove}>
                  Request Pending (Cancel)
                </RetroButton>
              ) : profile.connection_status === "PENDING_RECEIVED" ? (
                <RetroButton variant="acid" onClick={handleAccept}>
                  Accept Request
                </RetroButton>
              ) : (
                <RetroButton variant="pink" onClick={handleConnect}>
                  <UserPlus className="w-4 h-4" /> Connect
                </RetroButton>
              )}
            </div>
          </div>
        </RetroWindow>

        {collections.length > 0 && (
          <section className="space-y-4">
            <h2 className="font-display font-bold text-xl flex items-center gap-2">
              <FolderKanban className="w-5 h-5 text-[#8B5CF6] dark:text-[#C7FF6B]" /> Featured Collections
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {collections.map((c) => (
                <Link
                  key={c.id}
                  href={`/collections/${c.id}`}
                  className="p-4 rounded-2xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-white dark:bg-[#18183A] shadow-retro dark:shadow-[4px_4px_0px_#8B5CF6] hover:-translate-y-1 transition-transform"
                >
                  <p className="font-display font-bold text-base">{c.name}</p>
                  <p className="text-xs text-[#101027]/70 dark:text-[#DCCBFF]/75 mt-1 line-clamp-2">
                    {c.description || "Prompt collection"}
                  </p>
                  <p className="font-mono text-xs font-bold text-[#8B5CF6] dark:text-[#C7FF6B] mt-3">
                    {c.prompt_count} prompts
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        <section className="space-y-4">
          <h2 className="font-display font-bold text-xl">Prompts by @{profile.username}</h2>
          {prompts.length === 0 ? (
            <RetroEmptyState
              title="No accessible prompts yet"
              description="This creator hasn't published public or connection-shared prompts yet."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {prompts.map((p) => (
                <PromptCard key={p.id} prompt={p} />
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
