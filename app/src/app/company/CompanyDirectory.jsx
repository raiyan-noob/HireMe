"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";

const GRADIENTS = [
  "from-blue-600 via-indigo-600 to-violet-600",
  "from-emerald-500 via-teal-500 to-cyan-600",
  "from-violet-600 via-fuchsia-600 to-pink-600",
  "from-amber-500 via-orange-500 to-rose-500",
  "from-cyan-500 via-sky-600 to-blue-700",
  "from-indigo-600 via-purple-600 to-fuchsia-600",
];

const getInitials = (name = "C") => {
  const parts = String(name).trim().split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
  return String(name).slice(0, 2).toUpperCase();
};

const hashIndex = (str = "") => {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return hash % GRADIENTS.length;
};

export default function CompanyDirectory({ initialCompanies = [], totalOpenJobs = 0 }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIndustry, setSelectedIndustry] = useState("All");
  const [onlyRemote, setOnlyRemote] = useState(false);
  const [sortBy, setSortBy] = useState("jobs"); // "jobs" | "name" | "featured"
  const [selectedCompany, setSelectedCompany] = useState(null);

  // Interactive mouse spotlight tracking
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const industries = useMemo(() => {
    const set = new Set(["All"]);
    initialCompanies.forEach((c) => {
      if (c.industry) set.add(c.industry);
      (c.categories || []).forEach((cat) => {
        if (cat) set.add(cat);
      });
    });
    return Array.from(set).slice(0, 10);
  }, [initialCompanies]);

  const remoteCompaniesCount = useMemo(
    () => initialCompanies.filter((c) => c.hasRemote).length,
    [initialCompanies]
  );

  const filteredCompanies = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    const list = initialCompanies.filter((company) => {
      if (onlyRemote && !company.hasRemote) return false;

      if (selectedIndustry !== "All") {
        const matchesIndustry =
          company.industry === selectedIndustry ||
          (company.categories || []).includes(selectedIndustry);
        if (!matchesIndustry) return false;
      }

      if (!q) return true;
      return (
        company.name.toLowerCase().includes(q) ||
        (company.industry || "").toLowerCase().includes(q) ||
        (company.location || "").toLowerCase().includes(q) ||
        (company.bio || "").toLowerCase().includes(q) ||
        (company.sampleJobs || []).some((j) =>
          (j.jobTitle || "").toLowerCase().includes(q)
        )
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === "name") return a.name.localeCompare(b.name);
      if (sortBy === "featured") {
        if (a.hasFeatured !== b.hasFeatured) return a.hasFeatured ? -1 : 1;
        return b.openRoles - a.openRoles;
      }
      return b.openRoles - a.openRoles || a.name.localeCompare(b.name);
    });
  }, [initialCompanies, searchQuery, selectedIndustry, onlyRemote, sortBy]);

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative min-h-[calc(100vh-5rem)] overflow-hidden py-12 sm:py-16 px-4 sm:px-6 lg:px-8 transition-colors"
    >
      {/* Light Mode Background Ambience */}
      <div className="dark:hidden absolute inset-0 -z-10 pointer-events-none overflow-hidden bg-gradient-to-b from-slate-50 via-white to-slate-50/80">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] [mask-image:radial-gradient(ellipse_75%_55%_at_50%_10%,#000_70%,transparent_100%)] opacity-55" />
        <div className="animate-float-slow absolute -top-28 left-1/2 -translate-x-1/2 w-[820px] h-[420px] bg-gradient-to-tr from-blue-300/30 via-sky-200/35 to-indigo-200/30 rounded-full blur-[110px]" />
        <div className="absolute top-60 right-8 w-80 h-80 bg-violet-200/25 rounded-full blur-[95px]" />
      </div>

      {/* Dark Mode Background Ambience */}
      <div className="hidden dark:block absolute inset-0 -z-10 pointer-events-none overflow-hidden bg-gradient-to-b from-zinc-950 via-[#090d18] to-zinc-950">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#27272a_1px,transparent_1px),linear-gradient(to_bottom,#27272a_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] [mask-image:radial-gradient(ellipse_80%_60%_at_50%_0%,#000_70%,transparent_100%)] opacity-35" />
        <div className="animate-float-slow absolute -top-36 left-1/2 -translate-x-1/2 w-[860px] h-[440px] bg-gradient-to-r from-blue-600/25 via-indigo-600/25 to-violet-600/25 rounded-full blur-[130px]" />
        <div className="absolute top-72 left-12 w-72 h-72 bg-cyan-500/10 rounded-full blur-[100px]" />
      </div>

      {/* Interactive Mouse Spotlight */}
      {isHovered && (
        <div
          className="pointer-events-none absolute inset-0 -z-10 hidden sm:block transition-opacity duration-300"
          style={{
            background: `radial-gradient(620px circle at ${mousePos.x}px ${mousePos.y}px, rgba(59, 130, 246, 0.08), transparent 45%)`,
          }}
        />
      )}

      <div className="max-w-7xl mx-auto space-y-10">
        {/* Hero Header */}
        <div className="text-center max-w-3xl mx-auto space-y-4 animate-fade-up">
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-bold border border-slate-200 dark:border-zinc-800 bg-white/90 dark:bg-zinc-900/90 text-slate-700 dark:text-zinc-200 shadow-xs backdrop-blur-md">
            <span className="flex h-2 w-2 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-indigo-500 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-indigo-600" />
            </span>
            <span>Verified Employers & Hiring Partners</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-black tracking-tight text-slate-900 dark:text-white leading-tight">
            Discover Companies Shaping{" "}
            <span className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 dark:from-blue-400 dark:via-indigo-300 dark:to-violet-400 bg-clip-text text-transparent">
              What&apos;s Next
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-600 dark:text-zinc-400 leading-relaxed">
            Explore vetted organizations actively recruiting across engineering, design, healthcare, finance, and operations. Click any company to inspect open roles and work culture.
          </p>
        </div>

        {/* Live KPI Ribbon */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5 animate-fade-up">
          {[
            {
              label: "Hiring Companies",
              value: initialCompanies.length,
              accent: "text-blue-600 dark:text-blue-400",
              bg: "bg-blue-50 dark:bg-blue-950/40 border-blue-200/70 dark:border-blue-900/50",
            },
            {
              label: "Live Open Roles",
              value: totalOpenJobs,
              accent: "text-indigo-600 dark:text-indigo-400",
              bg: "bg-indigo-50 dark:bg-indigo-950/40 border-indigo-200/70 dark:border-indigo-900/50",
            },
            {
              label: "Remote Friendly Teams",
              value: remoteCompaniesCount,
              accent: "text-emerald-600 dark:text-emerald-400",
              bg: "bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200/70 dark:border-emerald-900/50",
            },
            {
              label: "Active Industries",
              value: Math.max(0, industries.length - 1),
              accent: "text-violet-600 dark:text-violet-400",
              bg: "bg-violet-50 dark:bg-violet-950/40 border-violet-200/70 dark:border-violet-900/50",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="p-4 sm:p-5 rounded-2xl bg-white/90 dark:bg-zinc-900/85 backdrop-blur-xl border border-slate-200/80 dark:border-zinc-800 shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  {stat.label}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold border ${stat.bg} ${stat.accent}`}>
                  Live
                </span>
              </div>
              <div className={`text-2xl sm:text-3xl font-black mt-2 ${stat.accent}`}>
                {stat.value}
              </div>
            </div>
          ))}
        </div>

        {/* Search & Filter Control Capsule */}
        <div className="p-4 sm:p-5 rounded-3xl bg-white/95 dark:bg-zinc-900/90 backdrop-blur-xl border border-slate-200/90 dark:border-zinc-800 shadow-lg space-y-4">
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1 flex items-center">
              <svg
                className="w-4 h-4 text-slate-400 dark:text-zinc-500 absolute left-4 pointer-events-none"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
              >
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.3-4.3" />
              </svg>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by company name, role title, location, or keyword..."
                className="w-full pl-11 pr-9 py-3 rounded-2xl bg-slate-50 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700/80 text-sm font-medium text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 text-sm cursor-pointer"
                  aria-label="Clear search"
                >
                  ✕
                </button>
              )}
            </div>

            {/* Remote Toggle & Sort */}
            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setOnlyRemote(!onlyRemote)}
                className={`px-4 py-3 rounded-2xl text-xs font-bold border transition-all cursor-pointer flex items-center gap-2 ${
                  onlyRemote
                    ? "bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-500/20"
                    : "bg-slate-50 dark:bg-zinc-800/80 text-slate-700 dark:text-zinc-300 border-slate-200 dark:border-zinc-700 hover:border-slate-300"
                }`}
              >
                <span>🌍</span>
                <span>Remote Friendly</span>
              </button>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                aria-label="Sort companies"
                className="px-4 py-3 rounded-2xl text-xs font-bold bg-slate-50 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 outline-none cursor-pointer"
              >
                <option value="jobs">Most Open Roles</option>
                <option value="featured">Featured Partners</option>
                <option value="name">Alphabetical (A-Z)</option>
              </select>
            </div>
          </div>

          {/* Industry Chips */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mr-1">
              Industry:
            </span>
            {industries.map((ind) => {
              const active = selectedIndustry === ind;
              return (
                <button
                  key={ind}
                  type="button"
                  onClick={() => setSelectedIndustry(ind)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                    active
                      ? "bg-blue-600 text-white border-blue-600 shadow-sm shadow-blue-500/25"
                      : "bg-slate-50 dark:bg-zinc-800/60 text-slate-600 dark:text-zinc-300 border-slate-200/80 dark:border-zinc-700/80 hover:bg-slate-100 dark:hover:bg-zinc-800"
                  }`}
                >
                  {ind}
                </button>
              );
            })}
          </div>
        </div>

        {/* Company Cards Grid */}
        {filteredCompanies.length === 0 ? (
          <div className="p-12 rounded-3xl bg-white/90 dark:bg-zinc-900/90 border border-slate-200 dark:border-zinc-800 text-center space-y-4">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-slate-100 dark:bg-zinc-800 flex items-center justify-center text-2xl">
              🏢
            </div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              No matching companies found
            </h2>
            <p className="text-sm text-slate-500 dark:text-zinc-400 max-w-md mx-auto">
              Try clearing your filters or searching with a broader company name or industry keyword.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedIndustry("All");
                setOnlyRemote(false);
              }}
              className="px-5 py-2.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white transition-colors cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredCompanies.map((company, idx) => {
              const gradient = GRADIENTS[hashIndex(company.name)];
              return (
                <div
                  key={company.name}
                  style={{ animationDelay: `${Math.min(idx * 45, 360)}ms` }}
                  className="animate-fade-up group relative flex flex-col justify-between p-6 rounded-3xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/90 dark:border-zinc-800 shadow-[0_8px_30px_rgb(15,23,42,0.04)] hover:shadow-[0_20px_45px_-12px_rgba(37,99,235,0.16)] dark:hover:border-blue-500/40 hover:-translate-y-1.5 transition-all duration-300"
                >
                  <div>
                    {/* Header Row */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div
                          className={`w-13 h-13 rounded-2xl bg-gradient-to-tr ${gradient} text-white font-black text-lg flex items-center justify-center shadow-lg shrink-0 group-hover:scale-105 transition-transform`}
                        >
                          {getInitials(company.name)}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h2 className="text-base font-extrabold text-slate-900 dark:text-white truncate group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                              {company.name}
                            </h2>
                            <span
                              title="Verified Employer"
                              className="w-4 h-4 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-400 flex items-center justify-center text-[10px] font-black shrink-0"
                            >
                              ✓
                            </span>
                          </div>
                          <p className="text-xs font-medium text-slate-500 dark:text-zinc-400 truncate mt-0.5">
                            {company.industry || "Multi-Industry"}
                          </p>
                        </div>
                      </div>

                      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/70 shrink-0">
                        {company.openRoles} {company.openRoles === 1 ? "Role" : "Roles"}
                      </span>
                    </div>

                    {/* Description */}
                    <p className="mt-4 text-xs sm:text-sm text-slate-600 dark:text-zinc-400 leading-relaxed line-clamp-2">
                      {company.bio ||
                        `Actively hiring verified talent in ${(company.categories || []).slice(0, 2).join(" & ") || "multiple departments"} with transparent compensation.`}
                    </p>

                    {/* Meta Chips */}
                    <div className="mt-4 flex flex-wrap gap-1.5">
                      {company.location && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300">
                          📍 {company.location}
                        </span>
                      )}
                      {company.companySize && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300">
                          👥 {company.companySize}
                        </span>
                      )}
                      {company.hasRemote && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300">
                          ⚡ Remote
                        </span>
                      )}
                      {company.hasFeatured && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300">
                          ★ Featured
                        </span>
                      )}
                    </div>

                    {/* Sample Open Positions */}
                    {company.sampleJobs?.length > 0 && (
                      <div className="mt-4 pt-3.5 border-t border-slate-100 dark:border-zinc-800/80 space-y-1.5">
                        <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400 dark:text-zinc-500">
                          Open Positions Preview
                        </div>
                        {company.sampleJobs.slice(0, 2).map((job, i) => (
                          <div
                            key={job._id || i}
                            className="flex items-center justify-between text-xs text-slate-700 dark:text-zinc-300"
                          >
                            <span className="truncate font-semibold pr-2">• {job.jobTitle}</span>
                            <span className="text-[10px] text-slate-400 dark:text-zinc-500 shrink-0">
                              {job.workplaceType || "Flexible"}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Card Footer Actions */}
                  <div className="mt-5 pt-4 border-t border-slate-100 dark:border-zinc-800/80 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedCompany(company)}
                      className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-slate-700 dark:text-zinc-200 transition-colors cursor-pointer"
                    >
                      Company Overview
                    </button>
                    <Link
                      href={`/jobs?search=${encodeURIComponent(company.name)}`}
                      className="flex-1 py-2.5 px-3 rounded-xl text-xs font-bold text-center text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 shadow-sm shadow-blue-500/20 transition-all"
                    >
                      View Jobs →
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Bottom Employer Hiring CTA Banner */}
        <div className="relative overflow-hidden rounded-3xl p-7 sm:p-10 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white shadow-2xl shadow-blue-600/20 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          <div className="space-y-2 relative">
            <span className="inline-block px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-white/15 border border-white/20">
              For Hiring Teams
            </span>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              Want your company featured in our verified directory?
            </h2>
            <p className="text-xs sm:text-sm text-blue-100 max-w-xl">
              Publish open roles, manage prioritized candidate pipelines, and build your employer brand in minutes.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 relative shrink-0">
            <Link
              href="/dashboard/employer/create-job"
              className="px-5 py-3 rounded-xl bg-white text-indigo-700 font-bold text-xs sm:text-sm shadow-lg hover:bg-slate-50 transition-all"
            >
              Post a Job →
            </Link>
            <Link
              href="/SignUp"
              className="px-5 py-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white font-bold text-xs sm:text-sm transition-all"
            >
              Create Employer Account
            </Link>
          </div>
        </div>
      </div>

      {/* Company Details Modal */}
      {selectedCompany && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm animate-fade-up"
          onClick={() => setSelectedCompany(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xl p-6 sm:p-8 space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-4">
                <div
                  className={`w-14 h-14 rounded-2xl bg-gradient-to-tr ${GRADIENTS[hashIndex(selectedCompany.name)]} text-white font-black text-xl flex items-center justify-center shadow-lg shrink-0`}
                >
                  {getInitials(selectedCompany.name)}
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-900 dark:text-white">
                    {selectedCompany.name}
                  </h3>
                  <p className="text-xs font-semibold text-slate-500 dark:text-zinc-400">
                    {selectedCompany.industry || "Verified Partner"} •{" "}
                    {selectedCompany.location || "Worldwide"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCompany(null)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 cursor-pointer"
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-800/70 border border-slate-200/70 dark:border-zinc-700/70 text-sm text-slate-600 dark:text-zinc-300 leading-relaxed">
              {selectedCompany.bio ||
                `${selectedCompany.name} partners with HireMe to recruit top-tier professionals with upfront salary transparency and direct hiring manager reviews.`}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/70 dark:border-zinc-800">
                <span className="text-slate-400 block">Open Roles</span>
                <span className="font-bold text-slate-900 dark:text-white text-sm">
                  {selectedCompany.openRoles} Active
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/70 dark:border-zinc-800">
                <span className="text-slate-400 block">Company Size</span>
                <span className="font-bold text-slate-900 dark:text-white text-sm">
                  {selectedCompany.companySize || "Growing Team"}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/70 dark:border-zinc-800 col-span-2 sm:col-span-1">
                <span className="text-slate-400 block">Work Modes</span>
                <span className="font-bold text-slate-900 dark:text-white text-sm">
                  {(selectedCompany.workplaces || []).join(", ") || "Flexible"}
                </span>
              </div>
            </div>

            {/* Listed Roles inside Modal */}
            {selectedCompany.sampleJobs?.length > 0 && (
              <div className="space-y-2.5">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                  Open Positions at {selectedCompany.name}
                </h4>
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {selectedCompany.sampleJobs.map((job, idx) => (
                    <div
                      key={job._id || idx}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3.5 rounded-2xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/70 dark:border-zinc-800"
                    >
                      <div>
                        <p className="font-bold text-sm text-slate-900 dark:text-white">
                          {job.jobTitle}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-zinc-400">
                          {job.location || "Remote"} • {job.workplaceType || "Flexible"} •{" "}
                          {job.employmentType || "Full-time"}
                        </p>
                      </div>
                      {job.maxSalary && (
                        <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 shrink-0">
                          {job.currency || "USD"} {job.minSalary || ""}
                          {job.minSalary ? "–" : "Up to "}
                          {job.maxSalary}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              {selectedCompany.website && (
                <a
                  href={
                    selectedCompany.website.startsWith("http")
                      ? selectedCompany.website
                      : `https://${selectedCompany.website}`
                  }
                  target="_blank"
                  rel="noreferrer"
                  className="py-3 px-4 rounded-xl text-xs font-bold text-center border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors"
                >
                  Visit Website ↗
                </a>
              )}
              <Link
                href={`/jobs?search=${encodeURIComponent(selectedCompany.name)}`}
                className="flex-1 py-3 px-5 rounded-xl text-xs sm:text-sm font-bold text-center text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 shadow-lg shadow-blue-500/25 transition-all"
              >
                Explore All {selectedCompany.openRoles} Roles →
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
