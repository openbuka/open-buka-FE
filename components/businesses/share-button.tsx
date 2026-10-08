"use client";

import { useRef, useState } from "react";
import { Check, Copy, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { SocialIcon } from "@/components/ui/social-icon";
import { Photo } from "@/components/ui/common";
import { businessShareUrl, socialShareLinks } from "@/lib/share";
import type { Business } from "@/types";

export function ShareButton({
  business,
  showLabel = false,
}: {
  business: Business;
  showLabel?: boolean;
}) {
  const [url, setUrl] = useState("");
  const [status, setStatus] = useState<"idle" | "copied" | "manual">("idle");
  const input = useRef<HTMLInputElement>(null);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(url);
      setStatus("copied");
    } catch {
      setStatus("manual");
      input.current?.focus();
      input.current?.select();
    }
  }

  return (
    <>
      <Button
        variant="plain"
        className={showLabel ? "button button-secondary" : "share-button"}
        aria-label={`Share ${business.name}`}
        aria-haspopup="dialog"
        onClick={() => {
          setStatus("idle");
          setUrl(businessShareUrl(business.slug, window.location.origin));
        }}
      >
        <Share2 size={showLabel ? 16 : 15} aria-hidden="true" />
        {showLabel && "Share"}
      </Button>
      <Dialog
        open={Boolean(url)}
        onClose={() => setUrl("")}
        title="Share this kitchen"
      >
        <div className="share-kitchen-preview">
          <Photo name={business.image} alt="" sizes="72px" />
          <div>
            <h3>{business.name}</h3>
            <p>
              {business.location}, {business.city}
            </p>
          </div>
        </div>
        <p className="share-intro">Know someone who would love this place?</p>
        <div className="share-platforms">
          {socialShareLinks(business.name, url).map(({ id, label, href }) => (
            <Button key={id} asChild variant="plain" className="share-platform">
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Share on ${label} (opens in a new tab)`}
              >
                <span
                  className={`share-platform-icon share-platform-icon--${id}`}
                >
                  <SocialIcon id={id} />
                </span>
                {label}
              </a>
            </Button>
          ))}
        </div>
        <div className="share-copy">
          <label htmlFor={`share-url-${business.id}`}>Or copy the link</label>
          <div className="share-copy-row">
            <Input
              id={`share-url-${business.id}`}
              ref={input}
              value={url}
              readOnly
              onFocus={(event) => event.currentTarget.select()}
            />
            <Button onClick={copyLink}>
              {status === "copied" ? <Check size={17} /> : <Copy size={17} />}
              {status === "copied" ? "Copied" : "Copy link"}
            </Button>
          </div>
          <p className="share-status" role="status">
            {status === "copied"
              ? "Link copied. Ready to share."
              : status === "manual"
                ? "Copy the selected link and paste it into your message."
                : ""}
          </p>
        </div>
      </Dialog>
    </>
  );
}
