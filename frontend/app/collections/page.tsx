"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { FolderKanban, Globe, Lock, Plus, Sparkles } from "lucide-react";
import { api } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { cn } from "@/lib/utils";
import type { Collection, CollectionVisibility } from "@/types";
import { AppShell } from "@/components/AppShell";
import {
  RetroBadge,
  RetroButton,
  RetroEmptyState,
  RetroLoadingGrid,
  RetroWindow,
} from "@/components/ui/RetroPrimitives";

const COVER_COLORS = ["#8B5CF6", "#FF4FD8", "#38BDF8", "#C7FF6B", "#101027"];

export default function CollectionsPage() {
  const { user } = useAuth();
  const { toast } = useToast();

  const [tab, setTab] = useState<"mine" | "public">(user ? "mine" : "public");
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<CollectionVisibility>("PRIVATE");
  const [coverColor, setCoverColor] = useState("#8B5CF6");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user && tab === "mine") setTab("public");
  }, [user, tab]);

  const loadCollections = useCallback(async () => {
    setLoading(true);
    try {
      const targetScope = user && tab === "mine" ? "mine" : "public";
      const list = await api.listCollections(targetScope);
      setCollections(list);
    } catch {
      setCollections([]);
    } finally {
      setLoading(false);
    }
  }, [user, tab]);

  useEffect(() => {
    loadCollections();
  }, [loadCollections]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSaving(true);
    try {
      await api.createCollection({
        name: name.trim(),
        description: description.trim() || undefined,
        visibility,
        cover_color: coverColor,
      });
      toast({ title: "Collection Created!", description: name.trim() });
      setName("");
      setDescription("");
      setShowCreate(false);
      setTab("mine");
      loadCollections();
    } catch (err: unknown) {
      toast({ title: "Error", description: (err as Error).message, kind: "error" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-6">
        <RetroWindow title="COLLECTIONS.ARC" badge={`${collections.length} PACKS`} accent="purple">
          <div className="p-5 sm:p-6 bg-white dark:bg-[#18183A] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="font-display font-bold text-2xl sm:text-3xl flex items-center gap-2">
                <FolderKanban className="w-7 h-7 text-[#8B5CF6] dark:text-[#C7FF6B]" /> Prompt Collections
              </h1>
              <p className="text-sm text-[#101027]/75 dark:text-[#DCCBFF]/80 mt-1">
                Bundle prompts into themed folders—Coding, AI Image Gen, Productivity, or College Projects.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {user && (
                <>
                  <RetroButton
                    variant={tab === "mine" ? "acid" : "outline"}
                    size="sm"
                    onClick={() => setTab("mine")}
                  >
                    My Collections
                  </RetroButton>
                  <RetroButton
                    variant={tab === "public" ? "acid" : "outline"}
                    size="sm"
                    onClick={() => setTab("public")}
                  >
                    Public Collections
                  </RetroButton>
                  <RetroButton variant="pink" size="sm" onClick={() => setShowCreate((s) => !s)}>
                    <Plus className="w-4 h-4" /> New Collection
                  </RetroButton>
                </>
              )}
            </div>
          </div>
        </RetroWindow>

        {showCreate && user && (
          <RetroWindow title="NEW_COLLECTION.EXE" accent="pink">
            <form onSubmit={handleCreate} className="p-5 bg-white dark:bg-[#18183A] space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-display font-bold text-xs uppercase mb-1">Collection Name *</label>
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    minLength={2}
                    placeholder="e.g., Coding Prompts"
                    className="w-full px-3.5 py-2 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] text-sm"
                  />
                </div>
                <div>
                  <label className="block font-display font-bold text-xs uppercase mb-1">Visibility</label>
                  <select
                    value={visibility}
                    onChange={(e) => setVisibility(e.target.value as CollectionVisibility)}
                    className="w-full px-3.5 py-2 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] text-sm font-bold"
                  >
                    <option value="PRIVATE">Private (Only Me)</option>
                    <option value="PUBLIC">Public (Shareable)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-display font-bold text-xs uppercase mb-1">Description</label>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  placeholder="What is this prompt pack for?"
                  className="w-full px-3.5 py-2 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] text-sm"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold">Theme Color:</span>
                  {COVER_COLORS.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => setCoverColor(color)}
                      style={{ backgroundColor: color }}
                      className={cn(
                        "w-7 h-7 rounded-lg border-2 border-[#101027] dark:border-[#FFF9F0]",
                        coverColor === color && "ring-2 ring-offset-2 ring-[#101027] dark:ring-[#C7FF6B]"
                      )}
                      aria-label={`Select color ${color}`}
                    />
                  ))}
                </div>
                <div className="flex gap-2">
                  <RetroButton type="button" variant="outline" size="sm" onClick={() => setShowCreate(false)}>
                    Cancel
                  </RetroButton>
                  <RetroButton type="submit" variant="acid" size="sm" disabled={saving}>
                    {saving ? "Creating..." : "Create Collection"}
                  </RetroButton>
                </div>
              </div>
            </form>
          </RetroWindow>
        )}

        {loading ? (
          <RetroLoadingGrid count={3} />
        ) : collections.length === 0 ? (
          <RetroEmptyState
            title="No collections found"
            description="Create a collection to organize your saved and favorite prompts."
            action={
              user ? (
                <RetroButton variant="pink" onClick={() => setShowCreate(true)}>
                  <Plus className="w-4 h-4" /> Create Collection
                </RetroButton>
              ) : undefined
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {collections.map((c) => (
              <Link
                key={c.id}
                href={`/collections/${c.id}`}
                className="rounded-2xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-white dark:bg-[#18183A] shadow-retro dark:shadow-[4px_4px_0px_#8B5CF6] hover:-translate-y-1 transition-all overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div
                    className="h-16 border-b-2 border-[#101027] dark:border-[#8B5CF6] px-4 flex items-center justify-between"
                    style={{ backgroundColor: c.cover_color || "#8B5CF6" }}
                  >
                    <span className="w-9 h-9 rounded-xl border-2 border-[#101027] bg-[#FFF9F0] flex items-center justify-center">
                      <Sparkles className="w-4 h-4 text-[#101027]" />
                    </span>
                    <RetroBadge colorClass={c.visibility === "PUBLIC" ? "bg-[#C7FF6B] text-[#101027]" : "bg-[#DCCBFF] text-[#101027]"}>
                      {c.visibility === "PUBLIC" ? <Globe className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                      {c.visibility}
                    </RetroBadge>
                  </div>
                  <div className="p-5">
                    <h3 className="font-display font-bold text-lg">{c.name}</h3>
                    <p className="text-sm text-[#101027]/75 dark:text-[#DCCBFF]/80 mt-1 line-clamp-2">
                      {c.description || "Curated prompt pack."}
                    </p>
                  </div>
                </div>
                <div className="px-5 py-3 border-t-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#141432] flex items-center justify-between text-xs font-mono font-bold">
                  <span>@{c.owner.username}</span>
                  <span className="text-[#8B5CF6] dark:text-[#C7FF6B]">{c.prompt_count} prompts</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
