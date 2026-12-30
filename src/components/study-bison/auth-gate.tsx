"use client";

import type { ReactNode } from "react";

// Login has been removed: the app is open to everyone, so this simply renders its children.
export function AuthGate({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
