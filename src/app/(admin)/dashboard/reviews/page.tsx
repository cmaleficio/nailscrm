import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { hasPermission } from "@/lib/authz";
import { ReviewsContent } from "./ReviewsContent";

export default async function ReviewsPage() {
  const session = await auth();
  if (!(await hasPermission(session, "reviews"))) {
    redirect("/dashboard");
  }
  return <ReviewsContent />;
}
