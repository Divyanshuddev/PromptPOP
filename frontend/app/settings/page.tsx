"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Moon, Save, Settings as SettingsIcon, Sun } from "lucide-react";
import { api } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/useToast";
import { useTheme } from "@/hooks/useTheme";
import { cn } from "@/lib/utils";
import { AppShell } from "@/components/AppShell";
import { RetroAvatar } from "@/components/ui/RetroAvatar";
import { RetroButton, RetroLoadingGrid, RetroWindow } from "@/components/ui/RetroPrimitives";

export default function SettingsPage() {
  const { user, loading: authLoading, setUser } = useAuth();
  const { toast } = useToast();
  const { theme, setTheme } = useTheme();
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [profileImage, setProfileImage] = useState("");
  const [notifyOnLike, setNotifyOnLike] = useState(true);
  const [notifyOnBookmark, setNotifyOnBookmark] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace("/login");
      return;
    }
    if (user) {
      setFullName(user.full_name);
      setUsername(user.username);
      setBio(user.bio || "");
      setProfileImage(user.profile_image || "");
      setNotifyOnLike(user.notify_on_like);
      setNotifyOnBookmark(user.notify_on_bookmark);
    }
  }, [user, authLoading, router]);

  if (authLoading || !user) {
    return (
      <AppShell>
        <RetroLoadingGrid count={2} />
      </AppShell>
    );
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await api.updateMe({
        full_name: fullName.trim(),
        username: username.trim().toLowerCase(),
        bio: bio.trim(),
        profile_image: profileImage.trim(),
        notify_on_like: notifyOnLike,
        notify_on_bookmark: notifyOnBookmark,
      });
      setUser(updated);
      toast({ title: "Settings Saved!", description: "Your profile and privacy preferences are updated." });
    } catch (err: unknown) {
      toast({ title: "Update failed", description: (err as Error).message, kind: "error" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <AppShell>
      <div className="max-w-2xl mx-auto space-y-6">
        <RetroWindow title="USER_SETTINGS.CFG" accent="navy">
          <form onSubmit={handleSave} className="p-6 sm:p-8 bg-white dark:bg-[#18183A] space-y-6">
            <div className="flex items-center gap-3">
              <SettingsIcon className="w-7 h-7 text-[#8B5CF6] dark:text-[#C7FF6B]" />
              <div>
                <h1 className="font-display font-bold text-2xl">Account & Appearance Settings</h1>
                <p className="text-xs text-[#101027]/70 dark:text-[#DCCBFF]/75">
                  Customize your public creator profile, theme mode, and alert privacy.
                </p>
              </div>
            </div>

            {/* Theme Switcher */}
            <div className="p-4 rounded-2xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] space-y-3">
              <p className="font-mono text-xs font-bold uppercase">Interface Theme Mode</p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setTheme("light")}
                  className={cn(
                    "p-3 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] flex items-center justify-center gap-2 font-display font-bold text-sm transition-all",
                    theme === "light"
                      ? "bg-[#C7FF6B] text-[#101027] shadow-retro"
                      : "bg-white dark:bg-[#18183A] hover:bg-[#DCCBFF]/40"
                  )}
                >
                  <Sun className="w-4 h-4" /> Y2K Cream (Light)
                </button>
                <button
                  type="button"
                  onClick={() => setTheme("dark")}
                  className={cn(
                    "p-3 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] flex items-center justify-center gap-2 font-display font-bold text-sm transition-all",
                    theme === "dark"
                      ? "bg-[#8B5CF6] text-white shadow-[4px_4px_0px_#38BDF8]"
                      : "bg-white dark:bg-[#18183A] hover:bg-[#DCCBFF]/40"
                  )}
                >
                  <Moon className="w-4 h-4" /> Cyber Night (Dark)
                </button>
              </div>
            </div>

            <div className="flex items-center gap-4 p-4 rounded-2xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027]">
              <RetroAvatar
                username={username || user.username}
                profileImage={profileImage}
                size={64}
                className="w-16 h-16 rounded-xl border-2 border-[#101027] bg-[#DCCBFF] object-cover shrink-0"
              />
              <div className="flex-1 min-w-0">
                <p className="font-display font-bold text-sm">{fullName || user.full_name}</p>
                <p className="font-mono text-xs text-[#8B5CF6] dark:text-[#38BDF8]">@{username || user.username}</p>
                <p className="font-mono text-[11px] text-[#101027]/60 dark:text-[#DCCBFF]/70 truncate">
                  {user.email}
                </p>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-display font-bold text-xs uppercase mb-1">Full Name</label>
                <input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] text-sm"
                />
              </div>
              <div>
                <label className="block font-display font-bold text-xs uppercase mb-1">Username</label>
                <input
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  required
                  className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] text-sm font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block font-display font-bold text-xs uppercase mb-1">Profile Image URL</label>
              <input
                value={profileImage}
                onChange={(e) => setProfileImage(e.target.value)}
                placeholder="https://..."
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] text-sm"
              />
            </div>

            <div>
              <label className="block font-display font-bold text-xs uppercase mb-1">Bio</label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                rows={3}
                maxLength={500}
                placeholder="Tell the community what AI tools and workflows you craft..."
                className="w-full px-3.5 py-2.5 rounded-xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#FFF9F0] dark:bg-[#101027] text-sm"
              />
            </div>

            <div className="p-4 rounded-2xl border-2 border-[#101027] dark:border-[#8B5CF6] bg-[#DCCBFF]/30 dark:bg-[#232354] space-y-3">
              <p className="font-mono text-xs font-bold uppercase">Notification Privacy Preferences</p>
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="text-sm font-medium">Notify me when someone likes my prompt</span>
                <input
                  type="checkbox"
                  checked={notifyOnLike}
                  onChange={(e) => setNotifyOnLike(e.target.checked)}
                  className="w-5 h-5 accent-[#8B5CF6]"
                />
              </label>
              <label className="flex items-center justify-between gap-3 cursor-pointer">
                <span className="text-sm font-medium">Notify me when someone bookmarks my prompt</span>
                <input
                  type="checkbox"
                  checked={notifyOnBookmark}
                  onChange={(e) => setNotifyOnBookmark(e.target.checked)}
                  className="w-5 h-5 accent-[#8B5CF6]"
                />
              </label>
            </div>

            <div className="flex justify-end">
              <RetroButton type="submit" variant="acid" size="lg" disabled={saving}>
                <Save className="w-4 h-4" />
                {saving ? "Saving..." : "Save Settings"}
              </RetroButton>
            </div>
          </form>
        </RetroWindow>
      </div>
    </AppShell>
  );
}
