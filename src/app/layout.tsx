import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";

export const metadata: Metadata = {
  title: "PixelsBee — Bangladesh Wildlife Photography",
  description:
    "A marketplace for Bangladeshi wildlife photographers to sell their work globally.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#0a0a0a] text-white">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
