import {
  ArrowUpRight,
  ChevronDown,
  Compass,
  Download,
  Heart,
  MapPin,
  Search,
  Smartphone,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Photo } from "@/components/ui/common";
import { mobileAppLinks } from "@/lib/mobile-app";
import Image from "next/image";

const stores = [
  { platform: "Android", name: "Google Play", href: mobileAppLinks.android },
  { platform: "iOS", name: "App Store", href: mobileAppLinks.ios },
];

export function AppDownloads() {
  const missing = stores
    .filter((store) => !store.href)
    .map((store) => store.platform);
  return (
    <section
      className="container app-download-section"
      id="get-the-app"
      aria-labelledby="app-download-title"
    >
      <div className="app-download-panel" data-reveal>
        <div className="app-download-copy">
          <span className="app-download-label">
            <Smartphone size={19} aria-hidden="true" />
            OpenBuka on mobile
          </span>
          <h2 id="app-download-title">
            Your next favourite.
            <br />
            In your pocket.
          </h2>
          <p>Discover nearby kitchens and keep your favourites in one place.</p>
          <div className="app-download-actions">
            <div className="app-store-buttons">
              {stores.map((store) => {
                const label = `Download OpenBuka for ${store.platform} on ${store.name}`;
                const content = (
                  <>
                    <Download size={24} aria-hidden="true" />
                    <span>
                      <small>
                        {store.href
                          ? `Download for ${store.platform}`
                          : `For ${store.platform}`}
                      </small>
                      <strong>{store.name}</strong>
                    </span>
                  </>
                );
                return store.href ? (
                  <Button
                    key={store.platform}
                    asChild
                    variant="plain"
                    className="app-store-button"
                  >
                    <a
                      href={store.href}
                      aria-label={label}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {content}
                    </a>
                  </Button>
                ) : (
                  <Button
                    key={store.platform}
                    variant="plain"
                    className="app-store-button"
                    disabled
                    aria-label={label}
                    aria-describedby="app-download-status"
                  >
                    {content}
                  </Button>
                );
              })}
            </div>
            {missing.length > 0 && (
              <p id="app-download-status" className="app-download-status">
                Coming soon for {missing.join(" and ")}.
              </p>
            )}
          </div>
        </div>
        <div className="app-download-preview">
          <div className="app-phone" aria-hidden="true">
            <div className="app-phone-top">
              <span>9:41</span>
              <span className="app-phone-speaker" />
              <span>100%</span>
            </div>
            <div className="app-phone-content">
              <div className="app-phone-brand">
                <Image
                  src="/logo.svg"
                  alt=""
                  width={129}
                  height={33}
                  unoptimized
                />
                <Heart size={18} />
              </div>
              <p className="app-phone-heading">
                What sounds
                <br />
                good today?
              </p>
              <div className="app-phone-search">
                <Search size={16} />
                <span>Find your next favourite</span>
              </div>
              <div className="app-phone-location">
                <MapPin size={14} />
                <span>Abuja</span>
                <ChevronDown size={14} />
              </div>
              <div className="app-phone-kitchen">
                <Photo name="ravins-rice" alt="" sizes="260px" />
                <div className="app-phone-kitchen-copy">
                  <strong>Ravins Place</strong>
                  <ArrowUpRight size={17} />
                  <span>Wuye, Abuja</span>
                </div>
              </div>
              <div className="app-phone-nav">
                <span>
                  <Compass size={18} />
                  Discover
                </span>
                <span>
                  <Heart size={18} />
                  Saved
                </span>
                <span>
                  <UserRound size={18} />
                  You
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
