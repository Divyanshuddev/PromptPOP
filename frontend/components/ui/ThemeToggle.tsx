"use client";

import React from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className, showLabel = false }: { className?: string; showLabel?: boolean }) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
      title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
      className={cn(
        "inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-white dark:bg-[#18183A] text-[#101027] dark:text-[#C7FF6B] hover:bg-[#DCCBFF] dark:hover:bg-[#262654] shadow-[2px_2px_0px_#101027] dark:shadow-[2px_2px_0px_#8B5CF6] transition-all cursor-pointer",
        className
      )}
    >
      {isDark ? <Sun className="w-4 h-4 text-[#C7FF6B]" /> : <Moon className="w-4 h-4 text-[#8B5CF6]" />}
      {showLabel && (
        <span className="font-mono text-xs font-bold uppercase">{isDark ? "Light" : "Dark"}</span>
      )}
    </button>
  );
}
