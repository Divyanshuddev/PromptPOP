"use client";

import React, { useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { api } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { AppShell } from "@/components/AppShell";
import { PromptForm, type PromptFormValues } from "@/components/PromptForm";
import { RetroLoadingGrid } from "@/components/ui/RetroPrimitives";

export default function CreatePromptPage() {
  const { user, loading } = useAuth();
  const { toast } = useToast();
  const router = useRouter();

  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login");
    }
  }, [loading, user, router]);

  if (loading || !user) {
    return (
      <AppShell>
        <RetroLoadingGrid count={2} />
      </AppShell>
    );
  }

  const handleCreate = async (values: PromptFormValues & { tags: string[] }) => {
    try {
      const created = await api.createPrompt({
        title: values.title,
        description: values.description,
        content: values.content,
        category_id: values.category_id || null,
        ai_tool: values.ai_tool,
        visibility: values.visibility,
        tags: values.tags,
      });
      toast({
        title: "Prompt Saved!",
        description: `"${created.title}" is now live in your library.`,
      });
      router.push(`/prompts/${created.id}`);
    } catch (err: unknown) {
      toast({ title: "Failed to create prompt", description: (err as Error).message, kind: "error" });
    }
  };

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto space-y-4">
        <Link href="/prompts" className="inline-flex items-center gap-1.5 font-mono text-xs font-bold hover:text-[#8B5CF6]">
          <ArrowLeft className="w-4 h-4" /> Back to My Prompts
        </Link>
        <PromptForm onSubmit={handleCreate} submitLabel="Publish / Save Prompt" />
      </div>
    </AppShell>
  );
}
