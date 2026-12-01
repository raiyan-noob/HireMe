"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSession, authClient } from "@/lib/auth-client";
import { getMyProfile, updateMyProfile } from "@/lib/actions/users";

export default function AdminProfilePage() {
  const { data: session, isPending: sessionLoading } = useSession();
  const user = session?.user;

  const [isFetching, setIsFetching] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const [form, setForm] = useState({
    name: "",
    department: "Platform Trust & Operations",
    location: "",
    phone: "",
    bio: "",
    adminNotes: "",
  });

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
        setForm({
          name: p?.name || user?.name || "",
          department: p?.department || "Platform Trust & Operations",
          location: p?.location || "",
          phone: p?.phone || "",
          bio: p?.bio || "",
          adminNotes: p?.adminNotes || "",
        });
        setIsFetching(false);
      })
      .catch(() => {
        if (active) setIsFetching(false);
      });

    return () => {
      active = false;
    };
  }, [user?.email, user?.name]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateMyProfile(form);
      if (form.name && form.name !== user?.name) {
        await authClient.updateUser({ name: form.name }).catch(() => {});
      }
      showToast("Admin profile saved successfully!");
    } catch (err) {
      showToast(err.message || "Failed to save admin profile", "error");
    } finally {
      setSaving(false);
    }
  };

  const initials = (form.name || user?.email || "AD").slice(0, 2).toUpperCase();

  return (
    <div
      onMouseMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        setMousePos({ x: e.clientX - rect.left, y: e.clientY - rect.top });
      }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative max-w-5xl mx-auto space-y-6 pb-12"
    >
      {isHovered && (
        <div
          className="pointer-events-none fixed inset-0 -z-10 hidden sm:block"
          style={{
            background: `radial-gradient(520px circle at ${mousePos.x}px ${mousePos.y}px, rgba(139, 92, 246, 0.08), transparent 45%)`,
          }}
        />
      )}

      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl shadow-xl border text-xs sm:text-sm font-bold animate-fade-up ${
            toast.type === "error"
              ? "bg-rose-600 text-white border-rose-500"
              : "bg-emerald-600 text-white border-emerald-500"
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* Admin Hero Profile Card */}
      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-lg animate-fade-up">
        <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-violet-500/15 blur-3xl" />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 relative">
          <div className="flex items-center gap-4">
            {user?.image ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={user.image}
                alt={form.name || "Admin"}
                className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover ring-4 ring-violet-500/25"
              />
            ) : (
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-violet-600 via-purple-600 to-indigo-600 text-white font-black text-2xl flex items-center justify-center shadow-lg">
                {initials}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                  {form.name || "Platform Administrator"}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-violet-50 dark:bg-violet-950/70 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800">
                  Superadmin Access
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-0.5">
                {form.department} • {user?.email || ""}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link
              href="/dashboard/admin/settings"
              className="px-4 py-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 transition-colors"
            >
              Platform Settings
            </Link>
            <Link
              href="/dashboard/admin/users"
              className="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-violet-600 to-indigo-600 shadow-md shadow-violet-500/25"
            >
              User Management →
            </Link>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="p-12 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-violet-600 border-t-transparent animate-spin" />
        </div>
      ) : (
        <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-up">
          {/* Left Editable Admin Identity */}
          <div className="lg:col-span-2 p-6 sm:p-7 rounded-3xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-sm space-y-5">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white border-b border-slate-100 dark:border-zinc-800 pb-3">
              Administrator Profile Information
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                  Display Name
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-medium outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                  Department / Scope
                </label>
                <input
                  type="text"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-medium outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                  Operations Location
                </label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="e.g. Dhaka / Remote HQ"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-medium outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                  Direct Security Contact
                </label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+1 (555) 019-2834"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-medium outline-none focus:border-violet-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                Admin Bio / Responsibility Summary
              </label>
              <textarea
                rows={3}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="Outline your administrative responsibilities and moderation focus..."
                className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm outline-none focus:border-violet-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                Internal Admin Shift Notes
              </label>
              <textarea
                rows={3}
                value={form.adminNotes}
                onChange={(e) => setForm({ ...form, adminNotes: e.target.value })}
                placeholder="Private operational notes visible only on your profile..."
                className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm outline-none focus:border-violet-500"
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full sm:w-auto px-6 py-3 rounded-xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 shadow-lg shadow-violet-500/25 transition-all cursor-pointer disabled:opacity-60"
            >
              {saving ? "Saving Changes..." : "Save Admin Profile"}
            </button>
          </div>

          {/* Right Security & Permissions Panel */}
          <div className="space-y-5">
            <div className="p-6 rounded-3xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-sm space-y-4">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white border-b border-slate-100 dark:border-zinc-800 pb-3">
                Security & Privileges
              </h2>
              <div className="space-y-2.5 text-xs">
                {[
                  { label: "Role Promotion & Revocation", status: "Enabled" },
                  { label: "Full Database API Inspection", status: "Enabled" },
                  { label: "Job & Company Moderation", status: "Enabled" },
                  { label: "Stripe Revenue Ledger", status: "Read Only" },
                ].map((perm) => (
                  <div
                    key={perm.label}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/60 dark:border-zinc-800"
                  >
                    <span className="font-semibold text-slate-700 dark:text-zinc-200">
                      {perm.label}
                    </span>
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                      {perm.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-5 rounded-3xl bg-gradient-to-br from-violet-600 to-indigo-700 text-white shadow-lg space-y-3">
              <div className="text-xs font-extrabold uppercase tracking-wider text-violet-100">
                Admin Workspaces
              </div>
              <div className="flex flex-col gap-2 text-xs font-bold">
                <Link href="/dashboard/admin/companies" className="px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 transition-colors">
                  🏢 Review Employer Companies →
                </Link>
                <Link href="/dashboard/admin/jobs" className="px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 transition-colors">
                  💼 Moderate Posted Jobs →
                </Link>
                <Link href="/dashboard/admin/payments" className="px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 transition-colors">
                  💵 Inspect Stripe Revenue →
                </Link>
              </div>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
