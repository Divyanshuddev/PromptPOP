"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { Sparkles } from "lucide-react";

export function RetroWindow({
  title = "PROMPTPOP.EXE",
  badge,
  accent = "purple",
  className,
  children,
}: {
  title?: string;
  badge?: string;
  accent?: "purple" | "pink" | "blue" | "acid" | "navy";
  className?: string;
  children: React.ReactNode;
}) {
  const barColors = {
    purple: "bg-[#8B5CF6] text-white",
    pink: "bg-[#FF4FD8] text-white",
    blue: "bg-[#38BDF8] text-[#101027]",
    acid: "bg-[#C7FF6B] text-[#101027]",
    navy: "bg-[#101027] text-[#FFF9F0] dark:bg-[#232356]",
  }[accent];

  return (
    <div
      className={cn(
        "rounded-2xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-white dark:bg-[#18183A] shadow-retro dark:shadow-[4px_4px_0px_#8B5CF6] overflow-hidden transition-colors",
        className
      )}
    >
      <div
        className={cn(
          "px-3.5 py-2 border-b-2 border-[#101027] dark:border-[#8B5CF6] flex items-center justify-between gap-2",
          barColors
        )}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex gap-1 shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-[#FFF9F0] border border-[#101027]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#C7FF6B] border border-[#101027]" />
            <span className="w-2.5 h-2.5 rounded-full bg-[#FF4FD8] border border-[#101027]" />
          </span>
          <span className="font-mono text-xs font-bold tracking-wider uppercase truncate">{title}</span>
        </div>
        {badge ? (
          <span className="font-pixel text-[10px] px-2 py-0.5 rounded-md bg-[#101027] text-[#C7FF6B] shrink-0">
            {badge}
          </span>
        ) : (
          <div className="flex items-center gap-1 opacity-80 shrink-0">
            <span className="w-3.5 h-3.5 rounded border border-current flex items-center justify-center text-[9px] leading-none font-mono">
              _
            </span>
            <span className="w-3.5 h-3.5 rounded border border-current flex items-center justify-center text-[9px] leading-none font-mono">
              ×
            </span>
          </div>
        )}
      </div>
      <div>{children}</div>
    </div>
  );
}

interface RetroButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "pink" | "blue" | "acid" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}

export function RetroButton({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: RetroButtonProps) {
  const variants = {
    primary:
      "bg-[#8B5CF6] text-white border-2 border-[#101027] dark:border-[#DCCBFF] shadow-retro dark:shadow-[4px_4px_0px_#38BDF8] hover:bg-[#7C3AED] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none glossy-btn",
    pink:
      "bg-[#FF4FD8] text-white border-2 border-[#101027] dark:border-[#DCCBFF] shadow-retro dark:shadow-[4px_4px_0px_#8B5CF6] hover:bg-[#EC3AC6] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none glossy-btn",
    blue:
      "bg-[#38BDF8] text-[#101027] border-2 border-[#101027] dark:border-[#FFF9F0] shadow-retro dark:shadow-[4px_4px_0px_#8B5CF6] hover:bg-[#1EB2F5] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none glossy-btn",
    acid:
      "bg-[#C7FF6B] text-[#101027] border-2 border-[#101027] dark:border-[#FFF9F0] shadow-retro dark:shadow-[4px_4px_0px_#FF4FD8] hover:bg-[#B8F852] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none glossy-btn",
    outline:
      "bg-[#FFF9F0] dark:bg-[#1E1E46] text-[#101027] dark:text-[#FFF9F0] border-2 border-[#101027] dark:border-[#8B5CF6] shadow-retro dark:shadow-[4px_4px_0px_#8B5CF6] hover:bg-[#DCCBFF] dark:hover:bg-[#2A2A60] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
    ghost: "bg-transparent text-[#101027] dark:text-[#FFF9F0] hover:bg-[#DCCBFF]/60 dark:hover:bg-[#2A2A60] border-2 border-transparent",
    danger:
      "bg-[#FF4FD8] text-white border-2 border-[#101027] dark:border-[#DCCBFF] shadow-retro dark:shadow-[4px_4px_0px_#8B5CF6] hover:bg-red-500 active:translate-x-[2px] active:translate-y-[2px] active:shadow-none",
  };

  const sizes = {
    sm: "px-3 py-1.5 text-xs rounded-xl",
    md: "px-4 py-2.5 text-sm rounded-xl",
    lg: "px-6 py-3 text-base rounded-2xl",
  };

  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 font-display font-bold transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function RetroBadge({
  children,
  colorClass = "bg-[#DCCBFF] text-[#101027]",
  className,
}: {
  children: React.ReactNode;
  colorClass?: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border-[1.5px] border-[#101027] text-[11px] font-mono font-bold tracking-tight",
        colorClass,
        className
      )}
    >
      {children}
    </span>
  );
}

export function RetroEmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <RetroWindow title="EMPTY_SECTOR.DAT" accent="navy" className="max-w-lg mx-auto my-8">
      <div className="p-8 text-center bg-gradient-to-b from-[#FFF9F0] to-[#DCCBFF]/35 dark:from-[#18183A] dark:to-[#1E1E46]">
        <div className="w-16 h-16 mx-auto mb-4 rounded-2xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#C7FF6B] shadow-retro flex items-center justify-center">
          <Sparkles className="w-8 h-8 text-[#101027]" />
        </div>
        <h3 className="font-display font-bold text-xl text-[#101027] dark:text-[#FFF9F0]">{title}</h3>
        <p className="text-sm text-[#101027]/75 dark:text-[#DCCBFF]/80 mt-2 max-w-sm mx-auto">{description}</p>
        {action && <div className="mt-5 flex justify-center">{action}</div>}
      </div>
    </RetroWindow>
  );
}

export function RetroLoadingGrid({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="h-64 rounded-2xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-white/80 dark:bg-[#18183A] shadow-retro dark:shadow-[4px_4px_0px_#8B5CF6] p-5 animate-pulse flex flex-col justify-between"
        >
          <div className="space-y-3">
            <div className="flex gap-2">
              <div className="h-5 w-20 rounded-full bg-[#DCCBFF] dark:bg-[#2A2A60]" />
              <div className="h-5 w-16 rounded-full bg-[#38BDF8]/40" />
            </div>
            <div className="h-6 w-3/4 rounded-lg bg-[#101027]/15 dark:bg-[#FFF9F0]/15" />
            <div className="h-4 w-full rounded bg-[#101027]/10 dark:bg-[#FFF9F0]/10" />
            <div className="h-4 w-5/6 rounded bg-[#101027]/10 dark:bg-[#FFF9F0]/10" />
          </div>
          <div className="flex justify-between items-center pt-4 border-t border-[#101027]/10 dark:border-[#8B5CF6]/30">
            <div className="h-7 w-24 rounded-full bg-[#DCCBFF]/70 dark:bg-[#2A2A60]" />
            <div className="h-8 w-20 rounded-xl bg-[#C7FF6B]/60 dark:bg-[#C7FF6B]/30" />
          </div>
        </div>
      ))}
    </div>
  );
}
