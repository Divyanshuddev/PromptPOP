"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Bookmark,
  Compass,
  FolderKanban,
  LayoutDashboard,
  Library,
  LogOut,
  Menu,
  Plus,
  Search,
  Settings,
  Sparkles,
  User,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { cn } from "@/lib/utils";
import { RetroAvatar } from "./ui/RetroAvatar";
import { RetroButton } from "./ui/RetroPrimitives";
import { ThemeToggle } from "./ui/ThemeToggle";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { user, unreadNotifications, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const navItems = [
    { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, auth: true },
    { href: "/discover", label: "Discover", icon: Compass, auth: false },
    { href: "/prompts", label: "My Prompts", icon: Library, auth: true },
    { href: "/prompts/new", label: "Create Prompt", icon: Plus, auth: true },
    { href: "/bookmarks", label: "Bookmarks", icon: Bookmark, auth: true },
    { href: "/collections", label: "Collections", icon: FolderKanban, auth: false },
    { href: "/connections", label: "Connections", icon: Users, auth: true },
    { href: "/notifications", label: "Notifications", icon: Bell, auth: true, badge: unreadNotifications },
    { href: "/settings", label: "Settings", icon: Settings, auth: true },
  ];

  const visibleNav = navItems.filter((item) => !item.auth || user);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/discover?q=${encodeURIComponent(searchQuery.trim())}`);
    } else {
      router.push("/discover");
    }
    setMobileOpen(false);
  };

  const handleLogout = async () => {
    await logout();
    setProfileMenuOpen(false);
    router.push("/");
  };

  return (
    <div className="min-h-screen y2k-grid-bg flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#13132E] z-30 transition-colors">
        <div className="h-16 px-5 border-b-2 border-[#101027] dark:border-[#8B5CF6] bg-[#8B5CF6] flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-white">
            <span className="w-8 h-8 rounded-xl border-2 border-[#101027] bg-[#C7FF6B] text-[#101027] flex items-center justify-center shadow-[2px_2px_0px_#101027]">
              <Sparkles className="w-4 h-4" />
            </span>
            <span className="font-display font-black text-xl tracking-tight">PROMPTPOP</span>
          </Link>
        </div>

        <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            const active =
              pathname === item.href ||
              (item.href !== "/dashboard" && item.href !== "/prompts" && pathname.startsWith(item.href));
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center justify-between px-3.5 py-2.5 rounded-xl border-2 font-display font-bold text-sm transition-all",
                  active
                    ? "bg-[#C7FF6B] border-[#101027] shadow-retro dark:shadow-[3px_3px_0px_#FF4FD8] text-[#101027]"
                    : "border-transparent hover:border-[#101027] dark:hover:border-[#8B5CF6] hover:bg-[#DCCBFF]/60 dark:hover:bg-[#232354] text-[#101027] dark:text-[#FFF9F0]"
                )}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  {item.label}
                </span>
                {item.badge && item.badge > 0 ? (
                  <span className="px-2 py-0.5 rounded-full bg-[#FF4FD8] text-white border border-[#101027] text-[10px] font-mono">
                    {item.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t-2 border-[#101027] dark:border-[#8B5CF6] bg-[#DCCBFF]/40 dark:bg-[#19193D]">
          {user ? (
            <Link href="/prompts/new" className="block">
              <RetroButton variant="pink" className="w-full">
                <Plus className="w-4 h-4" />
                New Prompt
              </RetroButton>
            </Link>
          ) : (
            <div className="space-y-2">
              <Link href="/signup" className="block">
                <RetroButton variant="pink" className="w-full">
                  Join PROMPTPOP
                </RetroButton>
              </Link>
              <Link href="/login" className="block">
                <RetroButton variant="outline" className="w-full">
                  Sign In
                </RetroButton>
              </Link>
            </div>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Top Navbar */}
        <header className="sticky top-0 z-20 h-16 border-b-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0]/95 dark:bg-[#101027]/95 backdrop-blur px-4 sm:px-6 flex items-center justify-between gap-3 transition-colors">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-white dark:bg-[#18183A] shadow-[2px_2px_0px_#101027] dark:shadow-[2px_2px_0px_#8B5CF6]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link href="/" className="lg:hidden flex items-center gap-2">
              <span className="w-7 h-7 rounded-lg border-2 border-[#101027] bg-[#C7FF6B] text-[#101027] flex items-center justify-center">
                <Sparkles className="w-4 h-4" />
              </span>
              <span className="font-display font-black text-lg">PROMPTPOP</span>
            </Link>
          </div>

          {/* Search bar */}
          <form onSubmit={handleSearch} className="flex-1 max-w-md hidden sm:flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#101027]/60 dark:text-[#DCCBFF]/70" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search prompts, #tags, AI tools, creators..."
                className="w-full pl-9 pr-4 py-1.5 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-white dark:bg-[#18183A] text-[#101027] dark:text-[#FFF9F0] placeholder:text-[#101027]/50 dark:placeholder:text-[#DCCBFF]/50 focus:outline-none focus:ring-2 focus:ring-[#8B5CF6] text-sm font-medium"
              />
            </div>
          </form>

          {/* Right controls */}
          <div className="flex items-center gap-2.5">
            <ThemeToggle />

            {user ? (
              <>
                <Link
                  href="/notifications"
                  className="relative p-2 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-white dark:bg-[#18183A] hover:bg-[#DCCBFF] dark:hover:bg-[#262654] transition-colors"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadNotifications > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-full bg-[#FF4FD8] text-white border border-[#101027] text-[10px] font-mono font-bold leading-none">
                      {unreadNotifications}
                    </span>
                  )}
                </Link>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setProfileMenuOpen((s) => !s)}
                    className="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-white dark:bg-[#18183A] hover:bg-[#C7FF6B] dark:hover:bg-[#C7FF6B] dark:hover:text-[#101027] transition-colors"
                  >
                    <RetroAvatar
                      username={user.username}
                      profileImage={user.profile_image}
                      size={28}
                      className="w-7 h-7 rounded-lg border border-[#101027] bg-[#DCCBFF] object-cover"
                    />
                    <span className="hidden md:inline font-display font-bold text-xs">@{user.username}</span>
                  </button>

                  {profileMenuOpen && (
                    <div className="absolute right-0 mt-2 w-52 rounded-2xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-white dark:bg-[#18183A] shadow-retro dark:shadow-[4px_4px_0px_#8B5CF6] overflow-hidden z-40">
                      <div className="px-4 py-2.5 bg-[#DCCBFF]/60 dark:bg-[#262658] border-b-2 border-[#101027] dark:border-[#8B5CF6]">
                        <p className="font-display font-bold text-sm truncate">{user.full_name}</p>
                        <p className="text-xs font-mono text-[#101027]/70 dark:text-[#DCCBFF]/80 truncate">
                          @{user.username}
                        </p>
                      </div>
                      <div className="p-1.5 space-y-1">
                        <Link
                          href={`/profile/${user.username}`}
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-[#FFF9F0] dark:hover:bg-[#232354] text-sm font-semibold"
                        >
                          <User className="w-4 h-4" /> Profile
                        </Link>
                        <Link
                          href="/settings"
                          onClick={() => setProfileMenuOpen(false)}
                          className="flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-[#FFF9F0] dark:hover:bg-[#232354] text-sm font-semibold"
                        >
                          <Settings className="w-4 h-4" /> Settings
                        </Link>
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl hover:bg-[#FF4FD8]/20 text-[#FF4FD8] text-sm font-bold text-left"
                        >
                          <LogOut className="w-4 h-4" /> Log Out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <Link href="/login">
                  <RetroButton variant="outline" size="sm">
                    Login
                  </RetroButton>
                </Link>
                <Link href="/signup">
                  <RetroButton variant="pink" size="sm">
                    Sign Up
                  </RetroButton>
                </Link>
              </div>
            )}
          </div>
        </header>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-[#101027]/70" onClick={() => setMobileOpen(false)} />
            <div className="relative w-72 max-w-[85vw] bg-[#FFF9F0] dark:bg-[#13132E] border-r-2 border-[#101027] dark:border-[#8B5CF6] h-full flex flex-col z-10">
              <div className="h-16 px-4 border-b-2 border-[#101027] dark:border-[#8B5CF6] bg-[#8B5CF6] text-white flex items-center justify-between">
                <span className="font-display font-black text-lg">PROMPTPOP.OS</span>
                <div className="flex items-center gap-2">
                  <ThemeToggle />
                  <button type="button" onClick={() => setMobileOpen(false)} className="p-1.5 rounded-lg bg-white/20">
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              <form onSubmit={handleSearch} className="p-3 border-b-2 border-[#101027] dark:border-[#8B5CF6]">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search prompts..."
                  className="w-full px-3 py-2 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-white dark:bg-[#18183A] text-sm"
                />
              </form>
              <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
                {visibleNav.map((item) => {
                  const Icon = item.icon;
                  const active = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={cn(
                        "flex items-center justify-between px-3 py-2.5 rounded-xl border-2 font-display font-bold text-sm",
                        active
                          ? "bg-[#C7FF6B] border-[#101027] text-[#101027]"
                          : "border-transparent hover:bg-[#DCCBFF]/50 dark:hover:bg-[#232354] text-[#101027] dark:text-[#FFF9F0]"
                      )}
                    >
                      <span className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4" />
                        {item.label}
                      </span>
                      {item.badge && item.badge > 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#FF4FD8] text-white text-[10px] font-mono">
                          {item.badge}
                        </span>
                      ) : null}
                    </Link>
                  );
                })}
              </nav>
            </div>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
