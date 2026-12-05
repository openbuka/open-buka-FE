import type { AdminUser } from "@/lib/admin-users";
import { ShieldCheck, Store, UserRound } from "lucide-react";

export const userKindIcon = {
  admin: ShieldCheck,
  vendor: Store,
  foodie: UserRound,
};

export const userKindLabel = {
  admin: "Administrator",
  vendor: "Vendor",
  foodie: "Foodie",
} as const;

export function userDisplayName(user: AdminUser) {
  return (
    user.name ||
    user.scope ||
    user.email ||
    userKindLabel[user.kind] + " " + user.id.slice(0, 8)
  );
}
