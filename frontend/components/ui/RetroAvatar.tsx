"use client";

import Image from "next/image";
import { getAvatarUrl } from "@/lib/utils";

export function RetroAvatar({
  username,
  profileImage,
  size = 40,
  className = "",
}: {
  username: string;
  profileImage?: string | null;
  size?: number;
  className?: string;
}) {
  return (
    <Image
      src={getAvatarUrl(username, profileImage)}
      alt={username}
      width={size}
      height={size}
      unoptimized
      className={className}
    />
  );
}
