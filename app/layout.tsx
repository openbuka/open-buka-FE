import type { Metadata } from "next";
import { Suspense } from "react";
import localFont from "next/font/local";
import { Providers } from "@/components/providers";
import { SiteShell } from "@/components/layout/site-shell";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { CartDrawer } from "@/components/cart/cart-drawer";
import { getFoodieSession } from "@/lib/foodie-session";
import "./globals.css";
import "./design-refresh.css";
import "./components.css";
import "./interactions.css";
import "./motion.css";
import "@/components/ui/form-controls.css";
const space = localFont({
  src: [
    {
      path: "../public/fonts/space-grotesk-latin-variable.woff2",
      weight: "400 700",
    },
  ],
  variable: "--font-space",
  display: "swap",
});
export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  ),
  title: {
    default: "OpenBuka — Always something good to discover",
    template: "%s | OpenBuka",
  },
  description:
    "Discover food, chefs and food businesses worth knowing. Good food, good people, new favourites.",
  applicationName: "OpenBuka",
  robots: {
    index: process.env.NEXT_PUBLIC_INDEXABLE === "true",
    follow: process.env.NEXT_PUBLIC_INDEXABLE === "true",
  },
};
async function FoodieAccountLabel() {
  const session = await getFoodieSession();
  return session ? "My account" : "Sign in";
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-NG" className={space.variable} data-scroll-behavior="smooth">
      {/* Grammarly can inject body attributes before React hydrates. */}
      <body suppressHydrationWarning>
        <Providers>
          <Suspense fallback={children}>
            <SiteShell
              header={
                <Header
                  accountLabel={
                    <Suspense fallback="Sign in">
                      <FoodieAccountLabel />
                    </Suspense>
                  }
                />
              }
              footer={
                <>
                  <Footer />
                  <CartDrawer />
                </>
              }
            >
              {children}
            </SiteShell>
          </Suspense>
        </Providers>
      </body>
    </html>
  );
}
