"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Bookmark,
  Compass,
  FolderKanban,
  GitFork,
  Globe,
  Lock,
  ShieldCheck,
  Sparkles,
  Users,
  Zap,
} from "lucide-react";
import { api } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import type { Prompt, UserPublic } from "@/types";
import { RetroBadge, RetroButton, RetroWindow } from "@/components/ui/RetroPrimitives";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { PromptCard } from "@/components/PromptCard";
import { RetroAvatar } from "@/components/ui/RetroAvatar";

export default function LandingPage() {
  const { user } = useAuth();
  const [featuredPrompts, setFeaturedPrompts] = useState<Prompt[]>([]);
  const [creators, setCreators] = useState<UserPublic[]>([]);

  useEffect(() => {
    api
      .listPrompts({ scope: "discover", sort: "trending", page_size: 3 })
      .then((res) => setFeaturedPrompts(res.items))
      .catch(() => {});
    api
      .listUsers({ page_size: 4 })
      .then((res) => setCreators(res.items))
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen y2k-grid-bg text-[#101027] dark:text-[#FFF9F0]">
      {/* Navbar */}
      <header className="sticky top-0 z-30 border-b-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0]/95 dark:bg-[#101027]/95 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl border-2 border-[#101027] bg-[#C7FF6B] text-[#101027] shadow-[2px_2px_0px_#101027] flex items-center justify-center">
              <Sparkles className="w-5 h-5" />
            </span>
            <span className="font-display font-black text-xl tracking-tight">PROMPTPOP</span>
            <span className="hidden sm:inline-block font-pixel text-[10px] px-2 py-0.5 rounded-md border border-[#101027] bg-[#DCCBFF] text-[#101027]">
              v2.0
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 font-display font-bold text-sm">
            <Link href="/discover" className="hover:text-[#8B5CF6] dark:hover:text-[#C7FF6B] transition-colors">
              Discover
            </Link>
            <Link href="/collections" className="hover:text-[#8B5CF6] dark:hover:text-[#C7FF6B] transition-colors">
              Collections
            </Link>
            <a href="#features" className="hover:text-[#8B5CF6] dark:hover:text-[#C7FF6B] transition-colors">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-[#8B5CF6] dark:hover:text-[#C7FF6B] transition-colors">
              How It Works
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            {user ? (
              <Link href="/dashboard">
                <RetroButton variant="acid" size="sm">
                  Open Dashboard <ArrowRight className="w-4 h-4" />
                </RetroButton>
              </Link>
            ) : (
              <>
                <Link href="/login">
                  <RetroButton variant="outline" size="sm">
                    Login
                  </RetroButton>
                </Link>
                <Link href="/signup">
                  <RetroButton variant="pink" size="sm">
                    Get Started
                  </RetroButton>
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      {/* Marquee Ribbon */}
      <div className="border-b-2 border-[#101027] dark:border-[#8B5CF6] bg-[#101027] dark:bg-[#09091A] text-[#C7FF6B] py-2 overflow-hidden">
        <div className="flex whitespace-nowrap animate-marquee font-mono text-xs font-bold tracking-widest uppercase">
          {Array.from({ length: 6 }).map((_, i) => (
            <span key={i} className="mx-6">
              ★ SAVE PRIVATE PROMPTS ★ SHARE WITH CONNECTIONS ★ REMIX PUBLIC GEMS ★ CHATGPT • CLAUDE • GEMINI • MIDJOURNEY
            </span>
          ))}
        </div>
      </div>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 pb-16 lg:pt-20 lg:pb-24">
        <div className="grid lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#DCCBFF] text-[#101027] shadow-[3px_3px_0px_#101027] dark:shadow-[3px_3px_0px_#8B5CF6]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FF4FD8] animate-pulse" />
              <span className="font-mono text-xs font-bold uppercase tracking-wide">
                Y2K AI Prompt Vault & Social Universe
              </span>
            </div>

            <h1 className="font-display font-bold text-4xl sm:text-5xl lg:text-6xl leading-[1.06] tracking-tight text-[#101027] dark:text-[#FFF9F0]">
              Your prompts. Your creativity.{" "}
              <span className="inline-block px-3 py-0.5 rounded-2xl bg-[#FF4FD8] text-white border-2 border-[#101027] dark:border-[#FFF9F0] shadow-retro dark:shadow-[4px_4px_0px_#8B5CF6]">
                Your universe.
              </span>
            </h1>

            <p className="text-base sm:text-lg text-[#101027]/80 dark:text-[#DCCBFF]/85 max-w-2xl leading-relaxed">
              Build your personal prompt command center, keep secret templates private, share exclusives with your
              trusted connections, and remix top community prompts across ChatGPT, Claude, Gemini, and Midjourney.
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link href={user ? "/dashboard" : "/signup"}>
                <RetroButton variant="acid" size="lg">
                  {user ? "Go to Dashboard" : "Get Started Free"}
                  <ArrowRight className="w-5 h-5" />
                </RetroButton>
              </Link>
              <Link href="/discover">
                <RetroButton variant="outline" size="lg">
                  <Compass className="w-5 h-5 text-[#8B5CF6] dark:text-[#38BDF8]" />
                  Explore Prompts
                </RetroButton>
              </Link>
            </div>

            <div className="flex flex-wrap gap-6 pt-4 text-xs font-mono font-bold text-[#101027]/75 dark:text-[#DCCBFF]/80">
              <span className="flex items-center gap-1.5">
                <Lock className="w-4 h-4 text-[#8B5CF6] dark:text-[#C7FF6B]" /> 3-Tier Privacy Controls
              </span>
              <span className="flex items-center gap-1.5">
                <GitFork className="w-4 h-4 text-[#FF4FD8]" /> 1-Click Prompt Remixing
              </span>
              <span className="flex items-center gap-1.5">
                <FolderKanban className="w-4 h-4 text-[#38BDF8]" /> Curated Collections
              </span>
            </div>
          </div>

          {/* Animated Floating Prompt Windows */}
          <div className="lg:col-span-5 relative min-h-[380px] flex items-center justify-center">
            <motion.div
              animate={{ y: [0, -10, 0] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
              className="w-full max-w-md z-10"
            >
              <RetroWindow title="NEON_ARCHITECT.PRM" badge="PUBLIC" accent="purple" className="shadow-retro-lg">
                <div className="p-5 space-y-3 bg-white dark:bg-[#18183A]">
                  <div className="flex items-center justify-between">
                    <RetroBadge colorClass="bg-[#38BDF8] text-[#101027]">Gemini</RetroBadge>
                    <RetroBadge colorClass="bg-[#C7FF6B] text-[#101027]">★ 128 LIKES</RetroBadge>
                  </div>
                  <h3 className="font-display font-bold text-lg">Full-Stack System Architect</h3>
                  <div className="p-3 rounded-xl bg-[#101027] dark:bg-[#09091A] text-[#C7FF6B] font-mono text-xs leading-relaxed border border-[#101027] dark:border-[#38BDF8]/50">
                    &gt;_ Design a resilient API schema for {"{{product}}"} with strict RBAC, PostgreSQL indexes, and
                    zero N+1 queries...
                  </div>
                  <div className="flex items-center justify-between text-xs font-mono text-[#101027]/70 dark:text-[#DCCBFF]/75 pt-1">
                    <span>@novapixel</span>
                    <span className="text-[#FF4FD8] font-bold">240 copies • 19 remixes</span>
                  </div>
                </div>
              </RetroWindow>
            </motion.div>

            <motion.div
              animate={{ y: [0, 8, 0] }}
              transition={{ duration: 3.8, repeat: Infinity, ease: "easeInOut", delay: 0.4 }}
              className="hidden sm:block absolute -bottom-5 -left-4 w-64 z-20"
            >
              <RetroWindow title="CHROME_PACK.MJ" badge="CONNECTIONS" accent="pink">
                <div className="p-3 bg-[#FFF9F0] dark:bg-[#1E1E46] text-xs space-y-1.5">
                  <p className="font-display font-bold">Y2K Liquid Chrome Sticker</p>
                  <p className="font-mono text-[11px] text-[#101027]/70 dark:text-[#DCCBFF]/75">
                    Shared with 14 accepted connections
                  </p>
                </div>
              </RetroWindow>
            </motion.div>

            <motion.div
              animate={{ y: [0, -7, 0] }}
              transition={{ duration: 4.1, repeat: Infinity, ease: "easeInOut", delay: 0.8 }}
              className="hidden sm:block absolute -top-5 -right-2 px-3 py-2 rounded-xl border-2 border-[#101027] bg-[#C7FF6B] text-[#101027] shadow-retro font-pixel text-[11px] z-20"
            >
              + REMIX READY!
            </motion.div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section id="features" className="border-y-2 border-[#101027] dark:border-[#8B5CF6] bg-white dark:bg-[#141432] py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="max-w-2xl mb-10">
            <RetroBadge colorClass="bg-[#8B5CF6] text-white">CORE MODULES</RetroBadge>
            <h2 className="font-display font-bold text-3xl sm:text-4xl mt-3">
              Built like a startup studio for AI builders.
            </h2>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: <ShieldCheck className="w-6 h-6" />,
                title: "Granular Privacy Enforcement",
                desc: "Keep prompts Private, share only with accepted Connections, or publish Publicly—enforced on every backend route.",
                bg: "bg-[#DCCBFF] text-[#101027]",
              },
              {
                icon: <GitFork className="w-6 h-6" />,
                title: "Non-Destructive Remixing",
                desc: "Fork any public or connection prompt into your private library with full attribution back to the original creator.",
                bg: "bg-[#C7FF6B] text-[#101027]",
              },
              {
                icon: <FolderKanban className="w-6 h-6" />,
                title: "Curated Prompt Collections",
                desc: "Organize workflows into Coding, Image Gen, Marketing, or Study packs with independent collection visibility.",
                bg: "bg-[#38BDF8] text-[#101027]",
              },
              {
                icon: <Users className="w-6 h-6" />,
                title: "Trusted Squad Connections",
                desc: "Send, accept, or reject connection requests to unlock a private feed of connection-only prompts.",
                bg: "bg-[#FF4FD8] text-white",
              },
              {
                icon: <Bookmark className="w-6 h-6" />,
                title: "Instant Copy & Version History",
                desc: "One-click copy tracking plus automatic version snapshots whenever you iterate on a prompt.",
                bg: "bg-[#FFF9F0] text-[#101027]",
              },
              {
                icon: <Zap className="w-6 h-6" />,
                title: "Multi-Tool Discovery",
                desc: "Filter by ChatGPT, Claude, Gemini, Midjourney, Cursor, tags, and trending engagement metrics.",
                bg: "bg-[#8B5CF6] text-white",
              },
            ].map((feat) => (
              <div
                key={feat.title}
                className="rounded-2xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#18183A] p-6 shadow-retro dark:shadow-[4px_4px_0px_#8B5CF6] hover:-translate-y-1 transition-transform"
              >
                <div
                  className={`w-12 h-12 rounded-xl border-2 border-[#101027] flex items-center justify-center mb-4 ${feat.bg}`}
                >
                  {feat.icon}
                </div>
                <h3 className="font-display font-bold text-xl">{feat.title}</h3>
                <p className="text-sm text-[#101027]/80 dark:text-[#DCCBFF]/80 mt-2 leading-relaxed">{feat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <RetroBadge colorClass="bg-[#38BDF8] text-[#101027]">WORKFLOW.SYS</RetroBadge>
          <h2 className="font-display font-bold text-3xl sm:text-4xl mt-3">How PROMPTPOP Works</h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {[
            {
              step: "01",
              title: "Save & Tag Your Prompts",
              desc: "Capture templates with AI tool metadata, categories, tags, and automatic version tracking.",
              accent: "purple" as const,
            },
            {
              step: "02",
              title: "Choose Your Visibility",
              desc: "Lock secrets in Private, share alpha with Connections, or broadcast masterpieces Publicly.",
              accent: "pink" as const,
            },
            {
              step: "03",
              title: "Discover, Remix & Collect",
              desc: "Search the universe, copy prompts in one click, remix others' ideas, and build themed collections.",
              accent: "acid" as const,
            },
          ].map((item) => (
            <RetroWindow key={item.step} title={`STEP_${item.step}.BIN`} accent={item.accent}>
              <div className="p-6 bg-white dark:bg-[#18183A] space-y-2">
                <span className="font-pixel text-2xl text-[#8B5CF6] dark:text-[#C7FF6B]">{item.step}</span>
                <h3 className="font-display font-bold text-xl">{item.title}</h3>
                <p className="text-sm text-[#101027]/75 dark:text-[#DCCBFF]/80 leading-relaxed">{item.desc}</p>
              </div>
            </RetroWindow>
          ))}
        </div>
      </section>

      {/* Featured Public Prompts */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <RetroBadge colorClass="bg-[#C7FF6B] text-[#101027]">
              <Globe className="w-3 h-3" /> LIVE FEED
            </RetroBadge>
            <h2 className="font-display font-bold text-3xl mt-2">Featured Public Prompts</h2>
          </div>
          <Link href="/discover">
            <RetroButton variant="outline">
              Browse All Prompts <ArrowRight className="w-4 h-4" />
            </RetroButton>
          </Link>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredPrompts.map((p) => (
            <PromptCard key={p.id} prompt={p} />
          ))}
        </div>
      </section>

      {/* Community Showcase */}
      {creators.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
          <RetroWindow title="COMMUNITY_CREATORS.DIR" accent="navy">
            <div className="p-6 sm:p-8 bg-gradient-to-r from-[#DCCBFF]/40 via-[#FFF9F0] to-[#38BDF8]/20 dark:from-[#1E1E46] dark:via-[#18183A] dark:to-[#18294F]">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div>
                  <h2 className="font-display font-bold text-2xl sm:text-3xl">Meet the Prompt Crafters</h2>
                  <p className="text-sm text-[#101027]/75 dark:text-[#DCCBFF]/80">
                    Connect with creators and unlock shared prompt drops.
                  </p>
                </div>
                <Link href="/connections">
                  <RetroButton variant="blue" size="sm">
                    Find Creators
                  </RetroButton>
                </Link>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {creators.map((c) => (
                  <Link
                    key={c.id}
                    href={`/profile/${c.username}`}
                    className="rounded-2xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-white dark:bg-[#101027] p-4 shadow-retro dark:shadow-[4px_4px_0px_#8B5CF6] hover:-translate-y-1 transition-transform flex items-center gap-3"
                  >
                    <RetroAvatar
                      username={c.username}
                      profileImage={c.profile_image}
                      size={48}
                      className="w-12 h-12 rounded-xl border-2 border-[#101027] bg-[#DCCBFF] shrink-0 object-cover"
                    />
                    <div className="min-w-0">
                      <p className="font-display font-bold text-sm truncate">{c.full_name}</p>
                      <p className="text-xs font-mono text-[#8B5CF6] dark:text-[#38BDF8] truncate">@{c.username}</p>
                      <p className="text-[11px] font-mono text-[#101027]/65 dark:text-[#DCCBFF]/70 mt-0.5">
                        {c.public_prompts_count} public prompts
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </RetroWindow>
        </section>
      )}

      {/* Footer */}
      <footer className="border-t-2 border-[#101027] dark:border-[#8B5CF6] bg-[#101027] dark:bg-[#09091A] text-[#FFF9F0] py-10 mt-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-xl border-2 border-[#FFF9F0] bg-[#FF4FD8] flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </span>
            <span className="font-display font-black text-lg">PROMPTPOP</span>
            <span className="font-mono text-xs text-[#C7FF6B]">{"// EST. Y2K-2026"}</span>
          </div>
          <div className="flex flex-wrap gap-5 text-xs font-mono">
            <Link href="/discover" className="hover:text-[#C7FF6B]">
              Discover
            </Link>
            <Link href="/collections" className="hover:text-[#C7FF6B]">
              Collections
            </Link>
            <Link href="/signup" className="hover:text-[#C7FF6B]">
              Create Account
            </Link>
            <Link href="/login" className="hover:text-[#C7FF6B]">
              Sign In
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
