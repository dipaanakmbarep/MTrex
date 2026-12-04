import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import { MotionConfig } from "framer-motion";
import "./globals.css";
import { ToastProvider } from "@/components/ui/toast";
import { MeTrexProvider } from "@/components/providers/MeTrexProvider";
import { AppShell } from "@/components/layout/AppShell";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ServiceWorkerRegistrar } from "@/components/pwa/ServiceWorkerRegistrar";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "MeTrex — Personal Money Tracker",
    template: "%s | MeTrex",
  },
  description: "Know Your Money. Control Your Moves.",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "MeTrex",
  },
  icons: {
    icon: [{ url: "/metrex.png", type: "image/png" }],
    shortcut: [{ url: "/metrex.png", type: "image/png" }],
    apple: [{ url: "/metrex.png", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  themeColor: "#8B5CF6",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className="dark">
      <body className={`${inter.variable} antialiased`}>
        <MotionConfig reducedMotion="user">
          <ToastProvider>
            <MeTrexProvider>
              <ErrorBoundary>
                <AppShell>{children}</AppShell>
              </ErrorBoundary>
              <ServiceWorkerRegistrar />
            </MeTrexProvider>
          </ToastProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
