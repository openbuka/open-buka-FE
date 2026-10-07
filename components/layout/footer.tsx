import Link from "next/link";
import { ArrowUpRight, Heart } from "lucide-react";
import { Logo } from "./header";
const groups = [
  {
    title: "Discover",
    links: [
      ["Explore food", "/discover"],
      ["Restaurants", "/restaurants"],
      ["Bukas", "/discover?type=buka"],
      ["Chefs", "/chefs"],
      ["Hidden gems", "/hidden-gems"],
      ["OpenBuka Picks", "/picks"],
    ],
  },
  {
    title: "For businesses",
    links: [
      ["Join OpenBuka", "/business/join"],
      ["How it works", "/business#how-it-works"],
      ["Vendor benefits", "/business#benefits"],
      ["Business login", "/sign-in?role=business"],
      ["Business help", "/help#businesses"],
    ],
  },
  {
    title: "OpenBuka",
    links: [
      ["Our story", "/about"],
      ["Stories", "/stories"],
      ["Careers", "/careers"],
      ["Get in touch", "/contact"],
      ["Photo credits", "/credits"],
    ],
  },
  {
    title: "Good to know",
    links: [
      ["Help centre", "/help"],
      ["Contact support", "/contact"],
      ["Terms", "/terms"],
      ["Privacy", "/privacy"],
      ["Cookie policy", "/cookies"],
    ],
  },
];
export function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-top">
          <div className="footer-brand">
            <Logo />
            <p>Find food and people worth knowing.</p>
            <span className="footer-made">
              Made in Nigeria.
              <Heart size={13} />
            </span>
          </div>
          {groups.map((group) => (
            <div className="footer-group" key={group.title}>
              <h3>{group.title}</h3>
              {group.links.map(([label, href]) => (
                <Link key={href} href={href}>
                  {label}
                </Link>
              ))}
            </div>
          ))}
        </div>
        <div className="footer-bottom">
          <p>© 2026 OpenBuka.</p>
          <p className="demo-note">
            Preview experience · businesses, prices and stories are
            illustrative.
          </p>
          <Link href="/contact#social" className="text-link">
            Let’s stay connected
            <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>
    </footer>
  );
}
export function FinalCTA() {
  return (
    <section className="final-cta">
      <div className="container">
        <h2>Find your next favourite.</h2>
        <p>Explore the kitchens in your neighbourhood.</p>
        <div className="button-row centered">
          <Link className="button" href="/discover">
            Explore OpenBuka
            <ArrowUpRight size={18} />
          </Link>
          <Link className="text-link" href="/business/join">
            Join as a food business
            <ArrowUpRight size={17} />
          </Link>
        </div>
      </div>
    </section>
  );
}
