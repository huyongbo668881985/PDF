import type { Metadata } from "next";
import { SITE_NAME, SITE_URL } from "@/lib/i18n";

function getSafeSiteUrl(): URL {
  try {
    return new URL(SITE_URL);
  } catch {
    return new URL("http://localhost:3000");
  }
}

export const metadata: Metadata = {
  metadataBase: getSafeSiteUrl(),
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
