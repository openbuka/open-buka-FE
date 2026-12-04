import { StatusPage } from "@/components/layout/status-page";

export default function Unauthorized() {
  return <StatusPage status={401} />;
}
