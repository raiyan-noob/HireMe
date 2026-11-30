import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/core/server";

async function EmployerEntry() {
  await requireRole("employer");
  redirect("/dashboard/employer");
}

export default function EmployerDashboard() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
        </div>
      }
    >
      <EmployerEntry />
    </Suspense>
  );
}