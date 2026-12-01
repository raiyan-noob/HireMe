"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "@/lib/auth-client";
import { getMyProfile, updateMyProfile } from "@/lib/actions/users";
import { getUserPlanStatus } from "@/lib/actions/payment";

const DEFAULT_PREFS = {
  emailJobAlerts: true,
  applicationStatusUpdates: true,
  weeklyDigest: false,
  publicProfileVisible: true,
  remoteOnlyDefault: false,
};

export default function SeekerSettingsPage() {
  const { data: session, isPending: sessionLoading } = useSession();
  const user = session?.user;

  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const [planStatus, setPlanStatus] = useState(null);
  const [isFetching, setIsFetching] = useState(true);
  const [saving, setSaving] = useState(false);
  const loading = sessionLoading || (!!user?.email && isFetching);
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    if (!user?.email) return;

    let active = true;
    Promise.allSettled([getMyProfile(), getUserPlanStatus(user.email)]).then(
      ([profileRes, planRes]) => {
        if (!active) return;
        if (profileRes.status === "fulfilled" && profileRes.value?.preferences) {
          setPrefs((prev) => ({ ...prev, ...profileRes.value.preferences }));
        }
        if (planRes.status === "fulfilled" && planRes.value) {
          setPlanStatus(planRes.value);
        }
        setIsFetching(false);
      }
    );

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
      showToast("Settings saved successfully!");
    } catch (err) {
      showToast(err.message || "Failed to save settings", "error");
    } finally {
      setSaving(false);
    }
  };

  const activePlan = (planStatus?.plan || user?.plan || "normal").toLowerCase();

  const toggleItems = [
    {
      key: "emailJobAlerts",
      title: "Instant Job Match Alerts",
      desc: "Get notified when newly posted roles match your core skills.",
    },
    {
      key: "applicationStatusUpdates",
      title: "Application Pipeline Updates",
      desc: "Receive updates whenever an employer shortlists or reviews your application.",
    },
    {
      key: "publicProfileVisible",
      title: "Discoverable Candidate Profile",
      desc: "Allow verified employers to view your headline and skills summary.",
    },
    {
      key: "remoteOnlyDefault",
      title: "Prioritize Remote Opportunities",
      desc: "Highlight remote and flexible work positions across recommendations.",
    },
    {
      key: "weeklyDigest",
      title: "Weekly Career Digest",
      desc: "Receive curated salary insights and featured hiring companies.",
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

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 sm:p-7 rounded-3xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-sm">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            Account Preferences
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1">
            Seeker Settings
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-1">
            Manage notifications, candidate privacy, and subscription tier details.
          </p>
        </div>

        <Link
          href="/dashboard/seeker/profile"
          className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 transition-colors self-start sm:self-auto"
        >
          Edit Career Profile →
        </Link>
      </div>

      {loading ? (
        <div className="p-12 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Toggles Column */}
          <div className="lg:col-span-2 p-6 rounded-3xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-sm space-y-5">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white border-b border-slate-100 dark:border-zinc-800 pb-3">
              Notifications & Privacy
            </h2>

            <div className="space-y-3">
              {toggleItems.map((item) => (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-slate-50/80 dark:bg-zinc-800/50 border border-slate-200/60 dark:border-zinc-800"
                >
                  <div>
                    <div className="text-sm font-bold text-slate-900 dark:text-white">
                      {item.title}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-zinc-400 mt-0.5">
                      {item.desc}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggle(item.key)}
                    aria-label={item.title}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                      prefs[item.key] ? "bg-blue-600" : "bg-slate-300 dark:bg-zinc-700"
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
                className="px-6 py-3 rounded-xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 shadow-lg shadow-blue-500/20 cursor-pointer disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Preferences"}
              </button>
            </div>
          </div>

          {/* Account & Plan Card */}
          <div className="space-y-5">
            <div className="p-6 rounded-3xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-sm space-y-4">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white border-b border-slate-100 dark:border-zinc-800 pb-3">
                Account Summary
              </h2>
              <div className="space-y-3 text-xs">
                <div>
                  <span className="text-slate-400 block">Signed in email</span>
                  <span className="font-bold text-slate-900 dark:text-white break-all">
                    {user?.email || "—"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Account Role</span>
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 uppercase">
                    {user?.role || "seeker"}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">Current Membership</span>
                  <span className="font-black text-slate-900 dark:text-white uppercase">
                    {activePlan}
                  </span>
                </div>
              </div>
              <Link
                href={activePlan === "normal" ? "/pricing" : "/dashboard/seeker/billings"}
                className="block w-full py-2.5 px-4 rounded-xl text-center text-xs font-bold text-white bg-slate-900 dark:bg-zinc-700 hover:bg-slate-800 transition-colors"
              >
                {activePlan === "normal" ? "Upgrade Plan →" : "View Billing & Invoices →"}
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
