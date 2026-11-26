"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
import { AppShell } from "@/components/AppShell";
import { RetroLoadingGrid } from "@/components/ui/RetroPrimitives";

export default function ProfileIndexRedirect() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      if (user) router.replace(`/profile/${user.username}`);
      else router.replace("/login");
    }
  }, [user, loading, router]);

  return (
    <AppShell>
      <RetroLoadingGrid count={2} />
    </AppShell>
  );
}
