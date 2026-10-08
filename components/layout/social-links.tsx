import { Button } from "@/components/ui/button";
import { socialLinks } from "@/lib/social-links";

// Lucide no longer ships brand logos; keep these small monochrome marks local.
function SocialIcon({ id }: { id: (typeof socialLinks)[number]["id"] }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      {id === "instagram" && (
        <>
          <rect
            x="3"
            y="3"
            width="18"
            height="18"
            rx="5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <circle
            cx="12"
            cy="12"
            r="4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
          />
          <circle cx="17.5" cy="6.5" r="1.1" />
        </>
      )}
      {id === "tiktok" && (
        <path d="M16.6 2c.3 2.6 1.8 4.2 4.4 4.4v3.3a10.2 10.2 0 0 1-4.4-1.3v7.1a6.5 6.5 0 1 1-6.5-6.5h.9v3.4a3.1 3.1 0 1 0 2.2 3V2h3.4Z" />
      )}
      {id === "facebook" && (
        <path d="M14 22v-9h3l.5-3.5H14V7.3c0-1 .3-1.8 1.8-1.8h1.9V2.3c-.3-.1-1.5-.3-2.8-.3-2.8 0-4.7 1.7-4.7 4.9v2.6H7V13h3.2v9H14Z" />
      )}
      {id === "x" && (
        <path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3L12 14.6 5.5 22H2.3l8.2-9.4L.8 2h6.4l5.6 8.4L18.9 2Zm-1.1 18h1.7L6.3 3.9H4.5L17.8 20Z" />
      )}
    </svg>
  );
}

export function SocialLinks() {
  return (
    <ul className="social-links" aria-label="OpenBuka social media">
      {socialLinks.map(({ id, label, href }) => (
        <li key={id}>
          {href ? (
            <Button asChild variant="plain" size="icon" className="social-link">
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${label} (opens in a new tab)`}
                title={label}
              >
                <SocialIcon id={id} />
              </a>
            </Button>
          ) : (
            <Button
              variant="plain"
              size="icon"
              className="social-link"
              disabled
              aria-label={`${label} — link coming soon`}
              title={`${label} — link coming soon`}
            >
              <SocialIcon id={id} />
            </Button>
          )}
        </li>
      ))}
    </ul>
  );
}
