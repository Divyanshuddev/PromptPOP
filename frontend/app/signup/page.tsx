"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Sparkles, UserPlus } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { RetroButton, RetroWindow } from "@/components/ui/RetroPrimitives";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

const signupSchema = z.object({
  username: z
    .string()
    .min(3, "Username must be at least 3 characters")
    .max(32)
    .regex(/^[a-zA-Z0-9_.-]+$/, "Letters, numbers, _, ., - only"),
  full_name: z.string().min(1, "Full name is required").max(120),
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  profile_image: z.string().optional(),
});

type SignupValues = z.infer<typeof signupSchema>;

export default function SignUpPage() {
  const { register: registerUser } = useAuth();
  const { toast } = useToast();
  const router = useRouter();

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupValues>({
    resolver: zodResolver(signupSchema),
  });

  const onSubmit = async (vals: SignupValues) => {
    try {
      await registerUser({
        username: vals.username.trim().toLowerCase(),
        full_name: vals.full_name.trim(),
        email: vals.email.trim(),
        password: vals.password,
        profile_image: vals.profile_image?.trim() || undefined,
      });
      toast({ title: "Welcome to PROMPTPOP!", description: "Your account is ready." });
      router.push("/dashboard");
    } catch (err: unknown) {
      toast({ title: "Registration failed", description: (err as Error).message, kind: "error" });
    }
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

      <RetroWindow title="NEW_USER_SETUP.EXE" badge="JOIN" accent="pink" className="w-full max-w-md shadow-retro-lg">
        <form onSubmit={handleSubmit(onSubmit)} className="p-6 sm:p-8 bg-white dark:bg-[#18183A] space-y-4">
          <div>
            <h1 className="font-display font-bold text-2xl">Create your PROMPTPOP ID</h1>
            <p className="text-xs text-[#101027]/70 dark:text-[#DCCBFF]/75 mt-1">
              Build your prompt vault and connect with AI creators.
            </p>
          </div>

          <div>
            <label className="block font-display font-bold text-xs uppercase mb-1">Username *</label>
            <input
              {...register("username")}
              placeholder="cybercrafter"
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] focus:bg-white dark:focus:bg-[#1E1E46] focus:outline-none text-sm font-mono"
            />
            {errors.username && <p className="text-xs text-[#FF4FD8] font-bold mt-1">{errors.username.message}</p>}
          </div>

          <div>
            <label className="block font-display font-bold text-xs uppercase mb-1">Full Name *</label>
            <input
              {...register("full_name")}
              placeholder="Alex Mercer"
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] focus:bg-white dark:focus:bg-[#1E1E46] focus:outline-none text-sm"
            />
            {errors.full_name && <p className="text-xs text-[#FF4FD8] font-bold mt-1">{errors.full_name.message}</p>}
          </div>

          <div>
            <label className="block font-display font-bold text-xs uppercase mb-1">Email *</label>
            <input
              {...register("email")}
              type="email"
              placeholder="alex@domain.com"
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] focus:bg-white dark:focus:bg-[#1E1E46] focus:outline-none text-sm"
            />
            {errors.email && <p className="text-xs text-[#FF4FD8] font-bold mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block font-display font-bold text-xs uppercase mb-1">Password *</label>
            <input
              {...register("password")}
              type="password"
              placeholder="Min. 8 characters"
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] focus:bg-white dark:focus:bg-[#1E1E46] focus:outline-none text-sm"
            />
            {errors.password && <p className="text-xs text-[#FF4FD8] font-bold mt-1">{errors.password.message}</p>}
          </div>

          <div>
            <label className="block font-display font-bold text-xs uppercase mb-1">
              Profile Image URL (Optional)
            </label>
            <input
              {...register("profile_image")}
              placeholder="https://... (leave blank for retro pixel avatar)"
              className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] focus:bg-white dark:focus:bg-[#1E1E46] focus:outline-none text-sm"
            />
          </div>

          <RetroButton type="submit" variant="acid" size="lg" className="w-full" disabled={isSubmitting}>
            <UserPlus className="w-4 h-4" />
            {isSubmitting ? "Creating Account..." : "Launch Account"}
          </RetroButton>

          <p className="text-center text-xs text-[#101027]/75 dark:text-[#DCCBFF]/75 pt-2">
            Already have an account?{" "}
            <Link href="/login" className="font-bold text-[#8B5CF6] dark:text-[#C7FF6B] underline">
              Sign In
            </Link>
          </p>
        </form>
      </RetroWindow>
    </div>
  );
}
