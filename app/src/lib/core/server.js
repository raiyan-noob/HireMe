import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { headers } from "next/headers";

export const getSession = async () => {
  const session = await auth.api.getSession({
    headers: await headers(),
  });
  return session;
};

export const authFetch = async(api) => {
    const res = await fetch(api);
    return res;
} 

export const requireRole = async (role) => {
  const session = await getSession();
  const userRole = (session?.user?.role || "seeker").toLowerCase();
  const allowedRoles = Array.isArray(role)
    ? role.map((r) => String(r).toLowerCase())
    : [String(role).toLowerCase()];

  if (!session?.user || !allowedRoles.includes(userRole)) {
    redirect("/unauthorized");
  }
  return session;
};
