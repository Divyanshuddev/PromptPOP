"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Search, UserMinus, UserPlus, Users, X } from "lucide-react";
import { api } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { RetroAvatar } from "@/components/ui/RetroAvatar";
import type { Connection, ConnectionRequestsList, Prompt, UserPublic } from "@/types";
import { AppShell } from "@/components/AppShell";
import { PromptCard } from "@/components/PromptCard";
import {
  RetroBadge,
  RetroButton,
  RetroEmptyState,
  RetroLoadingGrid,
  RetroWindow,
} from "@/components/ui/RetroPrimitives";

export default function ConnectionsPage() {
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const router = useRouter();

  const [connections, setConnections] = useState<Connection[]>([]);
  const [requests, setRequests] = useState<ConnectionRequestsList>({ incoming: [], outgoing: [] });
  const [sharedPrompts, setSharedPrompts] = useState<Prompt[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<UserPublic[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [conns, reqs, shared] = await Promise.all([
        api.listConnections(),
        api.listConnectionRequests(),
        api.listPrompts({ scope: "connections", page_size: 12 }),
      ]);
      setConnections(conns);
      setRequests(reqs);
      setSharedPrompts(shared.items);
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
    loadAll();
  }, [user, authLoading, router, loadAll]);

  const handleSearchUsers = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.listUsers({ q: searchQuery.trim() || undefined, page_size: 12 });
      setSearchResults(res.items.filter((u) => u.id !== user?.id));
    } catch {
      setSearchResults([]);
    }
  };

  useEffect(() => {
    if (user) {
      api
        .listUsers({ page_size: 8 })
        .then((res) => setSearchResults(res.items.filter((u) => u.id !== user.id)))
        .catch(() => {});
    }
  }, [user]);

  const sendRequest = async (targetId: string) => {
    try {
      await api.sendConnectionRequest(targetId);
      toast({ title: "Connection Request Sent!" });
      await loadAll();
      const res = await api.listUsers({ q: searchQuery.trim() || undefined, page_size: 12 });
      setSearchResults(res.items.filter((u) => u.id !== user?.id));
    } catch (err: unknown) {
      toast({ title: "Could not connect", description: (err as Error).message, kind: "error" });
    }
  };

  const acceptReq = async (reqId: string) => {
    try {
      await api.acceptConnectionRequest(reqId);
      toast({ title: "Connection Accepted!", description: "You can now view each other's connections-only prompts." });
      loadAll();
    } catch (err: unknown) {
      toast({ title: "Error", description: (err as Error).message, kind: "error" });
    }
  };

  const rejectReq = async (reqId: string) => {
    try {
      await api.rejectConnectionRequest(reqId);
      toast({ title: "Request rejected" });
      loadAll();
    } catch (err: unknown) {
      toast({ title: "Error", description: (err as Error).message, kind: "error" });
    }
  };

  const cancelReq = async (reqId: string) => {
    try {
      await api.cancelConnectionRequest(reqId);
      toast({ title: "Request cancelled" });
      await loadAll();
      const res = await api.listUsers({ q: searchQuery.trim() || undefined, page_size: 12 });
      setSearchResults(res.items.filter((u) => u.id !== user?.id));
    } catch (err: unknown) {
      toast({ title: "Error", description: (err as Error).message, kind: "error" });
    }
  };

  const removeConn = async (otherUserId: string) => {
    try {
      await api.removeConnection(otherUserId);
      toast({ title: "Connection removed" });
      loadAll();
    } catch (err: unknown) {
      toast({ title: "Error", description: (err as Error).message, kind: "error" });
    }
  };

  if (authLoading || !user) {
    return (
      <AppShell>
        <RetroLoadingGrid count={4} />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-8">
        <RetroWindow title="SQUAD_DIRECTORY.NET" badge={`${connections.length} CONNECTED`} accent="blue">
          <div className="p-5 sm:p-6 bg-white dark:bg-[#18183A] space-y-5">
            <div>
              <h1 className="font-display font-bold text-2xl sm:text-3xl flex items-center gap-2">
                <Users className="w-7 h-7 text-[#8B5CF6] dark:text-[#38BDF8]" /> Connections & Squad Feed
              </h1>
              <p className="text-sm text-[#101027]/75 dark:text-[#DCCBFF]/80 mt-1">
                Search creators by username, manage requests, and unlock Connections-Only prompts.
              </p>
            </div>

            <form onSubmit={handleSearchUsers} className="flex gap-2 max-w-lg">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#101027]/60 dark:text-[#DCCBFF]/70" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search username or name..."
                  className="w-full pl-10 pr-4 py-2 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] text-sm"
                />
              </div>
              <RetroButton type="submit" variant="primary" size="sm">
                Search
              </RetroButton>
            </form>

            {searchResults.length > 0 && (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {searchResults.map((u) => (
                  <div
                    key={u.id}
                    className="p-3.5 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] flex items-center justify-between gap-3"
                  >
                    <Link href={`/profile/${u.username}`} className="flex items-center gap-2.5 min-w-0">
                      <RetroAvatar
                        username={u.username}
                        profileImage={u.profile_image}
                        size={40}
                        className="w-10 h-10 rounded-xl border border-[#101027] bg-[#DCCBFF] shrink-0 object-cover"
                      />
                      <div className="min-w-0">
                        <p className="font-display font-bold text-sm truncate">{u.full_name}</p>
                        <p className="font-mono text-xs text-[#8B5CF6] dark:text-[#38BDF8] truncate">@{u.username}</p>
                      </div>
                    </Link>

                    {u.connection_status === "ACCEPTED" ? (
                      <RetroBadge colorClass="bg-[#C7FF6B] text-[#101027]">Connected</RetroBadge>
                    ) : u.connection_status === "PENDING_SENT" ? (
                      <RetroButton
                        variant="outline"
                        size="sm"
                        onClick={() => u.connection_request_id && cancelReq(u.connection_request_id)}
                      >
                        Cancel
                      </RetroButton>
                    ) : u.connection_status === "PENDING_RECEIVED" ? (
                      <RetroButton
                        variant="acid"
                        size="sm"
                        onClick={() => u.connection_request_id && acceptReq(u.connection_request_id)}
                      >
                        Accept
                      </RetroButton>
                    ) : (
                      <RetroButton variant="pink" size="sm" onClick={() => sendRequest(u.id)}>
                        <UserPlus className="w-3.5 h-3.5" /> Connect
                      </RetroButton>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </RetroWindow>

        {(requests.incoming.length > 0 || requests.outgoing.length > 0) && (
          <div className="grid md:grid-cols-2 gap-6">
            <RetroWindow title="INCOMING_REQUESTS.MSG" badge={`${requests.incoming.length}`} accent="pink">
              <div className="p-4 bg-white dark:bg-[#18183A] space-y-3">
                {requests.incoming.length === 0 ? (
                  <p className="text-xs font-mono text-[#101027]/60 dark:text-[#DCCBFF]/70">No incoming requests.</p>
                ) : (
                  requests.incoming.map((req) => (
                    <div
                      key={req.id}
                      className="p-3 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] flex items-center justify-between gap-2"
                    >
                      <Link href={`/profile/${req.other_user.username}`} className="flex items-center gap-2.5 min-w-0">
                        <RetroAvatar
                          username={req.other_user.username}
                          profileImage={req.other_user.profile_image}
                          size={36}
                          className="w-9 h-9 rounded-lg border border-[#101027] bg-[#DCCBFF] shrink-0 object-cover"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-sm truncate">{req.other_user.full_name}</p>
                          <p className="font-mono text-xs text-[#8B5CF6] dark:text-[#38BDF8]">
                            @{req.other_user.username}
                          </p>
                        </div>
                      </Link>
                      <div className="flex gap-1.5">
                        <RetroButton variant="acid" size="sm" onClick={() => acceptReq(req.id)}>
                          <Check className="w-3.5 h-3.5" /> Accept
                        </RetroButton>
                        <RetroButton variant="outline" size="sm" onClick={() => rejectReq(req.id)}>
                          <X className="w-3.5 h-3.5" />
                        </RetroButton>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </RetroWindow>

            <RetroWindow title="OUTGOING_REQUESTS.MSG" badge={`${requests.outgoing.length}`} accent="navy">
              <div className="p-4 bg-white dark:bg-[#18183A] space-y-3">
                {requests.outgoing.length === 0 ? (
                  <p className="text-xs font-mono text-[#101027]/60 dark:text-[#DCCBFF]/70">No pending sent requests.</p>
                ) : (
                  requests.outgoing.map((req) => (
                    <div
                      key={req.id}
                      className="p-3 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] flex items-center justify-between gap-2"
                    >
                      <Link href={`/profile/${req.other_user.username}`} className="flex items-center gap-2.5 min-w-0">
                        <RetroAvatar
                          username={req.other_user.username}
                          profileImage={req.other_user.profile_image}
                          size={36}
                          className="w-9 h-9 rounded-lg border border-[#101027] bg-[#DCCBFF] shrink-0 object-cover"
                        />
                        <div className="min-w-0">
                          <p className="font-bold text-sm truncate">{req.other_user.full_name}</p>
                          <p className="font-mono text-xs text-[#8B5CF6] dark:text-[#38BDF8]">
                            @{req.other_user.username}
                          </p>
                        </div>
                      </Link>
                      <RetroButton variant="outline" size="sm" onClick={() => cancelReq(req.id)}>
                        Cancel
                      </RetroButton>
                    </div>
                  ))
                )}
              </div>
            </RetroWindow>
          </div>
        )}

        <section className="space-y-3">
          <h2 className="font-display font-bold text-xl">Your Accepted Connections ({connections.length})</h2>
          {loading ? (
            <RetroLoadingGrid count={3} />
          ) : connections.length === 0 ? (
            <RetroEmptyState
              title="No connections yet"
              description="Search for creators above and send a connection request to share Connections-Only prompts."
            />
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {connections.map((c) => (
                <div
                  key={c.id}
                  className="p-4 rounded-2xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-white dark:bg-[#18183A] shadow-retro dark:shadow-[4px_4px_0px_#8B5CF6] flex items-center justify-between gap-3"
                >
                  <Link href={`/profile/${c.other_user.username}`} className="flex items-center gap-3 min-w-0">
                    <RetroAvatar
                      username={c.other_user.username}
                      profileImage={c.other_user.profile_image}
                      size={44}
                      className="w-11 h-11 rounded-xl border-2 border-[#101027] bg-[#DCCBFF] shrink-0 object-cover"
                    />
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm truncate">{c.other_user.full_name}</p>
                      <p className="font-mono text-xs text-[#8B5CF6] dark:text-[#38BDF8] truncate">
                        @{c.other_user.username}
                      </p>
                    </div>
                  </Link>
                  <button
                    type="button"
                    onClick={() => removeConn(c.other_user.id)}
                    title="Remove connection"
                    className="p-2 rounded-xl border border-[#101027] dark:border-[#8B5CF6] hover:bg-[#FF4FD8] hover:text-white transition-colors"
                  >
                    <UserMinus className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-4">
          <h2 className="font-display font-bold text-xl">Shared Prompts from Connections</h2>
          {sharedPrompts.length === 0 ? (
            <p className="text-sm font-mono text-[#101027]/65 dark:text-[#DCCBFF]/70">
              Once your connections publish Connections-Only or Public prompts, they will appear here.
            </p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              {sharedPrompts.map((p) => (
                <PromptCard key={p.id} prompt={p} />
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
