import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  title: "Prisoner's Dilemma — Abstract Chain",
  description: "A multiplayer game of trust and betrayal on Abstract testnet.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full bg-gray-950 text-gray-100 antialiased font-mono">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
