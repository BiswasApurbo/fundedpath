import type { Metadata } from "next";
import { Bricolage_Grotesque, Geist, Noto_Sans_Bengali } from "next/font/google";
import { Shell } from "@/components/shell";
import "./globals.css";

const body = Geist({ variable: "--font-body", subsets: ["latin"] });
const heading = Bricolage_Grotesque({ variable: "--font-heading", subsets: ["latin"] });
const bangla = Noto_Sans_Bengali({ variable: "--font-bangla", subsets: ["bengali"], preload: false });

const url = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "http://localhost:3000");
const description = "Enter your profile once. See every scholarship you are actually eligible for, with the proof, the deadline, and the exact reason if you are not.";
export const metadata: Metadata = {
  metadataBase: new URL(url),
  title: { default: "FundedPath: scholarships you are actually eligible for", template: "%s | FundedPath" },
  description,
  openGraph: { title: "FundedPath", description, type: "website", siteName: "FundedPath" },
  twitter: { card: "summary_large_image", title: "FundedPath", description },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${body.variable} ${heading.variable} ${bangla.variable} antialiased`}>
      <body><Shell>{children}</Shell></body>
    </html>
  );
}
