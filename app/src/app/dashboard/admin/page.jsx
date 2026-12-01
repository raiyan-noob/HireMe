import React, { Suspense } from "react";
import { connection } from "next/server";
import { db } from "@/lib/auth";
import { requireRole } from "@/lib/core/server";
import AdminOverviewClient from "./AdminOverviewClient";

async function AdminOverviewData() {
  await connection();
  await requireRole("admin");

  let initialStats = {
    totalUsers: 0,
    seekers: 0,
    employers: 0,
    totalJobs: 0,
    totalApps: 0,
    paidUsers: 0,
    totalRevenue: 0,
    transactions: 0,
  };

  try {
    const [allUsers, totalJobs, totalApps, allPayments] = await Promise.all([
      db
        .collection("user")
        .find({}, { projection: { role: 1, plan: 1, pro: 1, premium: 1 } })
        .toArray(),
      db.collection("jobs").countDocuments({}),
      db.collection("applications").countDocuments({}),
      db
        .collection("payments")
        .find({}, { projection: { amountTotal: 1, amount: 1 } })
        .toArray(),
    ]);

    const seekers = allUsers.filter(
      (u) => (u.role || "seeker").toLowerCase() === "seeker"
    ).length;
    const employers = allUsers.filter(
      (u) => (u.role || "").toLowerCase() === "employer"
    ).length;
    const paidUsers = allUsers.filter(
      (u) =>
        u.pro ||
        u.premium ||
        (u.plan || "").toLowerCase() === "pro" ||
        (u.plan || "").toLowerCase() === "premium"
    ).length;

    const totalRevenue = allPayments.reduce((sum, p) => {
      const amount = Number(p.amountTotal ?? p.amount ?? 0);
      return sum + (amount > 500 ? amount / 100 : amount);
    }, 0);

    initialStats = {
      totalUsers: allUsers.length,
      seekers,
      employers,
      totalJobs,
      totalApps,
      paidUsers,
      totalRevenue,
      transactions: allPayments.length,
    };
  } catch (err) {
    console.warn("Admin overview DB stats error:", err?.message);
  }

  return <AdminOverviewClient initialStats={initialStats} />;
}

export default function AdminDashboardOverviewPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-[60vh] flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-violet-600 border-t-transparent animate-spin" />
        </div>
      }
    >
      <AdminOverviewData />
    </Suspense>
  );
}
