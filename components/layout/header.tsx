"use client";
import { Button } from "@/components/ui/button";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import Link from "next/link";
import Image from "next/image";
import { Suspense, useState, type ReactNode } from "react";
import { ActiveLink } from "./active-link";
import { ArrowUpRight, Search, Menu, MapPin, ShoppingBag } from "lucide-react";
import { useApp } from "@/components/providers";
import { Dialog } from "@/components/ui/dialog";
import { stateOptions } from "@/lib/nigerian-states";
import { WishlistHeart } from "@/components/ui/wishlist-heart";
const links = [
  ["Discover", "/discover"],
  ["Food", "/food"],
  ["Chefs", "/chefs"],
  ["Stories", "/stories"],
];
export function Logo() {
  return (
    <Link href="/" className="logo" aria-label="OpenBuka home">
      <Image
        src="/logo.svg"
        alt="OpenBuka"
        width={172}
        height={44}
        className="brand-logo"
        loading="eager"
        unoptimized
      />
    </Link>
  );
}
export function Header({ accountLabel }: { accountLabel: ReactNode }) {
  const { city, setCity, cart, setCartOpen, saved } = useApp();
  const [menu, setMenu] = useState(false);
  const count = cart.reduce((sum, i) => sum + i.quantity, 0);
  const hasSavedItems = saved.length > 0;
  const locationOptions = stateOptions.map(({ value, label }) => (
    <NativeSelectOption key={value} value={value}>
      {label}
    </NativeSelectOption>
  ));
  return (
    <>
      <header className="header">
        <div className="container header-inner">
          <Logo />
          <nav className="desktop-nav" aria-label="Main navigation">
            {links.map(([name, href]) => (
              <Suspense key={href} fallback={<Link href={href}>{name}</Link>}>
                <ActiveLink href={href}>{name}</ActiveLink>
              </Suspense>
            ))}
          </nav>
          <div className="header-actions">
            <NativeSelect
              wrapperClassName="location-control"
              leadingIcon={<MapPin />}
              aria-label="Your state"
              value={city}
              onChange={(e) => setCity(e.target.value)}
            >
              {locationOptions}
            </NativeSelect>
            <Link
              href="/discover#search"
              className="icon-button header-search"
              aria-label="Search food"
            >
              <Search size={19} />
            </Link>
            <Link
              href="/saved"
              className="icon-button header-saved"
              aria-label={`Wishlist, ${saved.length} saved ${saved.length === 1 ? "item" : "items"}`}
            >
              <WishlistHeart size={19} saved={hasSavedItems} />
            </Link>
            <Button
              variant="plain"
              className="icon-button cart-button"
              aria-label={`Open bag, ${count} items`}
              onClick={() => setCartOpen(true)}
            >
              <ShoppingBag size={19} />
              {count > 0 && (
                <span className="count" aria-hidden="true">
                  {count > 99 ? "99+" : count}
                </span>
              )}
            </Button>
            <Link href="/sign-in" className="sign-in-link">
              {accountLabel}
            </Link>
            <Link href="/business" className="button button-small business-nav">
              For businesses
              <ArrowUpRight size={15} />
            </Link>
            <Button
              variant="plain"
              className="icon-button mobile-menu-button"
              aria-label="Open menu"
              onClick={() => setMenu(true)}
            >
              <Menu size={22} />
            </Button>
          </div>
        </div>
      </header>
      <Dialog
        open={menu}
        onClose={() => setMenu(false)}
        title="Good food starts here"
        drawer
      >
        <label className="field mobile-city">
          Your state
          <NativeSelect
            value={city}
            onChange={(event) => setCity(event.target.value)}
          >
            {locationOptions}
          </NativeSelect>
        </label>
        <nav className="mobile-nav" aria-label="Mobile navigation">
          {[
            ...links,
            ["Wishlist", "/saved"],
            ["Surprise me", "/surprise-me"],
            ["Get the app", "/#get-the-app"],
            ["For businesses", "/business"],
            ["About OpenBuka", "/about"],
            ["Help centre", "/help"],
          ].map(([label, href]) => (
            <Link key={href} href={href} onClick={() => setMenu(false)}>
              {label}
              {href === "/saved" ? (
                <WishlistHeart size={20} saved={hasSavedItems} />
              ) : (
                <ArrowUpRight size={20} />
              )}
            </Link>
          ))}
          <Link href="/sign-in" onClick={() => setMenu(false)}>
            {accountLabel}
            <ArrowUpRight size={20} aria-hidden="true" />
          </Link>
        </nav>
      </Dialog>
    </>
  );
}
