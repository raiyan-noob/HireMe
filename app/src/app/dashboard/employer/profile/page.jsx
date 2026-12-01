"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSession, authClient } from "@/lib/auth-client";
import { getMyProfile, updateMyProfile } from "@/lib/actions/users";
import { getEmployerJobs } from "@/lib/actions/jobs";
import { getEmployerApplications } from "@/lib/actions/applications";

export default function EmployerCompanyProfilePage() {
  const { data: session, isPending: sessionLoading } = useSession();
  const user = session?.user;

  const [isFetching, setIsFetching] = useState(true);
  const [saving, setSaving] = useState(false);
  const loading = sessionLoading || (!!user?.email && isFetching);
  const [toast, setToast] = useState(null);
  const [stats, setStats] = useState({ jobs: 0, applications: 0 });
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const [form, setForm] = useState({
    name: "",
    companyName: "",
    industry: "",
    companySize: "11-50 employees",
    foundedYear: "",
    location: "",
    website: "",
    phone: "",
    bio: "",
  });

  const showToast = (msg, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    if (!user?.email) return;

    let active = true;
    Promise.allSettled([
      getMyProfile(),
      getEmployerJobs(user.email),
      getEmployerApplications(user.email),
    ]).then(([profileRes, jobsRes, appsRes]) => {
      if (!active) return;
      const p = profileRes.status === "fulfilled" ? profileRes.value : {};
      setForm({
        name: p?.name || user?.name || "",
        companyName: p?.companyName || user?.companyName || "",
        industry: p?.industry || "Technology & Software",
        companySize: p?.companySize || "11-50 employees",
        foundedYear: p?.foundedYear || "",
        location: p?.location || "",
        website: p?.website || "",
        phone: p?.phone || "",
        bio: p?.bio || "",
      });
      setStats({
        jobs: jobsRes.status === "fulfilled" && Array.isArray(jobsRes.value) ? jobsRes.value.length : 0,
        applications:
          appsRes.status === "fulfilled" && Array.isArray(appsRes.value) ? appsRes.value.length : 0,
      });
      setIsFetching(false);
    });

    return () => {
      active = false;
    };
  }, [user?.email, user?.name, user?.companyName]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await updateMyProfile(form);
      if (form.name || form.companyName) {
        await authClient
          .updateUser({
            name: form.name || undefined,
            companyName: form.companyName || undefined,
          })
          .catch(() => {});
      }
      showToast("Company profile saved and published!");
    } catch (err) {
      showToast(err.message || "Failed to update company profile", "error");
    } finally {
      setSaving(false);
    }
  };

  const brandName = form.companyName || form.name || "Company Profile";
  const initials = brandName.slice(0, 2).toUpperCase();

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
            background: `radial-gradient(520px circle at ${mousePos.x}px ${mousePos.y}px, rgba(79, 70, 229, 0.07), transparent 45%)`,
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

      {/* Company Hero Header */}
      <div className="relative overflow-hidden rounded-3xl p-6 sm:p-8 bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-lg animate-fade-up">
        <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-indigo-500/10 blur-3xl" />
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 text-white font-black text-2xl flex items-center justify-center shadow-lg shrink-0">
              {initials}
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                  {brandName}
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                  Verified Employer
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-0.5">
                {form.industry || "Industry"} • {form.location || "Global HQ"} • {form.companySize}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/70 dark:border-zinc-700 text-center">
              <div className="text-lg font-black text-blue-600 dark:text-blue-400">
                {stats.jobs}
              </div>
              <div className="text-[10px] font-bold uppercase text-slate-400">Jobs</div>
            </div>
            <div className="px-4 py-2.5 rounded-2xl bg-slate-50 dark:bg-zinc-800/80 border border-slate-200/70 dark:border-zinc-700 text-center">
              <div className="text-lg font-black text-indigo-600 dark:text-indigo-400">
                {stats.applications}
              </div>
              <div className="text-[10px] font-bold uppercase text-slate-400">Applicants</div>
            </div>
            <Link
              href="/company"
              className="px-4 py-3 rounded-2xl text-xs font-bold text-white bg-slate-900 dark:bg-zinc-700 hover:bg-slate-800 transition-colors"
            >
              Directory ↗
            </Link>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="p-12 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-indigo-600 border-t-transparent animate-spin" />
        </div>
      ) : (
        <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-fade-up">
          {/* Main Organization Details */}
          <div className="lg:col-span-2 p-6 sm:p-7 rounded-3xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-sm space-y-5">
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white border-b border-slate-100 dark:border-zinc-800 pb-3">
              Organization Branding & Overview
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                  Company Name
                </label>
                <input
                  type="text"
                  value={form.companyName}
                  onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                  required
                  placeholder="e.g. Acme Innovations Inc."
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-medium outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                  Hiring Manager Name
                </label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  required
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-medium outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                  Primary Industry
                </label>
                <input
                  type="text"
                  value={form.industry}
                  onChange={(e) => setForm({ ...form, industry: e.target.value })}
                  placeholder="e.g. FinTech, Healthcare, SaaS"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-medium outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                  Company Size
                </label>
                <select
                  value={form.companySize}
                  onChange={(e) => setForm({ ...form, companySize: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-medium outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="1-10 employees">1-10 employees</option>
                  <option value="11-50 employees">11-50 employees</option>
                  <option value="51-200 employees">51-200 employees</option>
                  <option value="201-1000 employees">201-1000 employees</option>
                  <option value="1000+ employees">1000+ employees</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                  Headquarters / Location
                </label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  placeholder="e.g. San Francisco, CA (Hybrid)"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-medium outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                  Founded Year
                </label>
                <input
                  type="text"
                  value={form.foundedYear}
                  onChange={(e) => setForm({ ...form, foundedYear: e.target.value })}
                  placeholder="e.g. 2019"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-medium outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                About Company & Culture
              </label>
              <textarea
                rows={4}
                value={form.bio}
                onChange={(e) => setForm({ ...form, bio: e.target.value })}
                placeholder="Tell candidates about your mission, engineering/team culture, benefits, and growth trajectory..."
                className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm font-medium outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Right Contact & Publish Card */}
          <div className="space-y-5">
            <div className="p-6 rounded-3xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-sm space-y-4">
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white border-b border-slate-100 dark:border-zinc-800 pb-3">
                Public Contact & Links
              </h2>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                  Official Website
                </label>
                <input
                  type="url"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  placeholder="https://company.com"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-medium outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                  Recruiting Contact Phone
                </label>
                <input
                  type="text"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+1 (555) 987-6543"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-xs font-medium outline-none focus:border-indigo-500"
                />
              </div>

              <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/70 dark:border-zinc-700 text-xs">
                <span className="text-slate-400 block">Primary Account Email</span>
                <span className="font-bold text-slate-700 dark:text-zinc-200 break-all">
                  {user?.email || "—"}
                </span>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="w-full py-3 px-4 rounded-xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 shadow-lg shadow-indigo-500/25 transition-all cursor-pointer disabled:opacity-60"
              >
                {saving ? "Updating Profile..." : "Save Company Profile"}
              </button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
}
