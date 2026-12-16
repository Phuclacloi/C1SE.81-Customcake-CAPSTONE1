import type { Metadata } from "next";
import "./globals.css";
import StudioJobFloatingBanner from "@/components/Client/Studio/StudioJobFloatingBanner";

export const metadata: Metadata = {
  title: "CustomCakeAI — 2D Cake Personalization & Haute Pâtisserie Atelier",
  description: "Bespoke generative AI birthday cake personalization platform with real-time 2D Canvas Studio and precision bakery operations.",
  icons: {
    icon: [
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/favicon.ico" },
    ],
    shortcut: "/favicon.ico",
    apple: "/icon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,600;0,700;1,600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=block"
        />
      </head>
      <body className="min-h-screen bg-[#FFF8F4] text-[#1D1B19] antialiased">
        {children}
        <StudioJobFloatingBanner />
      </body>
    </html>
  );
}
