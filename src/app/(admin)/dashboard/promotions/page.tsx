import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { hasPermission } from "@/lib/authz";
import { PromotionsContent } from "./PromotionsContent";

export default async function PromotionsPage() {
  const session = await auth();
  if (!(await hasPermission(session, "promotions"))) {
    redirect("/dashboard");
  }
  return <PromotionsContent />;
}