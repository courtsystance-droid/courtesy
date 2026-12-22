import type { Metadata, Viewport } from "next";
import { Barlow, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const headingFont = Barlow({
  variable: "--font-heading",
  subsets: ["latin"],
  weight: ["600", "700", "800"],
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#0a0a0c", // Sesuaikan dengan kode hex warna obsidian di globals.css
};

export const metadata: Metadata = {
  // Saat sudah deploy & punya domain asli, buka komentar di bawah ini:
  // metadataBase: new URL("https://domain-kamu.com"),
  title: "COURTESY STANCE — CPM 2 Collective",
  description:
    "Ruang apresiasi otomotif virtual Car Parking Multiplayer 2: koleksi unit, showroom akun, livery, dan sinematografi.",
  icons: {
    icon: "/courtsy-logo.jpeg",
    apple: "/courtsy-logo.jpeg",
  },
  openGraph: {
    title: "COURTESY STANCE — CPM 2 Collective",
    description:
      "Ruang apresiasi otomotif virtual Car Parking Multiplayer 2: koleksi unit, showroom akun, livery, dan sinematografi.",
    type: "website",
    locale: "id_ID",
    // Aktifkan baris di bawah bersamaan dengan metadataBase di atas:
    // images: [{ url: "/courtsy-logo.jpeg", alt: "COURTESY STANCE Logo" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "COURTESY STANCE — CPM 2 Collective",
    description:
      "Ruang apresiasi otomotif virtual Car Parking Multiplayer 2: koleksi unit, showroom akun, livery, dan sinematografi.",
    // Aktifkan bersamaan dengan metadataBase di atas:
    // images: ["/courtsy-logo.jpeg"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} ${headingFont.variable} h-full antialiased scroll-smooth scroll-pt-20`}
    >
      <body className="min-h-full flex flex-col bg-obsidian text-silver font-sans">
        {children}
      </body>
    </html>
  );
}