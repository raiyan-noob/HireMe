import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { headers } from "next/headers";

export const getSession = async () => {
  const reqHeaders = await headers();
  try {
    return await auth.api.getSession({ headers: reqHeaders });
  } catch (firstErr) {
    console.warn("Transient session lookup error, retrying once:", firstErr?.message || firstErr);
    await new Promise((r) => setTimeout(r, 250));
    try {
      return await auth.api.getSession({ headers: reqHeaders });
    } catch (retryErr) {
      console.error("Session lookup failed after retry:", retryErr?.message || retryErr);
      return null;
    }
  }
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
