"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { LogIn, Sparkles } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { RetroButton, RetroWindow } from "@/components/ui/RetroPrimitives";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

const loginSchema = z.object({
  email_or_username: z.string().min(1, "Enter your email or username"),
  password: z.string().min(1, "Enter your password"),
});

type LoginValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const { login } = useAuth();
  const { toast } = useToast();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  const onSubmit = async (vals: LoginValues) => {
    try {
      const user = await login(vals.email_or_username, vals.password);
      toast({ title: `Welcome back, @${user.username}!` });
      router.push("/dashboard");
    } catch (err: unknown) {
      toast({ title: "Login failed", description: (err as Error).message, kind: "error" });
    }
  };

  const fillDemo = () => {
    setValue("email_or_username", "novapixel");
    setValue("password", "PromptPop2026!");
  };

  return (
    <div className="min-h-screen y2k-grid-bg flex flex-col items-center justify-center p-4 sm:p-6 relative">
      <div className="absolute top-4 right-4">
        <ThemeToggle showLabel />
      </div>

      <Link href="/" className="flex items-center gap-2.5 mb-6">
        <span className="w-9 h-9 rounded-xl border-2 border-[#101027] bg-[#C7FF6B] text-[#101027] shadow-retro flex items-center justify-center">
          <Sparkles className="w-5 h-5" />
        </span>
        <span className="font-display font-black text-2xl">PROMPTPOP</span>
      </Link>

      <RetroWindow title="USER_LOGIN.EXE" badge="AUTH" accent="purple" className="w-full max-w-md shadow-retro-lg">
        <form onSubmit={handleSubmit(onSubmit)} className="p-6 sm:p-8 bg-white dark:bg-[#18183A] space-y-4">
          <div>
            <h1 className="font-display font-bold text-2xl">Sign in to PROMPTPOP</h1>
            <p className="text-xs text-[#101027]/70 dark:text-[#DCCBFF]/75 mt-1">
              Access your private vault, squad feed, and collections.
            </p>
          </div>

          <div className="p-3 rounded-xl border-[1.5px] border-[#101027] dark:border-[#8B5CF6] bg-[#DCCBFF]/45 dark:bg-[#232354] flex items-center justify-between gap-2">
            <div className="text-xs font-mono">
              <p className="font-bold">Demo Creator Account:</p>
              <p>novapixel / PromptPop2026!</p>
            </div>
            <RetroButton type="button" variant="blue" size="sm" onClick={fillDemo}>
              Auto-fill
            </RetroButton>
          </div>

          <div>
            <label className="block font-display font-bold text-xs uppercase mb-1">Username or Email</label>
            <input
              {...register("email_or_username")}
              placeholder="novapixel or nova@promptpop.io"
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] focus:bg-white dark:focus:bg-[#1E1E46] focus:outline-none text-sm"
            />
            {errors.email_or_username && (
              <p className="text-xs text-[#FF4FD8] font-bold mt-1">{errors.email_or_username.message}</p>
            )}
          </div>

          <div>
            <label className="block font-display font-bold text-xs uppercase mb-1">Password</label>
            <input
              {...register("password")}
              type="password"
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] focus:bg-white dark:focus:bg-[#1E1E46] focus:outline-none text-sm"
            />
            {errors.password && <p className="text-xs text-[#FF4FD8] font-bold mt-1">{errors.password.message}</p>}
          </div>

          <RetroButton type="submit" variant="pink" size="lg" className="w-full" disabled={isSubmitting}>
            <LogIn className="w-4 h-4" />
            {isSubmitting ? "Signing In..." : "Sign In"}
          </RetroButton>

          <p className="text-center text-xs text-[#101027]/75 dark:text-[#DCCBFF]/75 pt-2">
            New to PROMPTPOP?{" "}
            <Link href="/signup" className="font-bold text-[#8B5CF6] dark:text-[#C7FF6B] underline">
              Create an account
            </Link>
          </p>
        </form>
      </RetroWindow>
    </div>
  );
}
