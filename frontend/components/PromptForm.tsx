"use client";

import React, { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Globe, Lock, Plus, Save, Sparkles, Users, X } from "lucide-react";
import { api } from "@/services/api";
import { AI_TOOLS, cn } from "@/lib/utils";
import type { Category, PromptDetail, PromptVisibility } from "@/types";
import { RetroButton, RetroWindow } from "./ui/RetroPrimitives";

const promptSchema = z.object({
  title: z.string().min(2, "Title must be at least 2 characters").max(180),
  description: z.string().min(4, "Description must be at least 4 characters").max(1000),
  content: z.string().min(5, "Prompt content must be at least 5 characters").max(20000),
  category_id: z.string().optional(),
  ai_tool: z.string().min(1, "Select an AI tool"),
  visibility: z.enum(["PRIVATE", "CONNECTIONS", "PUBLIC"]),
});

export type PromptFormValues = z.infer<typeof promptSchema>;

export function PromptForm({
  initialPrompt,
  onSubmit,
  submitLabel = "Save Prompt",
}: {
  initialPrompt?: PromptDetail;
  onSubmit: (values: PromptFormValues & { tags: string[] }) => Promise<void>;
  submitLabel?: string;
}) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<string[]>(initialPrompt?.tags || []);
  const [tagInput, setTagInput] = useState("");

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<PromptFormValues>({
    resolver: zodResolver(promptSchema),
    defaultValues: {
      title: initialPrompt?.title || "",
      description: initialPrompt?.description || "",
      content: initialPrompt?.content || "",
      category_id: initialPrompt?.category?.id || "",
      ai_tool: initialPrompt?.ai_tool || "ChatGPT",
      visibility: initialPrompt?.visibility || "PRIVATE",
    },
  });

  useEffect(() => {
    api.listCategories().then(setCategories).catch(() => {});
  }, []);

  const currentVisibility = watch("visibility");

  const addTag = () => {
    const cleaned = tagInput.trim().toLowerCase().replace(/^#/, "");
    if (!cleaned || tags.includes(cleaned) || tags.length >= 12) {
      setTagInput("");
      return;
    }
    setTags((prev) => [...prev, cleaned]);
    setTagInput("");
  };

  const removeTag = (tag: string) => {
    setTags((prev) => prev.filter((t) => t !== tag));
  };

  const visibilityOptions: { value: PromptVisibility; label: string; desc: string; icon: React.ReactNode }[] = [
    {
      value: "PRIVATE",
      label: "Private",
      desc: "Only you can view and edit",
      icon: <Lock className="w-4 h-4" />,
    },
    {
      value: "CONNECTIONS",
      label: "Connections",
      desc: "Accepted squad connections only",
      icon: <Users className="w-4 h-4" />,
    },
    {
      value: "PUBLIC",
      label: "Public",
      desc: "Discoverable across PROMPTPOP",
      icon: <Globe className="w-4 h-4" />,
    },
  ];

  return (
    <RetroWindow title={initialPrompt ? "EDIT_PROMPT.EXE" : "CREATE_PROMPT.EXE"} accent="purple">
      <form
        onSubmit={handleSubmit((vals) => onSubmit({ ...vals, tags }))}
        className="p-5 sm:p-7 space-y-6 bg-white dark:bg-[#18183A]"
      >
        <div>
          <label className="block font-display font-bold text-sm mb-1.5">Prompt Title *</label>
          <input
            {...register("title")}
            placeholder="e.g., Y2K Cyber Brand Voice Architect"
            className="w-full px-4 py-2.5 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] focus:bg-white dark:focus:bg-[#1E1E46] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6] font-medium"
          />
          {errors.title && <p className="text-xs text-[#FF4FD8] font-bold mt-1">{errors.title.message}</p>}
        </div>

        <div>
          <label className="block font-display font-bold text-sm mb-1.5">Short Description *</label>
          <textarea
            {...register("description")}
            rows={2}
            placeholder="What does this prompt accomplish? Mention inputs like {{topic}}..."
            className="w-full px-4 py-2.5 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] focus:bg-white dark:focus:bg-[#1E1E46] focus:outline-none focus:ring-2 focus:ring-[#8B5CF6] text-sm"
          />
          {errors.description && (
            <p className="text-xs text-[#FF4FD8] font-bold mt-1">{errors.description.message}</p>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="font-display font-bold text-sm flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-[#8B5CF6] dark:text-[#C7FF6B]" />
              Prompt Template / Content *
            </label>
            <span className="text-[11px] font-mono text-[#101027]/60 dark:text-[#DCCBFF]/75">
              Tip: Use {"{{variable}}"} for dynamic slots
            </span>
          </div>
          <textarea
            {...register("content")}
            rows={9}
            placeholder="Act as a senior full-stack architect..."
            className="w-full px-4 py-3 rounded-xl border-2 border-[#101027] dark:border-[#38BDF8] bg-[#101027] dark:bg-[#09091A] text-[#FFF9F0] placeholder:text-[#DCCBFF]/40 font-mono text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-[#C7FF6B]"
          />
          {errors.content && <p className="text-xs text-[#FF4FD8] font-bold mt-1">{errors.content.message}</p>}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block font-display font-bold text-sm mb-1.5">Category</label>
            <select
              {...register("category_id")}
              className="w-full px-4 py-2.5 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] focus:bg-white dark:focus:bg-[#1E1E46] focus:outline-none font-medium text-sm"
            >
              <option value="">Uncategorized</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-display font-bold text-sm mb-1.5">Target AI Tool *</label>
            <select
              {...register("ai_tool")}
              className="w-full px-4 py-2.5 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] focus:bg-white dark:focus:bg-[#1E1E46] focus:outline-none font-medium text-sm"
            >
              {AI_TOOLS.map((tool) => (
                <option key={tool} value={tool}>
                  {tool}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block font-display font-bold text-sm mb-1.5">Tags (up to 12)</label>
          <div className="flex gap-2">
            <input
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === ",") {
                  e.preventDefault();
                  addTag();
                }
              }}
              placeholder="Add tag and press Enter (e.g. coding, y2k, claude)"
              className="flex-1 px-4 py-2 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] focus:bg-white dark:focus:bg-[#1E1E46] focus:outline-none text-sm font-mono"
            />
            <RetroButton type="button" variant="blue" size="sm" onClick={addTag}>
              <Plus className="w-4 h-4" />
              Add
            </RetroButton>
          </div>
          {tags.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-3">
              {tags.map((t) => (
                <span
                  key={t}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border-[1.5px] border-[#101027] bg-[#DCCBFF] text-[#101027] text-xs font-mono font-bold"
                >
                  #{t}
                  <button type="button" onClick={() => removeTag(t)} className="hover:text-[#FF4FD8]">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        <div>
          <label className="block font-display font-bold text-sm mb-2">Visibility & Privacy *</label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {visibilityOptions.map((opt) => {
              const active = currentVisibility === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setValue("visibility", opt.value)}
                  className={cn(
                    "text-left p-3.5 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] transition-all",
                    active
                      ? "bg-[#C7FF6B] text-[#101027] shadow-retro dark:shadow-[4px_4px_0px_#FF4FD8]"
                      : "bg-[#FFF9F0] dark:bg-[#1E1E46] text-[#101027] dark:text-[#FFF9F0] hover:bg-[#DCCBFF]/40 dark:hover:bg-[#2A2A60]"
                  )}
                >
                  <div className="flex items-center gap-2 font-display font-bold text-sm">
                    {opt.icon}
                    {opt.label}
                  </div>
                  <p className={cn("text-xs mt-1", active ? "text-[#101027]/80" : "text-[#101027]/75 dark:text-[#DCCBFF]/75")}>
                    {opt.desc}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        <div className="pt-2 flex justify-end gap-3">
          <RetroButton type="submit" variant="pink" size="lg" disabled={isSubmitting}>
            <Save className="w-4 h-4" />
            {isSubmitting ? "Saving..." : submitLabel}
          </RetroButton>
        </div>
      </form>
    </RetroWindow>
  );
}
