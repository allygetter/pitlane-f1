// src/app/layout.tsx
import type { Metadata } from "next";
import "./globals.css";
import { Toaster } from "react-hot-toast";
import Navbar from "@/components/layout/Navbar";
import { AuthProvider } from "@/components/layout/AuthProvider";

export const metadata: Metadata = {
  title: { default: "PitLane", template: "%s | PitLane" },
  description: "The social platform for Formula 1 fans. Log, rate, and review every race.",
  keywords: ["Formula 1", "F1", "Racing", "Race reviews", "Social"],
  openGraph: {
    title: "PitLane",
    description: "The social platform for F1 fans",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,400;0,600;0,700;0,800;1,400&family=DM+Sans:ital,opsz,wght@0,9..40,300;0,9..40,400;0,9..40,500;0,9..40,600;1,9..40,400&family=JetBrains+Mono:wght@400;500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="bg-carbon-950 text-carbon-100 font-body antialiased min-h-screen">
        <AuthProvider>
          <Navbar />
          <main className="pt-16">{children}</main>
          <Toaster
            position="bottom-right"
            toastOptions={{
              style: {
                background: "#1a1a1a",
                color: "#e6e6e6",
                border: "1px solid #333",
                borderRadius: "4px",
                fontFamily: "DM Sans, sans-serif",
              },
            }}
          />
        </AuthProvider>
      </body>
    </html>
  );
}
