import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Logo } from "./header";
import { SocialLinks } from "./social-links";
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
      ["Get the app", "/#get-the-app"],
    ],
  },
  {
    title: "For businesses",
    links: [
      ["Join OpenBuka", "/vendor/sign-up"],
      ["How it works", "/business#how-it-works"],
      ["Vendor benefits", "/business#benefits"],
      ["Business login", "/vendor/sign-in"],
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
      ["Admin sign in", "/admin/sign-in"],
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
            <div className="footer-social">
              <SocialLinks />
            </div>
          </div>
          {groups.map((group) => (
            <div className="footer-group" key={group.title}>
              <h2>{group.title}</h2>
              {group.links.map(([label, href]) => (
                <Link key={href} href={href}>
                  {label}
                </Link>
              ))}
            </div>
          ))}
        </div>
        <div className="footer-bottom">
          <p>© 2026 OpenBuka. All rights reserved.</p>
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
          <Link className="text-link" href="/vendor/sign-up">
            Join as a food business
            <ArrowUpRight size={17} />
          </Link>
        </div>
      </div>
    </section>
  );
}
