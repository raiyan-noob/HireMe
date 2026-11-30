import React, { Suspense } from "react";
import { requireRole } from "@/lib/core/server";

async function AdminRoleGuard({ children }) {
  await requireRole("admin");
  return children;
}

export default function AdminLayout({ children }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-violet-600 border-t-transparent animate-spin" />
        </div>
      }
    >
      <AdminRoleGuard>{children}</AdminRoleGuard>
    </Suspense>
  );
}
