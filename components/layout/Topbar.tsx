"use client";

import Link from "next/link";

export function Topbar() {
  return (
    <header className="fixed top-0 left-0 right-0 h-[--topbar-height] bg-[--background] z-50">
      <div className="h-full flex items-center justify-between px-6">
        {/* Logo */}
        <Link href="/chat" className="flex items-center gap-2">
          <span className="text-[--accent] font-semibold text-lg">
            Comer Sano
          </span>
        </Link>

        {/* Spacer - center area reserved for future tabs */}
        <div className="flex-1" />

        {/* Right section - reserved for future actions */}
        <div className="w-8" />
      </div>
    </header>
  );
}
