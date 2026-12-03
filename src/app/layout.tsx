import type { Metadata } from "next";
import { SITE_NAME } from "@/lib/i18n";

export const metadata: Metadata = {
  title: `${SITE_NAME} – Fast, Private Online PDF Tools`,
  description:
    "Hybrid browser-local and Gotenberg-powered PDF tools. Merge, split, watermark, and convert files securely.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Pass-through root layout so app/[locale]/layout.tsx sets <html lang={locale}> dynamically
  return children;
}
