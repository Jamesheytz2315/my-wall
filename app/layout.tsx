import type { Metadata } from "next"
import { profile } from "@/lib/profile"
import "./globals.css"

export const metadata: Metadata = {
  title: `${profile.name} | Wall`,
  description: "A 2008-style wall. Write something and share it.",
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
