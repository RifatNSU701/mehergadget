import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Hind_Siliguri, Plus_Jakarta_Sans } from "next/font/google";
import { CustomerAuthProvider } from "@/context/CustomerAuthContext";
import { LanguageProvider } from "@/context/LanguageContext";
import { fetchCategories, fetchStoreSettings } from "@/lib/dataService";
import { CartDrawer } from "@/components/cart/CartDrawer";
import { Footer } from "@/components/layout/Footer";
import { MobileBottomNav } from "@/components/layout/MobileBottomNav";
import { Navbar } from "@/components/layout/Navbar";
import { StorefrontOnly } from "@/components/layout/StorefrontShell";
import "./globals.css";

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-jakarta",
  display: "swap",
});

const hindSiliguri = Hind_Siliguri({
  subsets: ["bengali", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
).replace(/\/+$/, "");

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default:
      "MeherGadget | Authentic Smartphones, Gadgets & Accessories in Bangladesh",
    template: "%s | MeherGadget",
  },
  description:
    "MeherGadget — Bangladesh's minimalist destination for authentic smartphones, tablets, smartwatches, audio gear, and verified pre-owned devices.",
  openGraph: {
    type: "website",
    siteName: "MeherGadget",
    locale: "en_US",
    url: SITE_URL,
    title:
      "MeherGadget | Authentic Smartphones, Gadgets & Accessories in Bangladesh",
    description:
      "100% authentic smartphones, tablets, smartwatches, original audio gear, and verified pre-owned devices with nationwide Cash on Delivery in Bangladesh.",
    images: [
      {
        url: "/logo.png",
        width: 2048,
        height: 2048,
        alt: "MeherGadget Logo",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title:
      "MeherGadget | Authentic Smartphones, Gadgets & Accessories in Bangladesh",
    description:
      "100% authentic smartphones, tablets, smartwatches, and accessories in Bangladesh.",
    images: ["/logo.png"],
  },
};

async function LiveNavbar() {
  await connection();
  const [settings, categories] = await Promise.all([
    fetchStoreSettings(),
    fetchCategories(),
  ]);
  return <Navbar storeSettings={settings} categories={categories} />;
}

async function LiveFooter() {
  await connection();
  const settings = await fetchStoreSettings();
  return <Footer storeSettings={settings} />;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${plusJakartaSans.variable} ${hindSiliguri.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-page text-primary">
        <LanguageProvider>
          <CustomerAuthProvider>
            <Suspense fallback={null}>
            <StorefrontOnly>
              <LiveNavbar />
            </StorefrontOnly>
          </Suspense>

          <div className="flex flex-1 flex-col">
            <main className="flex-1">{children}</main>
            <Suspense fallback={null}>
              <StorefrontOnly>
                <LiveFooter />
                <div className="h-16 lg:hidden" aria-hidden="true" />
              </StorefrontOnly>
            </Suspense>
          </div>

          <Suspense fallback={null}>
            <MobileBottomNav />
          </Suspense>
          <Suspense fallback={null}>
            <StorefrontOnly>
              <CartDrawer />
            </StorefrontOnly>
          </Suspense>
          </CustomerAuthProvider>
        </LanguageProvider>
      </body>
    </html>
  );
}
