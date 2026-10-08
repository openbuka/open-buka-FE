import type { Metadata } from "next";
import localFont from "next/font/local";
import { Providers } from "@/components/providers";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { CartDrawer } from "@/components/cart/cart-drawer";
import "./globals.css";
import "./design-refresh.css";
import "./components.css";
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
  icons: { icon: "/icon.svg" },
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en-NG" className={space.variable}>
      <body>
        <Providers>
          <a className="skip-link" href="#main-content">
            Skip to content
          </a>
          <Header />
          <main id="main-content">{children}</main>
          <Footer />
          <CartDrawer />
        </Providers>
      </body>
    </html>
  );
}
