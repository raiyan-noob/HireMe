import React, { Suspense } from "react";
import { requireRole } from "@/lib/core/server";

async function SeekerRoleGuard({ children }) {
  await requireRole("seeker");
  return children;
}

export default function SeekerLayout({ children }) {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
        </div>
      }
    >
      <SeekerRoleGuard>{children}</SeekerRoleGuard>
    </Suspense>
  );
}
