"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "@/lib/auth-client";
import { getMyProfile, updateMyProfile } from "@/lib/actions/users";

const DEFAULT_ADMIN_PREFS = {
  strictRoleGuard: true,
  requireCompanyVerification: true,
  autoNotifyHighValuePayments: true,
  auditTrailLogging: true,
};

export default function AdminSettingsPage() {
  const { data: session, isPending: sessionLoading } = useSession();
  const user = session?.user;

  const [prefs, setPrefs] = useState(DEFAULT_ADMIN_PREFS);
  const [isFetching, setIsFetching] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);

  const loading = sessionLoading || (!!user?.email && isFetching);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    if (!user?.email) return;
    let active = true;

    getMyProfile()
      .then((p) => {
        if (!active) return;
        if (p?.preferences) {
          setPrefs((prev) => ({ ...prev, ...p.preferences }));
        }
        setIsFetching(false);
      })
      .catch(() => {
        if (active) setIsFetching(false);
      });

    return () => {
      active = false;
    };
  }, [user?.email]);

  const handleToggle = (key) => {
    setPrefs((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateMyProfile({ preferences: prefs });
      showToast("Admin platform preferences saved!");
    } catch (err) {
      showToast(err.message || "Failed to save preferences", "error");
    } finally {
      setSaving(false);
    }
  };

  const controls = [
    {
      key: "strictRoleGuard",
      title: "Strict Sign-Up Role Protection",
      desc: "Block self-assigning admin role during sign-up; only admins may promote accounts.",
    },
    {
      key: "requireCompanyVerification",
      title: "Verified Company Directory Display",
      desc: "Surface verified employer branding and salary transparency indicators publicly.",
    },
    {
      key: "autoNotifyHighValuePayments",
      title: "VIP & Pro Checkout Alerts",
      desc: "Highlight newly verified Stripe Checkout upgrades on the revenue dashboard.",
    },
    {
      key: "auditTrailLogging",
      title: "Admin Action Readiness",
      desc: "Keep session verification and RBAC route enforcement active across all API endpoints.",
    },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-12 animate-fade-up">
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl shadow-xl border text-xs sm:text-sm font-bold ${
            toast.type === "error"
              ? "bg-rose-600 text-white border-rose-500"
              : "bg-emerald-600 text-white border-emerald-500"
          }`}
        >
          {toast.msg}
        </div>
      )}

      <div className="p-6 sm:p-7 rounded-3xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-violet-600 dark:text-violet-400">
            System Governance
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1">
            Admin Settings
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-1">
            Configure administrative workspace preferences and verify active RBAC protections.
          </p>
        </div>

        <Link
          href="/dashboard/admin/profile"
          className="px-4 py-2.5 rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-500 text-white self-start sm:self-auto"
        >
          Admin Profile →
        </Link>
      </div>

      {loading ? (
        <div className="p-12 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-violet-600 border-t-transparent animate-spin" />
        </div>
      ) : (
        <div className="p-6 rounded-3xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-sm space-y-5">
          <h2 className="text-base font-extrabold text-slate-900 dark:text-white border-b border-slate-100 dark:border-zinc-800 pb-3">
            Platform Governance Controls
          </h2>

          <div className="space-y-3">
            {controls.map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50/80 dark:bg-zinc-800/50 border border-slate-200/60 dark:border-zinc-800"
              >
                <div>
                  <div className="text-sm font-bold text-slate-900 dark:text-white">{item.title}</div>
                  <div className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">{item.desc}</div>
                </div>
                <button
                  type="button"
                  onClick={() => handleToggle(item.key)}
                  aria-label={item.title}
                  className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                    prefs[item.key] ? "bg-violet-600" : "bg-slate-300 dark:bg-zinc-700"
                  }`}
                >
                  <span
                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                      prefs[item.key] ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="px-6 py-3 rounded-xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 shadow-lg shadow-violet-500/20 cursor-pointer disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Admin Settings"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
