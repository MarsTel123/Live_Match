import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Bricolage_Grotesque } from "next/font/google";
import { Providers } from "./providers";
import GoogleMapsLoader from "./components/GoogleMapsLoader";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "LiveMatch - Find Your Perfect Home & Roommate",
  description: "Swipe to find your next home or team up with the perfect roommate before renting.",
  keywords: ["housing", "roommate", "apartment", "rental", "swipe", "matching"],
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${jakarta.variable} ${bricolage.variable} antialiased`}
        style={{ fontFamily: "var(--font-jakarta), system-ui, sans-serif" }}
      >
        <Providers>
          <GoogleMapsLoader />
          <div className="min-h-screen min-h-[100dvh] bg-gradient-dark pattern-grid">
            {children}
          </div>
        </Providers>
      </body>
    </html>
  );
}
