"use client"

import { AccountProvider } from "@/lib/account"

/** Shared by every page, so the signed-in account carries over between the site and the profile. */
export default function Providers({ children }: { children: React.ReactNode }) {
  return <AccountProvider>{children}</AccountProvider>
}
