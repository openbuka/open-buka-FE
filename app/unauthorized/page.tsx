import type { Metadata } from "next";
import { unauthorized } from "next/navigation";

export const metadata: Metadata = {
  title: "Sign-in required",
  robots: { index: false, follow: false },
};

export default function UnauthorizedPage() {
  unauthorized();
}
