import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import placeSetting from "@/public/images/status-place-setting.webp";
import closedMenu from "@/public/images/status-menu.webp";
import "./status-page.css";

const pages = {
  404: {
    label: "Page not found",
    title: ["This one’s", "off the menu."],
    description:
      "This link may be out of date. Explore the kitchens near you, or return to the homepage.",
    primary: { label: "Explore food", href: "/discover" },
    secondary: { label: "Back to home", href: "/" },
    photo: placeSetting,
  },
  401: {
    label: "Unauthorised",
    title: ["This page", "is private."],
    description: "Sign in with an account that has access to this page.",
    primary: { label: "Sign in", href: "/sign-in" },
    secondary: { label: "Get help", href: "/help" },
    photo: closedMenu,
  },
} as const;

export function StatusPage({
  status,
  workspace = false,
}: { status: 404; workspace?: boolean } | { status: 401; workspace?: false }) {
  const { label, title, secondary, photo } = pages[status];
  const { description, primary } = workspace
    ? {
        description:
          "We couldn’t find that workspace view. Return to your workspace to find your orders, forms and reports.",
        primary: { href: "/workspace", label: "Back to workspace" },
      }
    : pages[status];
  return (
    <section
      className="ob-status-page"
      data-status={status}
      aria-labelledby="status-title"
    >
      <div className="ob-status-spread">
        <div className="ob-status-copy">
          <p className="ob-status-code">
            <span>{status}</span>
            {label}
          </p>
          <h1 id="status-title">
            {title[0]} <span>{title[1]}</span>
          </h1>
          <p className="ob-status-description">{description}</p>
          <div className="ob-status-actions">
            <Button asChild>
              <Link href={primary.href}>
                {primary.label}
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="link">
              <Link href={secondary.href}>{secondary.label}</Link>
            </Button>
          </div>
        </div>
        <div className="ob-status-photo">
          <Image
            src={photo}
            alt=""
            fill
            loading="eager"
            sizes="(max-width: 719px) 92vw, (max-width: 1280px) 46vw, 560px"
          />
        </div>
      </div>
    </section>
  );
}
