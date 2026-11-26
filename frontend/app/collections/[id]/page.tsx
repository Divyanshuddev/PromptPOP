"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Edit3, Globe, Lock, Save, Trash2 } from "lucide-react";
import { api } from "@/services/api";
import { useToast } from "@/hooks/useToast";
import type { CollectionDetail, CollectionVisibility } from "@/types";
import { AppShell } from "@/components/AppShell";
import { PromptCard } from "@/components/PromptCard";
import {
  RetroBadge,
  RetroButton,
  RetroEmptyState,
  RetroLoadingGrid,
  RetroWindow,
} from "@/components/ui/RetroPrimitives";

export default function CollectionDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { toast } = useToast();

  const [col, setCol] = useState<CollectionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<CollectionVisibility>("PRIVATE");

  useEffect(() => {
    setLoading(true);
    api
      .getCollection(id)
      .then((res) => {
        setCol(res);
        setName(res.name);
        setDescription(res.description || "");
        setVisibility(res.visibility);
      })
      .catch((err: unknown) => setError((err as Error).message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!col) return;
    try {
      const updated = await api.updateCollection(col.id, { name, description, visibility });
      setCol(updated);
      setEditing(false);
      toast({ title: "Collection Updated" });
    } catch (err: unknown) {
      toast({ title: "Update failed", description: (err as Error).message, kind: "error" });
    }
  };

  const handleDelete = async () => {
    if (!col) return;
    if (!window.confirm("Delete this collection? (Your prompts themselves will not be deleted.)")) return;
    try {
      await api.deleteCollection(col.id);
      toast({ title: "Collection deleted" });
      router.push("/collections");
    } catch (err: unknown) {
      toast({ title: "Delete failed", description: (err as Error).message, kind: "error" });
    }
  };

  const handleRemovePrompt = async (promptId: string) => {
    if (!col) return;
    try {
      await api.removePromptFromCollection(col.id, promptId);
      setCol((prev) =>
        prev
          ? {
              ...prev,
              prompts: prev.prompts.filter((p) => p.id !== promptId),
              prompt_count: Math.max(0, prev.prompt_count - 1),
            }
          : null
      );
      toast({ title: "Prompt removed from collection" });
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

  if (error || !col) {
    return (
      <AppShell>
        <RetroEmptyState
          title="Collection Unavailable"
          description={error || "Collection not found or private."}
          action={
            <Link href="/collections">
              <RetroButton variant="blue">Back to Collections</RetroButton>
            </Link>
          }
        />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div className="space-y-6">
        <Link href="/collections" className="inline-flex items-center gap-1.5 font-mono text-xs font-bold">
          <ArrowLeft className="w-4 h-4" /> Back to Collections
        </Link>

        <RetroWindow title="COLLECTION_PACK.DIR" badge={`${col.prompt_count} PROMPTS`} accent="purple">
          <div className="p-6 bg-white dark:bg-[#18183A] space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <RetroBadge colorClass={col.visibility === "PUBLIC" ? "bg-[#C7FF6B] text-[#101027]" : "bg-[#DCCBFF] text-[#101027]"}>
                    {col.visibility === "PUBLIC" ? <Globe className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                    {col.visibility}
                  </RetroBadge>
                  <span className="font-mono text-xs text-[#101027]/70 dark:text-[#DCCBFF]/75">
                    by @{col.owner.username}
                  </span>
                </div>
                <h1 className="font-display font-bold text-2xl sm:text-3xl">{col.name}</h1>
                {col.description && (
                  <p className="text-sm text-[#101027]/75 dark:text-[#DCCBFF]/80 mt-1">{col.description}</p>
                )}
              </div>

              {col.is_owner && (
                <div className="flex gap-2 shrink-0">
                  <RetroButton variant="outline" size="sm" onClick={() => setEditing((s) => !s)}>
                    <Edit3 className="w-3.5 h-3.5" /> Edit
                  </RetroButton>
                  <RetroButton variant="danger" size="sm" onClick={handleDelete}>
                    <Trash2 className="w-3.5 h-3.5" /> Delete
                  </RetroButton>
                </div>
              )}
            </div>

            {editing && col.is_owner && (
              <form
                onSubmit={handleSaveEdit}
                className="pt-4 border-t-2 border-[#101027]/15 dark:border-[#8B5CF6]/40 space-y-3"
              >
                <div className="grid sm:grid-cols-2 gap-3">
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    className="px-3 py-2 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] text-sm font-bold"
                  />
                  <select
                    value={visibility}
                    onChange={(e) => setVisibility(e.target.value as CollectionVisibility)}
                    className="px-3 py-2 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] text-sm font-bold"
                  >
                    <option value="PRIVATE">Private</option>
                    <option value="PUBLIC">Public</option>
                  </select>
                </div>
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] text-sm"
                />
                <RetroButton type="submit" variant="acid" size="sm">
                  <Save className="w-4 h-4" /> Save Collection
                </RetroButton>
              </form>
            )}
          </div>
        </RetroWindow>

        {col.prompts.length === 0 ? (
          <RetroEmptyState
            title="This collection is empty"
            description="Browse Discover or My Prompts and click the folder icon on any prompt card to add it here."
            action={
              <Link href="/discover">
                <RetroButton variant="pink">Discover Prompts</RetroButton>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {col.prompts.map((p) => (
              <PromptCard
                key={p.id}
                prompt={p}
                onRemovedFromCollection={col.is_owner ? handleRemovePrompt : undefined}
              />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
