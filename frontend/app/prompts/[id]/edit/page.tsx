"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { api } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import type { PromptDetail } from "@/types";
import { AppShell } from "@/components/AppShell";
import { PromptForm, type PromptFormValues } from "@/components/PromptForm";
import { RetroEmptyState, RetroLoadingGrid } from "@/components/ui/RetroPrimitives";

export default function EditPromptPage() {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();
  const router = useRouter();

  const [prompt, setPrompt] = useState<PromptDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
      return;
    }
    if (user) {
      api
        .getPrompt(id)
        .then((res) => {
          if (!res.is_owner) {
            setError("Only the prompt owner can edit this prompt.");
          } else {
            setPrompt(res);
          }
        })
        .catch((err: unknown) => setError((err as Error).message))
        .finally(() => setLoading(false));
    }
  }, [id, user, authLoading, router]);

  const handleUpdate = async (values: PromptFormValues & { tags: string[] }) => {
    try {
      const updated = await api.updatePrompt(id, {
        title: values.title,
        description: values.description,
        content: values.content,
        category_id: values.category_id || null,
        ai_tool: values.ai_tool,
        visibility: values.visibility,
        tags: values.tags,
      });
      toast({ title: "Prompt Updated!", description: "New revision saved." });
      router.push(`/prompts/${updated.id}`);
    } catch (err: unknown) {
      toast({ title: "Update failed", description: (err as Error).message, kind: "error" });
    }
  };

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-4">
        <Link
          href={`/prompts/${id}`}
          className="inline-flex items-center gap-1.5 font-mono text-xs font-bold hover:text-[#8B5CF6]"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Prompt
        </Link>
        {loading || authLoading ? (
          <RetroLoadingGrid count={2} />
        ) : error || !prompt ? (
          <RetroEmptyState title="Cannot Edit Prompt" description={error || "Prompt not found"} />
        ) : (
          <PromptForm initialPrompt={prompt} onSubmit={handleUpdate} submitLabel="Save Changes" />
        )}
      </div>
    </AppShell>
  );
}
