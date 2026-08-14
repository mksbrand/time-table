import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AdminPortal } from "@/components/admin-portal";
import { ADMIN_COOKIE, isValidAdminSession } from "@/lib/admin-session";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const cookieStore = await cookies();
  if (!(await isValidAdminSession(cookieStore.get(ADMIN_COOKIE)?.value))) redirect("/admin/login");
  return <AdminPortal />;
}
