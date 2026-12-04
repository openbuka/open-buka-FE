import { Button } from "@/components/ui/button";
import { socialLinks } from "@/lib/social-links";

import { SocialIcon } from "@/components/ui/social-icon";

export function SocialLinks() {
  return (
    <ul className="social-links" role="list" aria-label="OpenBuka social media">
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
