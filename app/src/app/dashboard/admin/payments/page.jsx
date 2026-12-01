"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useSession } from "@/lib/auth-client";
import { getAllPayments } from "@/lib/actions/payment";
import { getUsers } from "@/lib/actions/users";

export default function AdminPaymentsPage() {
  const { data: session, isPending: sessionLoading } = useSession();
  const user = session?.user;

  const [payments, setPayments] = useState([]);
  const [users, setUsers] = useState([]);
  const [isFetching, setIsFetching] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [planFilter, setPlanFilter] = useState("all");

  const loading = sessionLoading || (!!user?.email && isFetching);

  useEffect(() => {
    if (!user?.email) return;
    let active = true;

    Promise.allSettled([getAllPayments(), getUsers()]).then(([pRes, uRes]) => {
      if (!active) return;
      if (pRes.status === "fulfilled" && Array.isArray(pRes.value)) {
        setPayments(pRes.value);
      }
      if (uRes.status === "fulfilled" && Array.isArray(uRes.value)) {
        setUsers(uRes.value);
      }
      setIsFetching(false);
    });

    return () => {
      active = false;
    };
  }, [user?.email]);

  const metrics = useMemo(() => {
    const totalRevenue = payments.reduce((sum, p) => {
      const amount = Number(p.amountTotal ?? p.amount ?? 0);
      return sum + (amount > 500 ? amount / 100 : amount);
    }, 0);
    const proUsers = users.filter((u) => (u.plan || "").toLowerCase() === "pro").length;
    const premiumUsers = users.filter((u) => (u.plan || "").toLowerCase() === "premium").length;
    return {
      totalRevenue,
      count: payments.length,
      proUsers,
      premiumUsers,
    };
  }, [payments, users]);

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return payments.filter((p) => {
      const tier = (p.plan || "pro").toLowerCase();
      if (planFilter !== "all" && tier !== planFilter) return false;
      if (!q) return true;
      return (
        (p.userEmail || "").toLowerCase().includes(q) ||
        (p.sessionId || "").toLowerCase().includes(q) ||
        tier.includes(q)
      );
    });
  }, [payments, searchQuery, planFilter]);

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12 animate-fade-up">
      <div className="p-6 sm:p-7 rounded-3xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-sm">
        <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-600 dark:text-emerald-400">
          Revenue & Billing
        </span>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1">
          Stripe Payments & Subscriptions
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-1">
          Verified Checkout transactions and active candidate plan distribution across HireMe.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Revenue", value: `$${metrics.totalRevenue.toFixed(2)}`, color: "text-emerald-600 dark:text-emerald-400" },
          { label: "Verified Invoices", value: metrics.count, color: "text-blue-600 dark:text-blue-400" },
          { label: "Pro Subscribers", value: metrics.proUsers, color: "text-indigo-600 dark:text-indigo-400" },
          { label: "VIP Premium", value: metrics.premiumUsers, color: "text-amber-600 dark:text-amber-400" },
        ].map((card) => (
          <div
            key={card.label}
            className="p-5 rounded-2xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-sm"
          >
            <p className="text-xs font-bold uppercase tracking-wider text-slate-400">{card.label}</p>
            <p className={`text-2xl sm:text-3xl font-black mt-2 ${card.color}`}>
              {loading ? "..." : card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Search & Filter */}
      <div className="p-4 rounded-2xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-sm flex flex-col sm:flex-row gap-3">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search customer email or Stripe session ID..."
          className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm outline-none focus:border-emerald-500"
        />
        <select
          value={planFilter}
          onChange={(e) => setPlanFilter(e.target.value)}
          className="px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-bold outline-none cursor-pointer"
        >
          <option value="all">All Plans</option>
          <option value="pro">Pro Plan</option>
          <option value="premium">Premium VIP</option>
        </select>
      </div>

      {loading ? (
        <div className="p-12 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-emerald-500 border-t-transparent animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="p-10 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-center text-sm text-slate-500">
          No Stripe payment transactions recorded yet.
        </div>
      ) : (
        <div className="overflow-x-auto rounded-3xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-sm">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-slate-200/80 dark:border-zinc-800 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="py-4 px-5">Customer</th>
                <th className="py-4 px-5">Plan</th>
                <th className="py-4 px-5">Amount</th>
                <th className="py-4 px-5">Session ID</th>
                <th className="py-4 px-5">Verified At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-zinc-800">
              {filtered.map((p, idx) => {
                const rawAmount = Number(p.amountTotal ?? p.amount ?? 0);
                const dollars = rawAmount > 500 ? rawAmount / 100 : rawAmount;
                return (
                  <tr key={p._id || p.sessionId || idx} className="hover:bg-slate-50/70 dark:hover:bg-zinc-800/40">
                    <td className="py-4 px-5 font-bold text-slate-900 dark:text-white">
                      {p.userEmail || "Customer"}
                    </td>
                    <td className="py-4 px-5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase ${
                          (p.plan || "").toLowerCase() === "premium"
                            ? "bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300"
                            : "bg-blue-100 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300"
                        }`}
                      >
                        {p.plan || "pro"}
                      </span>
                    </td>
                    <td className="py-4 px-5 font-extrabold text-emerald-600 dark:text-emerald-400">
                      ${dollars.toFixed(2)} {(p.currency || "USD").toUpperCase()}
                    </td>
                    <td className="py-4 px-5 font-mono text-xs text-slate-500 dark:text-zinc-400 max-w-[200px] truncate">
                      {p.sessionId || "—"}
                    </td>
                    <td className="py-4 px-5 text-xs text-slate-500 dark:text-zinc-400">
                      {p.verifiedAt ? new Date(p.verifiedAt).toLocaleDateString() : "Verified"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
