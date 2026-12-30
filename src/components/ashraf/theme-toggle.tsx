"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "@/lib/theme";

/** Light / dark switch. Remembers the choice on this device. */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const mode = useTheme((s) => s.mode);
  const toggle = useTheme((s) => s.toggle);
  const toDark = mode === "light";
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={toDark ? "Switch to dark theme" : "Switch to light theme"}
      title={toDark ? "Dark theme" : "Light theme"}
      className={`flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full transition active:scale-95 ${className}`}
    >
      {toDark ? <Moon className="h-[19px] w-[19px]" /> : <Sun className="h-[19px] w-[19px]" />}
    </button>
  );
}
