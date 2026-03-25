import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "F1 Telemetry Dashboard",
  description: "Real-time Formula 1 telemetry powered by OpenF1",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-[#e8eef4] text-[#2d3748] antialiased">
        {children}
      </body>
    </html>
  );
}
