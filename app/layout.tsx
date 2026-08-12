import type { Metadata } from "next";
import { headers } from "next/headers";
import "katex/dist/katex.min.css";
import "./globals.css";
import { AppShell } from "@/components/shell/AppShell";
import { resolveMetadataProtocol } from "@/lib/metadata";

export async function generateMetadata(): Promise<Metadata> {
  const requestHeaders = await headers();
  const host =
    requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host");
  const protocol = resolveMetadataProtocol(
    host,
    requestHeaders.get("x-forwarded-proto"),
  );
  const safeHost = host && /^[a-z0-9.:[\]-]+$/iu.test(host) ? host : null;
  const image = safeHost ? `${protocol}://${safeHost}/og.png` : undefined;
  const description =
    "Interactive explanations and visual experiments for the first weeks of UNC MATH 347.";
  return {
    title: {
      default: "Linear Algebra Visual Lab",
      template: "%s · Linear Algebra Visual Lab",
    },
    description,
    applicationName: "Linear Algebra Visual Lab",
    keywords: [
      "linear algebra",
      "vectors",
      "matrices",
      "Gaussian elimination",
      "rank",
      "basis",
      "UNC MATH 347",
    ],
    icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
    openGraph: {
      title: "Linear Algebra Visual Lab",
      description,
      type: "website",
      images: image
        ? [
            {
              url: image,
              width: 1731,
              height: 909,
              alt: "Linear Algebra Visual Lab social preview",
            },
          ]
        : [],
    },
    twitter: {
      card: "summary_large_image",
      title: "Linear Algebra Visual Lab",
      description,
      images: image ? [image] : [],
    },
  };
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
