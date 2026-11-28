"use client";

import React, { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import { getEmployerJobs } from "@/lib/actions/jobs";
import {
  getEmployerApplications,
  updateApplicationStatus,
} from "@/lib/actions/applications";

const STATUS_META = {
  pending: {
    label: "Pending Review",
    shortLabel: "Pending",
    dot: "bg-amber-500",
    pulse: true,
    badge:
      "bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border-amber-200/80 dark:border-amber-800/70",
    ring: "ring-amber-500/20",
  },
  reviewed: {
    label: "Reviewed",
    shortLabel: "Reviewed",
    dot: "bg-sky-500",
    pulse: false,
    badge:
      "bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border-sky-200/80 dark:border-sky-800/70",
    ring: "ring-sky-500/20",
  },
  shortlisted: {
    label: "Shortlisted",
    shortLabel: "Shortlisted",
    dot: "bg-violet-500",
    pulse: true,
    badge:
      "bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border-violet-200/80 dark:border-violet-800/70",
    ring: "ring-violet-500/20",
  },
  interview: {
    label: "Interview Stage",
    shortLabel: "Interview",
    dot: "bg-indigo-500",
    pulse: true,
    badge:
      "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-800/70",
    ring: "ring-indigo-500/20",
  },
  accepted: {
    label: "Accepted",
    shortLabel: "Accepted",
    dot: "bg-emerald-500",
    pulse: false,
    badge:
      "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/70",
    ring: "ring-emerald-500/20",
  },
  rejected: {
    label: "Rejected",
    shortLabel: "Rejected",
    dot: "bg-rose-500",
    pulse: false,
    badge:
      "bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200/80 dark:border-rose-800/70",
    ring: "ring-rose-500/20",
  },
};

const FILTER_TABS = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "reviewed", label: "Reviewed" },
  { id: "shortlisted", label: "Shortlisted" },
  { id: "interview", label: "Interview" },
  { id: "accepted", label: "Accepted" },
  { id: "rejected", label: "Rejected" },
];

const getInitials = (name = "", email = "") => {
  const source = (name || email || "C").trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
};

const formatDisplayDate = (isoString) => {
  if (!isoString) return "Recently";
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return "Recently";
  return parsed.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

const getTierMeta = (app) => {
  const plan = (app?.applicant?.plan || app?.plan || "normal").toLowerCase();
  if (plan === "premium" || app?.priorityScore === 3 || app?.priorityCandidate) {
    return {
      key: "premium",
      label: "VIP Priority",
      icon: "👑",
      badgeClass:
        "bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border-amber-300/80 dark:border-amber-700/80",
      cardAccent:
        "border-amber-200/90 dark:border-amber-800/50 hover:border-amber-400/80 dark:hover:border-amber-600/70",
      avatarGradient: "from-amber-500 via-orange-500 to-rose-500",
    };
  }
  if (plan === "pro" || app?.priorityScore === 2 || app?.verifiedBadge) {
    return {
      key: "pro",
      label: "Pro Verified",
      icon: "★",
      badgeClass:
        "bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 border-blue-200/80 dark:border-blue-800/80",
      cardAccent:
        "border-blue-200/80 dark:border-blue-900/50 hover:border-blue-400/70 dark:hover:border-blue-600/60",
      avatarGradient: "from-blue-600 via-indigo-600 to-cyan-500",
    };
  }
  return {
    key: "normal",
    label: "Standard",
    icon: null,
    badgeClass:
      "bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 border-slate-200/80 dark:border-zinc-700/80",
    cardAccent:
      "border-slate-200/80 dark:border-zinc-800 hover:border-blue-300/70 dark:hover:border-zinc-700",
    avatarGradient: "from-slate-600 via-slate-700 to-zinc-700",
  };
};

function EmployerApplicationsContent() {
  const searchParams = useSearchParams();
  const initialJobFilter = searchParams?.get("jobId") || "all";

  const { data: session, isPending: sessionLoading } = useSession();
  const employerEmail = session?.user?.email || "";

  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [isFetching, setIsFetching] = useState(true);
  const [error, setError] = useState(null);

  // Filters & view state
  const [viewMode, setViewMode] = useState("grouped"); // "grouped" | "all"
  const [selectedJobFilter, setSelectedJobFilter] = useState(initialJobFilter);
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("priority"); // "priority" | "newest" | "oldest"
  const [collapsedJobs, setCollapsedJobs] = useState({});

  // Interactive mutations & modal state
  const [updatingIds, setUpdatingIds] = useState({});
  const [selectedApplication, setSelectedApplication] = useState(null);
  const [noteDraft, setNoteDraft] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);

  // Toast feedback
  const [toast, setToast] = useState(null);
  const showToast = useCallback((message, tone = "success") => {
    setToast({ message, tone });
    setTimeout(() => {
      setToast(null);
    }, 3500);
  }, []);

  // Mouse spotlight tracking
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [isHovered, setIsHovered] = useState(false);

  const handleMouseMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setMousePos({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    });
  };

  const handleRefresh = useCallback(async () => {
    if (!employerEmail) return;

    setIsFetching(true);
    setError(null);
    try {
      const [jobsData, appsData] = await Promise.all([
        getEmployerJobs(employerEmail),
        getEmployerApplications(employerEmail),
      ]);
      setJobs(Array.isArray(jobsData) ? jobsData : []);
      setApplications(Array.isArray(appsData) ? appsData : []);
    } catch (err) {
      console.error("Failed to fetch employer pipeline:", err);
      setError(
        "Unable to connect to the backend server. Please ensure the HireMe API server is running."
      );
    } finally {
      setIsFetching(false);
    }
  }, [employerEmail]);

  useEffect(() => {
    if (sessionLoading || !employerEmail) return;

    let ignore = false;
    Promise.all([
      getEmployerJobs(employerEmail),
      getEmployerApplications(employerEmail),
    ])
      .then(([jobsData, appsData]) => {
        if (ignore) return;
        setJobs(Array.isArray(jobsData) ? jobsData : []);
        setApplications(Array.isArray(appsData) ? appsData : []);
        setError(null);
        setIsFetching(false);
      })
      .catch((err) => {
        if (ignore) return;
        console.error("Failed to fetch employer pipeline:", err);
        setError(
          "Unable to connect to the backend server. Please ensure the HireMe API server is running."
        );
        setIsFetching(false);
      });

    return () => {
      ignore = true;
    };
  }, [sessionLoading, employerEmail]);

  const loading = sessionLoading || (!!employerEmail && isFetching);

  // Sync note draft whenever modal target changes
  const openCandidateModal = (app) => {
    setSelectedApplication(app);
    setNoteDraft(app?.employerNote || "");
    setCopiedEmail(false);
  };

  // Update application status (+ optional note)
  const handleStatusChange = async (app, nextStatus, customNote = undefined) => {
    const appId = app?._id || app?.id;
    if (!appId) return;

    setUpdatingIds((prev) => ({ ...prev, [appId]: true }));
    try {
      const res = await updateApplicationStatus(appId, nextStatus, customNote);
      const updatedStatus = (res?.status || nextStatus).toLowerCase();
      const updatedAt = res?.updatedAt || new Date().toISOString();
      const updatedNote =
        customNote !== undefined ? customNote : res?.employerNote ?? app.employerNote;

      setApplications((prev) =>
        prev.map((item) =>
          (item._id || item.id) === appId
            ? {
                ...item,
                status: updatedStatus,
                updatedAt,
                employerNote: updatedNote,
              }
            : item
        )
      );

      setSelectedApplication((prev) => {
        if (!prev || (prev._id || prev.id) !== appId) return prev;
        return {
          ...prev,
          status: updatedStatus,
          updatedAt,
          employerNote: updatedNote,
        };
      });

      const candidateName = app?.applicant?.name || app?.email || "Candidate";
      const label = STATUS_META[updatedStatus]?.label || updatedStatus;
      showToast(`${candidateName} marked as ${label}`);
    } catch (err) {
      console.error("Status update error:", err);
      showToast(err.message || "Failed to update application status", "error");
    } finally {
      setUpdatingIds((prev) => {
        const next = { ...prev };
        delete next[appId];
        return next;
      });
    }
  };

  // Save internal review note without necessarily changing status
  const handleSaveNote = async () => {
    if (!selectedApplication) return;
    const appId = selectedApplication._id || selectedApplication.id;
    if (!appId) return;

    setSavingNote(true);
    try {
      const res = await updateApplicationStatus(appId, undefined, noteDraft);
      const updatedAt = res?.updatedAt || new Date().toISOString();
      setApplications((prev) =>
        prev.map((item) =>
          (item._id || item.id) === appId
            ? { ...item, employerNote: noteDraft, updatedAt }
            : item
        )
      );
      setSelectedApplication((prev) =>
        prev ? { ...prev, employerNote: noteDraft, updatedAt } : prev
      );
      showToast("Hiring note saved");
    } catch (err) {
      console.error("Save note error:", err);
      showToast(err.message || "Failed to save note", "error");
    } finally {
      setSavingNote(false);
    }
  };

  // Copy email helper
  const handleCopyEmail = (email) => {
    if (!email || !navigator?.clipboard?.writeText) return;
    navigator.clipboard.writeText(email);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  // Overall KPI metrics (across all applications for this employer)
  const kpiStats = useMemo(() => {
    const counts = {
      total: applications.length,
      pending: 0,
      reviewed: 0,
      shortlisted: 0,
      interview: 0,
      accepted: 0,
      rejected: 0,
    };

    applications.forEach((app) => {
      const st = (app.status || "pending").toLowerCase();
      if (counts[st] !== undefined) {
        counts[st] += 1;
      } else {
        counts.pending += 1;
      }
    });

    return counts;
  }, [applications]);

  // Filter & sort applications
  const filteredApplications = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();

    const filtered = applications.filter((app) => {
      const st = (app.status || "pending").toLowerCase();
      if (statusFilter !== "all" && st !== statusFilter) return false;

      if (selectedJobFilter !== "all" && String(app.jobId) !== String(selectedJobFilter)) {
        return false;
      }

      if (!q) return true;

      const name = (app.applicant?.name || "").toLowerCase();
      const email = (app.email || app.applicant?.email || "").toLowerCase();
      const jobTitle = (app.jobTitle || "").toLowerCase();
      const headline = (app.applicant?.headline || "").toLowerCase();
      const skillsMatch = Array.isArray(app.applicant?.skills)
        ? app.applicant.skills.some((s) => s.toLowerCase().includes(q))
        : false;
      const jobSkillsMatch = Array.isArray(app.skills)
        ? app.skills.some((s) => s.toLowerCase().includes(q))
        : false;

      return (
        name.includes(q) ||
        email.includes(q) ||
        jobTitle.includes(q) ||
        headline.includes(q) ||
        skillsMatch ||
        jobSkillsMatch
      );
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (sortBy === "newest") {
        return new Date(b.appliedAt || 0) - new Date(a.appliedAt || 0);
      }
      if (sortBy === "oldest") {
        return new Date(a.appliedAt || 0) - new Date(b.appliedAt || 0);
      }
      // Priority default: VIP (3) > Pro (2) > Normal (1), then newest
      const pDiff = (b.priorityScore || 1) - (a.priorityScore || 1);
      if (pDiff !== 0) return pDiff;
      return new Date(b.appliedAt || 0) - new Date(a.appliedAt || 0);
    });

    return sorted;
  }, [applications, searchQuery, statusFilter, selectedJobFilter, sortBy]);

  // Group filtered applications by posted job
  const jobGroups = useMemo(() => {
    const appsByJobId = new Map();

    filteredApplications.forEach((app) => {
      const key = String(app.jobId || "unknown");
      if (!appsByJobId.has(key)) appsByJobId.set(key, []);
      appsByJobId.get(key).push(app);
    });

    // Build groups anchored on posted jobs so every job is visible in order
    const groups = [];
    const seenJobIds = new Set();

    jobs.forEach((job) => {
      const jId = String(job._id || job.id);
      seenJobIds.add(jId);

      if (selectedJobFilter !== "all" && String(selectedJobFilter) !== jId) {
        return;
      }

      const jobApps = appsByJobId.get(jId) || [];
      // If user has an active search or status filter, only hide jobs that have 0 matching applicants
      const hasActiveFilter = statusFilter !== "all" || searchQuery.trim() !== "";
      if (hasActiveFilter && jobApps.length === 0) {
        return;
      }

      // Also track total unfiltered applicants for this job
      const totalForJob = applications.filter((a) => String(a.jobId) === jId);

      groups.push({
        job,
        jobId: jId,
        applications: jobApps,
        totalApplicants: totalForJob.length,
        pendingCount: totalForJob.filter((a) => (a.status || "pending") === "pending").length,
        shortlistedCount: totalForJob.filter((a) =>
          ["shortlisted", "interview"].includes(a.status || "pending")
        ).length,
        acceptedCount: totalForJob.filter((a) => a.status === "accepted").length,
      });
    });

    // Edge case: applications referencing a job no longer in jobs list
    appsByJobId.forEach((orphanApps, jId) => {
      if (seenJobIds.has(jId)) return;
      if (selectedJobFilter !== "all" && String(selectedJobFilter) !== jId) return;

      const sample = orphanApps[0];
      groups.push({
        job: {
          _id: jId,
          jobTitle: sample?.jobTitle || "Archived Position",
          companyName: sample?.companyName || "Your Company",
          location: sample?.location || "Remote",
          workplaceType: sample?.workplaceType || "Remote",
          employmentType: sample?.employmentType || "Full-time",
          category: sample?.category || "General",
        },
        jobId: jId,
        applications: orphanApps,
        totalApplicants: orphanApps.length,
        pendingCount: orphanApps.filter((a) => (a.status || "pending") === "pending").length,
        shortlistedCount: orphanApps.filter((a) =>
          ["shortlisted", "interview"].includes(a.status || "pending")
        ).length,
        acceptedCount: orphanApps.filter((a) => a.status === "accepted").length,
      });
    });

    return groups;
  }, [jobs, applications, filteredApplications, selectedJobFilter, statusFilter, searchQuery]);

  const toggleJobCollapse = (jobId) => {
    setCollapsedJobs((prev) => ({
      ...prev,
      [jobId]: !prev[jobId],
    }));
  };

  // Shared Candidate Card Renderer (used in both Grouped and All Candidates views)
  const renderCandidateCard = (app, showJobBadge = false) => {
    const appId = app._id || app.id;
    const currentStatus = (app.status || "pending").toLowerCase();
    const statusInfo = STATUS_META[currentStatus] || STATUS_META.pending;
    const tier = getTierMeta(app);
    const applicantName =
      app.applicant?.name || (app.email ? app.email.split("@")[0] : "Candidate");
    const applicantEmail = app.applicant?.email || app.email || "";
    const isBusy = !!updatingIds[appId];

    return (
      <div
        key={appId}
        className={`group relative p-4 sm:p-5 rounded-2xl bg-white/90 dark:bg-zinc-900/85 backdrop-blur-xl border transition-all duration-300 shadow-xs hover:shadow-lg ${tier.cardAccent}`}
      >
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          {/* Left: Candidate Avatar & Core Details */}
          <div className="flex items-start gap-3.5 min-w-0">
            <button
              type="button"
              onClick={() => openCandidateModal(app)}
              className="relative shrink-0 cursor-pointer focus:outline-none"
              title="View Candidate Profile"
            >
              {app.applicant?.image ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={app.applicant.image}
                  alt={applicantName}
                  className="w-12 h-12 rounded-2xl object-cover ring-2 ring-blue-500/20 group-hover:scale-105 transition-transform duration-300"
                />
              ) : (
                <div
                  className={`w-12 h-12 rounded-2xl bg-gradient-to-tr ${tier.avatarGradient} text-white font-black text-sm flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform duration-300`}
                >
                  {getInitials(applicantName, applicantEmail)}
                </div>
              )}
              {tier.key === "premium" && (
                <span
                  title="VIP Priority Candidate"
                  className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-amber-400 text-amber-950 text-[10px] flex items-center justify-center shadow-sm ring-2 ring-white dark:ring-zinc-900"
                >
                  👑
                </span>
              )}
            </button>

            <div className="min-w-0 flex-1">
              {/* Top Badges Row */}
              <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusInfo.badge}`}
                >
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot} ${
                      statusInfo.pulse ? "animate-pulse" : ""
                    }`}
                  />
                  <span>{statusInfo.label}</span>
                </span>

                <span
                  className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${tier.badgeClass}`}
                >
                  {tier.icon && <span>{tier.icon}</span>}
                  <span>{tier.label}</span>
                </span>

                {showJobBadge && app.jobTitle && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-200/70 dark:border-indigo-800/70 truncate max-w-[200px]">
                    <span>💼</span>
                    <span className="truncate">{app.jobTitle}</span>
                  </span>
                )}

                {app.employerNote && (
                  <span
                    title="Has internal hiring note"
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300 border border-slate-200/80 dark:border-zinc-700"
                  >
                    <svg className="w-3 h-3 text-blue-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 20h9" />
                      <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
                    </svg>
                    <span>Note</span>
                  </span>
                )}
              </div>

              {/* Candidate Name & Headline */}
              <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                <button
                  type="button"
                  onClick={() => openCandidateModal(app)}
                  className="text-sm sm:text-base font-extrabold text-slate-900 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition-colors text-left cursor-pointer truncate"
                >
                  {applicantName}
                </button>
                {app.applicant?.headline && (
                  <span className="text-xs font-medium text-slate-500 dark:text-zinc-400 truncate">
                    • {app.applicant.headline}
                  </span>
                )}
              </div>

              {/* Metadata Row */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-zinc-400 mt-1">
                <span className="flex items-center gap-1 truncate max-w-[240px]">
                  <svg className="w-3.5 h-3.5 shrink-0 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect width="20" height="16" x="2" y="4" rx="2" />
                    <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                  </svg>
                  <span className="truncate">{applicantEmail}</span>
                </span>

                {app.applicant?.location && (
                  <span className="flex items-center gap-1">
                    <svg className="w-3.5 h-3.5 shrink-0 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                      <circle cx="12" cy="10" r="3" />
                    </svg>
                    <span>{app.applicant.location}</span>
                  </span>
                )}

                <span className="flex items-center gap-1">
                  <svg className="w-3.5 h-3.5 shrink-0 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect width="18" height="18" x="3" y="4" rx="2" ry="2" />
                    <line x1="16" x2="16" y1="2" y2="6" />
                    <line x1="8" x2="8" y1="2" y2="6" />
                    <line x1="3" x2="21" y1="10" y2="10" />
                  </svg>
                  <span>Applied {formatDisplayDate(app.appliedAt)}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Right: Quick Action Controls */}
          <div className="flex flex-wrap items-center gap-2 pt-3 xl:pt-0 border-t xl:border-t-0 border-slate-100 dark:border-zinc-800/80 shrink-0">
            {/* View Candidate Profile Button */}
            <button
              type="button"
              onClick={() => openCandidateModal(app)}
              className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-blue-50 dark:bg-zinc-800 dark:hover:bg-blue-950/60 text-slate-700 hover:text-blue-600 dark:text-zinc-200 dark:hover:text-blue-400 border border-slate-200/80 dark:border-zinc-700/80 transition-all flex items-center gap-1.5 cursor-pointer"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
              <span>View Profile</span>
            </button>

            {/* Quick Shortlist Button */}
            {currentStatus !== "shortlisted" && currentStatus !== "accepted" && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleStatusChange(app, "shortlisted")}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-violet-50 hover:bg-violet-100 dark:bg-violet-950/50 dark:hover:bg-violet-900/60 text-violet-700 dark:text-violet-300 border border-violet-200/80 dark:border-violet-800/70 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                title="Shortlist candidate"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
                <span>Shortlist</span>
              </button>
            )}

            {/* Quick Accept Button */}
            {currentStatus !== "accepted" && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleStatusChange(app, "accepted")}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-xs shadow-emerald-600/20 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                title="Accept application"
              >
                {isBusy ? (
                  <span className="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                ) : (
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                )}
                <span>Accept</span>
              </button>
            )}

            {/* Quick Reject Button */}
            {currentStatus !== "rejected" && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => handleStatusChange(app, "rejected")}
                className="px-3 py-2 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-400 border border-rose-200/80 dark:border-rose-800/70 transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                title="Reject application"
              >
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
                <span>Reject</span>
              </button>
            )}

            {/* Direct Status Selector */}
            <div className="relative">
              <select
                aria-label={`Change status for ${applicantName}`}
                value={currentStatus}
                disabled={isBusy}
                onChange={(e) => handleStatusChange(app, e.target.value)}
                className="appearance-none pl-3 pr-7 py-2 rounded-xl text-xs font-bold bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 outline-none focus:border-blue-500 transition-colors cursor-pointer disabled:opacity-50"
              >
                <option value="pending">Pending</option>
                <option value="reviewed">Reviewed</option>
                <option value="shortlisted">Shortlisted</option>
                <option value="interview">Interview</option>
                <option value="accepted">Accepted</option>
                <option value="rejected">Rejected</option>
              </select>
              <svg
                className="w-3.5 h-3.5 text-slate-400 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
              >
                <path d="m6 9 6 6 6-6" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="relative min-h-screen pb-24 overflow-hidden transition-colors"
    >
      {/* Floating Toast Notification */}
      {toast && (
        <div className="fixed top-6 right-6 z-[130] animate-in fade-in slide-in-from-top-4 duration-300 pointer-events-auto">
          <div className="flex items-center gap-3 px-4 py-3 rounded-2xl bg-slate-900/95 dark:bg-zinc-800/95 text-white shadow-2xl border border-slate-700/80 dark:border-zinc-700 backdrop-blur-md">
            <div
              className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                toast.tone === "error"
                  ? "bg-rose-500/20 text-rose-400"
                  : "bg-emerald-500/20 text-emerald-400"
              }`}
            >
              {toast.tone === "error" ? (
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              ) : (
                <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              )}
            </div>
            <span className="text-xs sm:text-sm font-semibold">{toast.message}</span>
          </div>
        </div>
      )}

      {/* Light Mode Background */}
      <div className="dark:hidden absolute inset-0 -z-10 pointer-events-none overflow-hidden bg-gradient-to-b from-slate-50 via-white to-slate-50">
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#e2e8f0_1px,transparent_1px),linear-gradient(to_bottom,#e2e8f0_1px,transparent_1px)] bg-[size:3.5rem_3.5rem] [mask-image:radial-gradient(ellipse_75%_55%_at_50%_15%,#000_70%,transparent_100%)] opacity-60" />
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[980px] h-[480px] bg-gradient-to-tr from-blue-300/35 via-indigo-200/40 to-violet-200/35 rounded-full blur-[110px]" />
        <div className="absolute top-1/3 -left-16 w-80 h-80 bg-cyan-200/30 rounded-full blur-[100px]" />
        <div className="absolute top-1/2 -right-16 w-80 h-80 bg-violet-200/30 rounded-full blur-[100px]" />
      </div>

      {/* Dark Mode Background */}
      <div className="hidden dark:block absolute inset-0 -z-10 pointer-events-none overflow-hidden bg-gradient-to-b from-[#070a12] via-[#090d18] to-[#060910]">
        <div className="absolute inset-0 bg-[size:3.25rem_3.25rem] bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_80%_60%_at_50%_20%,#000_60%,transparent_100%)] opacity-25" />
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[850px] h-[420px] bg-gradient-to-r from-blue-600/15 via-indigo-600/20 to-violet-600/15 rounded-full blur-[135px]" />
        <div className="absolute top-1/3 -left-32 w-96 h-96 bg-cyan-600/10 rounded-full blur-[120px]" />
        <div className="absolute top-1/2 -right-32 w-96 h-96 bg-indigo-600/10 rounded-full blur-[120px]" />
      </div>

      {/* Interactive Desktop Mouse Spotlight */}
      {isHovered && (
        <div
          className="pointer-events-none fixed inset-0 -z-5 transition-opacity duration-300 hidden md:block"
          style={{
            background: `radial-gradient(650px circle at ${mousePos.x}px ${mousePos.y}px, rgba(59, 130, 246, 0.08), transparent 80%)`,
          }}
        />
      )}

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-6 pt-4 sm:pt-6">
        {/* Header Section */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50/90 dark:bg-blue-950/60 border border-blue-200/70 dark:border-blue-800/60 text-blue-600 dark:text-blue-400 text-xs font-bold tracking-wide uppercase mb-3 backdrop-blur-md">
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
              <span>Employer Hiring Pipeline</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
              Candidate Applications
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-1.5 max-w-2xl">
              Review applicants grouped under each of your posted jobs, inspect full candidate profiles, and move top talent through hiring stages.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading}
              className="p-3 rounded-2xl bg-white/85 dark:bg-zinc-900/85 backdrop-blur-md border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors shadow-xs cursor-pointer disabled:opacity-50"
              title="Refresh applications"
            >
              <svg
                className={`w-4 h-4 sm:w-5 sm:h-5 ${loading ? "animate-spin text-blue-500" : ""}`}
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8" />
                <path d="M21 3v5h-5" />
                <path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16" />
                <path d="M3 21v-5h5" />
              </svg>
            </button>

            <Link
              href="/dashboard/employer/manage-jobs"
              className="px-4 py-2.5 sm:py-3 rounded-2xl bg-white/85 dark:bg-zinc-900/85 hover:bg-slate-100 dark:hover:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-700 dark:text-zinc-200 font-bold text-xs sm:text-sm transition-all flex items-center gap-2 shadow-xs"
            >
              <svg className="w-4 h-4 text-blue-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect width="20" height="14" x="2" y="7" rx="2" />
                <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
              </svg>
              <span>Manage Jobs</span>
            </Link>

            <Link
              href="/dashboard/employer/create-job"
              className="px-4 sm:px-5 py-2.5 sm:py-3 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white font-bold text-xs sm:text-sm shadow-md shadow-blue-500/25 hover:shadow-xl hover:shadow-blue-500/35 transition-all flex items-center gap-2"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="12" y1="5" x2="12" y2="19" />
                <line x1="5" y1="12" x2="19" y2="12" />
              </svg>
              <span>Post New Job</span>
            </Link>
          </div>
        </div>

        {/* KPI Metrics Strip (Clickable Quick Filters) */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4 mb-8">
          {[
            {
              key: "all",
              title: "Total Applicants",
              value: kpiStats.total,
              sub: `Across ${jobs.length} posted ${jobs.length === 1 ? "job" : "jobs"}`,
              iconBg: "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400",
              ring: "ring-blue-500/40 border-blue-400/70",
              icon: (
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              ),
            },
            {
              key: "pending",
              title: "Pending Review",
              value: kpiStats.pending,
              sub: "Awaiting decision",
              iconBg: "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400",
              ring: "ring-amber-500/40 border-amber-400/70",
              icon: (
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
              ),
            },
            {
              key: "shortlisted",
              title: "Shortlisted",
              value: kpiStats.shortlisted + kpiStats.interview,
              sub: `${kpiStats.interview} in interview stage`,
              iconBg: "bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400",
              ring: "ring-violet-500/40 border-violet-400/70",
              icon: (
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
              ),
            },
            {
              key: "accepted",
              title: "Accepted",
              value: kpiStats.accepted,
              sub: "Approved candidates",
              iconBg: "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400",
              ring: "ring-emerald-500/40 border-emerald-400/70",
              icon: (
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              ),
            },
            {
              key: "rejected",
              title: "Rejected",
              value: kpiStats.rejected,
              sub: "Declined applicants",
              iconBg: "bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400",
              ring: "ring-rose-500/40 border-rose-400/70",
              icon: (
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              ),
            },
          ].map((card) => {
            const isActive = statusFilter === card.key;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => setStatusFilter(isActive && card.key !== "all" ? "all" : card.key)}
                className={`text-left p-4 sm:p-5 rounded-3xl bg-white/85 dark:bg-zinc-900/85 backdrop-blur-xl border transition-all duration-200 cursor-pointer shadow-xs hover:shadow-md ${
                  isActive
                    ? `ring-2 ${card.ring}`
                    : "border-slate-200/80 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700"
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                    {card.title}
                  </span>
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center ${card.iconBg}`}>
                    {card.icon}
                  </div>
                </div>
                <p className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">
                  {loading ? "..." : card.value}
                </p>
                <p className="text-[11px] text-slate-400 dark:text-zinc-500 mt-1 truncate">
                  {card.sub}
                </p>
              </button>
            );
          })}
        </div>

        {/* Error Banner */}
        {error && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-700 dark:text-rose-300 text-xs sm:text-sm font-semibold flex items-center justify-between gap-4">
            <span>{error}</span>
            <button
              type="button"
              onClick={handleRefresh}
              className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold hover:bg-rose-500 transition-colors shrink-0 cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {/* Controls Bar: Search, Posted Job Selector, Sort & View Mode */}
        <div className="p-4 sm:p-5 rounded-3xl bg-white/85 dark:bg-zinc-900/85 backdrop-blur-xl border border-slate-200/80 dark:border-zinc-800 shadow-xs mb-6 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <svg
                className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="11" cy="11" r="8" />
                <line x1="21" x2="16.65" y1="21" y2="16.65" />
              </svg>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search candidates by name, email, role, or skills..."
                className="w-full pl-10 pr-8 py-2.5 rounded-2xl bg-slate-50/90 dark:bg-zinc-800/80 border border-slate-200/80 dark:border-zinc-700/80 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-blue-500 transition-all"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-bold cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
              {/* Filter by Specific Posted Job */}
              <div className="relative flex-1 sm:flex-initial sm:min-w-[210px]">
                <select
                  aria-label="Filter by posted job"
                  value={selectedJobFilter}
                  onChange={(e) => setSelectedJobFilter(e.target.value)}
                  className="w-full appearance-none pl-3.5 pr-8 py-2.5 rounded-2xl bg-slate-50/90 dark:bg-zinc-800/80 border border-slate-200/80 dark:border-zinc-700/80 text-xs sm:text-sm font-bold text-slate-700 dark:text-zinc-200 outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="all">All Posted Jobs ({jobs.length})</option>
                  {jobs.map((job) => {
                    const jId = String(job._id || job.id);
                    const count = applications.filter((a) => String(a.jobId) === jId).length;
                    return (
                      <option key={jId} value={jId}>
                        {job.jobTitle} ({count})
                      </option>
                    );
                  })}
                </select>
                <svg
                  className="w-4 h-4 text-slate-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </div>

              {/* Sort Order */}
              <div className="relative flex-1 sm:flex-initial">
                <select
                  aria-label="Sort candidates"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full appearance-none pl-3.5 pr-8 py-2.5 rounded-2xl bg-slate-50/90 dark:bg-zinc-800/80 border border-slate-200/80 dark:border-zinc-700/80 text-xs sm:text-sm font-bold text-slate-700 dark:text-zinc-200 outline-none focus:border-blue-500 cursor-pointer"
                >
                  <option value="priority">Sort: Priority Tier First</option>
                  <option value="newest">Sort: Newest Applied</option>
                  <option value="oldest">Sort: Oldest Applied</option>
                </select>
                <svg
                  className="w-4 h-4 text-slate-400 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </div>

              {/* View Mode Switcher */}
              <div className="inline-flex p-1 rounded-2xl bg-slate-100 dark:bg-zinc-800 border border-slate-200/70 dark:border-zinc-700/70">
                <button
                  type="button"
                  onClick={() => setViewMode("grouped")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    viewMode === "grouped"
                      ? "bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-xs"
                      : "text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200"
                  }`}
                >
                  By Job
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("all")}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    viewMode === "all"
                      ? "bg-white dark:bg-zinc-900 text-blue-600 dark:text-blue-400 shadow-xs"
                      : "text-slate-500 dark:text-zinc-400 hover:text-slate-800 dark:hover:text-zinc-200"
                  }`}
                >
                  All Feed
                </button>
              </div>
            </div>
          </div>

          {/* Status Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {FILTER_TABS.map((tab) => {
              const active = statusFilter === tab.id;
              const count =
                tab.id === "all" ? kpiStats.total : kpiStats[tab.id] ?? 0;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer border ${
                    active
                      ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white border-transparent shadow-sm shadow-blue-500/25"
                      : "bg-slate-50 dark:bg-zinc-800/70 text-slate-600 dark:text-zinc-300 border-slate-200/80 dark:border-zinc-700/80 hover:bg-slate-100 dark:hover:bg-zinc-800"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-slate-200/80 dark:bg-zinc-700 text-slate-700 dark:text-zinc-200"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Main Content Area */}
        {loading ? (
          /* Skeleton Loader */
          <div className="space-y-5">
            {[1, 2].map((section) => (
              <div
                key={section}
                className="p-6 rounded-3xl bg-white/80 dark:bg-zinc-900/80 border border-slate-200/80 dark:border-zinc-800 animate-pulse space-y-4"
              >
                <div className="flex items-center justify-between">
                  <div className="space-y-2">
                    <div className="w-56 h-5 rounded-lg bg-slate-200 dark:bg-zinc-800" />
                    <div className="w-40 h-3.5 rounded-md bg-slate-200 dark:bg-zinc-800" />
                  </div>
                  <div className="w-24 h-8 rounded-full bg-slate-200 dark:bg-zinc-800" />
                </div>
                <div className="space-y-3 pt-2">
                  {[1, 2].map((card) => (
                    <div
                      key={card}
                      className="h-20 rounded-2xl bg-slate-100 dark:bg-zinc-800/70"
                    />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : jobs.length === 0 && applications.length === 0 ? (
          /* Employer has no posted jobs yet */
          <div className="py-16 px-6 text-center rounded-3xl bg-white/85 dark:bg-zinc-900/85 border border-slate-200/80 dark:border-zinc-800 backdrop-blur-xl shadow-sm">
            <div className="w-16 h-16 rounded-3xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto mb-4 border border-blue-200/70 dark:border-blue-800/70">
              <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect width="20" height="14" x="2" y="7" rx="2" />
                <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
              </svg>
            </div>
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">
              No posted jobs yet
            </h3>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 max-w-md mx-auto mt-1.5 mb-6">
              Publish your first job opening to start receiving prioritized candidate applications directly in your hiring workspace.
            </p>
            <Link
              href="/dashboard/employer/create-job"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white font-bold text-xs sm:text-sm shadow-md shadow-blue-500/25 transition-all"
            >
              <span>Create Your First Job</span>
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M5 12h14" />
                <path d="m12 5 7 7-7 7" />
              </svg>
            </Link>
          </div>
        ) : viewMode === "grouped" ? (
          jobGroups.length === 0 ? (
            /* Filter produced no results */
            <div className="py-14 px-6 text-center rounded-3xl bg-white/80 dark:bg-zinc-900/80 border border-slate-200/80 dark:border-zinc-800">
              <p className="text-sm font-bold text-slate-700 dark:text-zinc-200">
                No matching applications found
              </p>
              <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
                Try clearing your search query or switching status/job filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setStatusFilter("all");
                  setSelectedJobFilter("all");
                }}
                className="mt-4 px-4 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-xs font-bold text-blue-600 dark:text-blue-400 hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            /* Grouped by Posted Job */
            <div className="space-y-6">
              {jobGroups.map((group) => {
                const { job, jobId, applications: jobApps } = group;
                const isCollapsed = !!collapsedJobs[jobId];
                const jobInitial = (job.companyName || job.jobTitle || "J")[0].toUpperCase();

                return (
                  <section
                    key={jobId}
                    className="rounded-3xl bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xl border border-slate-200/80 dark:border-zinc-800 shadow-sm overflow-hidden transition-all duration-300"
                  >
                    {/* Posted Job Header Banner */}
                    <div className="p-5 sm:p-6 border-b border-slate-100 dark:border-zinc-800/80 bg-gradient-to-r from-slate-50/90 via-white/70 to-blue-50/40 dark:from-zinc-900/90 dark:via-zinc-900/70 dark:to-blue-950/20 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-violet-600 text-white font-black text-lg flex items-center justify-center shadow-sm shadow-blue-500/20 shrink-0">
                          {jobInitial}
                        </div>
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <h2 className="text-base sm:text-xl font-black text-slate-900 dark:text-white truncate">
                              {job.jobTitle || "Untitled Position"}
                            </h2>
                            {job.isFeatured && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800">
                                ★ Featured
                              </span>
                            )}
                            {job.isUrgent && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800">
                                ⚡ Urgent
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 dark:text-zinc-400">
                            <span className="font-semibold text-slate-700 dark:text-zinc-300">
                              {job.companyName || "Your Company"}
                            </span>
                            <span>•</span>
                            <span>{job.location || "Remote"}</span>
                            <span>•</span>
                            <span>
                              {job.workplaceType || "Remote"} · {job.employmentType || "Full-time"}
                            </span>
                            {job.showSalary && (job.minSalary || job.maxSalary) && (
                              <>
                                <span>•</span>
                                <span className="font-bold text-emerald-600 dark:text-emerald-400">
                                  {job.currency || "USD"}{" "}
                                  {Number(job.minSalary || 0).toLocaleString()}–
                                  {Number(job.maxSalary || 0).toLocaleString()}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Job Applicant Stats Pills + Collapse Toggle */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <span className="px-3 py-1.5 rounded-xl text-xs font-extrabold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/70">
                          {jobApps.length}{" "}
                          {jobApps.length === 1 ? "Applicant" : "Applicants"}
                        </span>
                        {group.pendingCount > 0 && (
                          <span className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200/70 dark:border-amber-800/60">
                            {group.pendingCount} Pending
                          </span>
                        )}
                        {group.acceptedCount > 0 && (
                          <span className="px-2.5 py-1.5 rounded-xl text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/70 dark:border-emerald-800/60">
                            {group.acceptedCount} Accepted
                          </span>
                        )}

                        <button
                          type="button"
                          onClick={() => toggleJobCollapse(jobId)}
                          className="p-2 rounded-xl bg-white dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-slate-500 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
                          title={isCollapsed ? "Expand applicants" : "Collapse applicants"}
                        >
                          <svg
                            className={`w-4 h-4 transition-transform duration-200 ${
                              isCollapsed ? "-rotate-90" : "rotate-0"
                            }`}
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                          >
                            <path d="m6 9 6 6 6-6" />
                          </svg>
                        </button>
                      </div>
                    </div>

                    {/* Job Applicants List */}
                    {!isCollapsed && (
                      <div className="p-4 sm:p-5">
                        {jobApps.length === 0 ? (
                          <div className="py-8 px-4 text-center rounded-2xl border border-dashed border-slate-200 dark:border-zinc-800 bg-slate-50/60 dark:bg-zinc-950/30">
                            <p className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-zinc-400">
                              No candidates have applied to this position yet.
                            </p>
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {jobApps.map((app) => renderCandidateCard(app, false))}
                          </div>
                        )}
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )
        ) : filteredApplications.length === 0 ? (
          /* All Feed Empty State */
          <div className="py-14 px-6 text-center rounded-3xl bg-white/80 dark:bg-zinc-900/80 border border-slate-200/80 dark:border-zinc-800">
            <p className="text-sm font-bold text-slate-700 dark:text-zinc-200">
              No matching applications found
            </p>
            <p className="text-xs text-slate-500 dark:text-zinc-400 mt-1">
              Try clearing your filters or search criteria.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setStatusFilter("all");
                setSelectedJobFilter("all");
              }}
              className="mt-4 px-4 py-2 rounded-xl bg-slate-100 dark:bg-zinc-800 text-xs font-bold text-blue-600 dark:text-blue-400 hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
            >
              Reset All Filters
            </button>
          </div>
        ) : (
          /* Flat All-Candidates Feed */
          <div className="space-y-3">
            {filteredApplications.map((app) => renderCandidateCard(app, true))}
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* CANDIDATE PROFILE & APPLICATION REVIEW MODAL */}
      {/* ======================================================== */}
      {selectedApplication && (() => {
        const app = selectedApplication;
        const appId = app._id || app.id;
        const currentStatus = (app.status || "pending").toLowerCase();
        const statusInfo = STATUS_META[currentStatus] || STATUS_META.pending;
        const tier = getTierMeta(app);
        const applicant = app.applicant || {};
        const applicantName =
          applicant.name || (app.email ? app.email.split("@")[0] : "Candidate");
        const applicantEmail = applicant.email || app.email || "";
        const isBusy = !!updatingIds[appId];

        const candidateSkills =
          Array.isArray(applicant.skills) && applicant.skills.length > 0
            ? applicant.skills
            : Array.isArray(app.skills)
            ? app.skills
            : [];

        const stageIndex =
          currentStatus === "accepted" || currentStatus === "rejected"
            ? 3
            : currentStatus === "interview"
            ? 2
            : currentStatus === "shortlisted" || currentStatus === "reviewed"
            ? 1
            : 0;

        return (
          <div
            className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md animate-in fade-in duration-200"
            onClick={() => setSelectedApplication(null)}
          >
            <div
              className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xl p-6 sm:p-8 animate-in zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close Button */}
              <button
                type="button"
                onClick={() => setSelectedApplication(null)}
                aria-label="Close modal"
                className="absolute top-5 right-5 p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-500 dark:text-zinc-300 transition-colors cursor-pointer"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>

              {/* Profile Header */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-6 border-b border-slate-100 dark:border-zinc-800 pr-10">
                {applicant.image ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={applicant.image}
                    alt={applicantName}
                    className="w-16 h-16 rounded-2xl object-cover ring-2 ring-blue-500/30 shrink-0"
                  />
                ) : (
                  <div
                    className={`w-16 h-16 rounded-2xl bg-gradient-to-tr ${tier.avatarGradient} text-white font-black text-xl flex items-center justify-center shadow-md shrink-0`}
                  >
                    {getInitials(applicantName, applicantEmail)}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${statusInfo.badge}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.dot}`} />
                      <span>{statusInfo.label}</span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${tier.badgeClass}`}
                    >
                      {tier.icon && <span>{tier.icon}</span>}
                      <span>{tier.label}</span>
                    </span>
                  </div>

                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white truncate">
                    {applicantName}
                  </h2>

                  <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-0.5">
                    {applicant.headline || "Job Seeker Candidate"}
                    {applicant.location ? ` • ${applicant.location}` : ""}
                  </p>
                </div>
              </div>

              {/* Contact & Quick Links Strip */}
              <div className="py-4 border-b border-slate-100 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold text-slate-700 dark:text-zinc-200 bg-slate-100 dark:bg-zinc-800 px-3 py-1.5 rounded-xl">
                    {applicantEmail || "No email provided"}
                  </span>
                  {applicantEmail && (
                    <>
                      <button
                        type="button"
                        onClick={() => handleCopyEmail(applicantEmail)}
                        className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-600 dark:text-zinc-300 font-bold transition-colors cursor-pointer"
                      >
                        {copiedEmail ? "✓ Copied" : "Copy"}
                      </button>
                      <a
                        href={`mailto:${applicantEmail}?subject=${encodeURIComponent(
                          `Regarding your application for ${app.jobTitle || "HireMe Position"}`
                        )}`}
                        className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 text-blue-600 dark:text-blue-400 font-bold transition-colors"
                      >
                        Email Candidate →
                      </a>
                    </>
                  )}
                </div>

                <div className="text-[11px] text-slate-400 dark:text-zinc-500">
                  {applicant.joinedAt
                    ? `Member since ${formatDisplayDate(applicant.joinedAt)}`
                    : `Applied ${formatDisplayDate(app.appliedAt)}`}
                </div>
              </div>

              {/* Application Pipeline Stepper */}
              <div className="py-5 border-b border-slate-100 dark:border-zinc-800">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-3">
                  Hiring Pipeline Progress
                </p>
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { idx: 0, label: "Applied" },
                    { idx: 1, label: "Shortlisted" },
                    { idx: 2, label: "Interview" },
                    {
                      idx: 3,
                      label:
                        currentStatus === "rejected"
                          ? "Rejected"
                          : currentStatus === "accepted"
                          ? "Accepted"
                          : "Decision",
                    },
                  ].map((step) => {
                    const completed = stageIndex >= step.idx;
                    const isRejectedEnd =
                      step.idx === 3 && currentStatus === "rejected";
                    const isAcceptedEnd =
                      step.idx === 3 && currentStatus === "accepted";

                    return (
                      <div key={step.idx} className="space-y-1.5">
                        <div
                          className={`h-2 rounded-full transition-all duration-300 ${
                            isRejectedEnd
                              ? "bg-rose-500"
                              : isAcceptedEnd
                              ? "bg-emerald-500"
                              : completed
                              ? "bg-gradient-to-r from-blue-600 to-indigo-600"
                              : "bg-slate-200 dark:bg-zinc-800"
                          }`}
                        />
                        <p
                          className={`text-[11px] font-bold text-center ${
                            isRejectedEnd
                              ? "text-rose-600 dark:text-rose-400"
                              : isAcceptedEnd
                              ? "text-emerald-600 dark:text-emerald-400"
                              : completed
                              ? "text-slate-900 dark:text-white"
                              : "text-slate-400 dark:text-zinc-500"
                          }`}
                        >
                          {step.label}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Applied Position Snapshot & Candidate Bio/Skills */}
              <div className="py-5 space-y-5 border-b border-slate-100 dark:border-zinc-800">
                <div className="p-4 rounded-2xl bg-slate-50/80 dark:bg-zinc-800/50 border border-slate-200/70 dark:border-zinc-700/70 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                      Applied Position
                    </span>
                    <span className="text-[11px] text-slate-400 dark:text-zinc-500">
                      Submitted {formatDisplayDate(app.appliedAt)}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white">
                    {app.jobTitle || "Position"}
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-zinc-400">
                    {app.companyName || "Your Company"} • {app.location || "Remote"} •{" "}
                    {app.workplaceType || "Remote"} ({app.employmentType || "Full-time"})
                  </p>
                </div>

                {applicant.bio && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-1.5">
                      Candidate Summary
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-700 dark:text-zinc-300 leading-relaxed">
                      {applicant.bio}
                    </p>
                  </div>
                )}

                {candidateSkills.length > 0 && (
                  <div>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-zinc-500 mb-2">
                      Skills & Role Match Tags
                    </h4>
                    <div className="flex flex-wrap gap-1.5">
                      {candidateSkills.map((skill, index) => (
                        <span
                          key={`${skill}-${index}`}
                          className="px-2.5 py-1 rounded-xl text-xs font-semibold bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/70"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* External Candidate Links (if present on user profile) */}
                {(applicant.resumeUrl ||
                  applicant.portfolioUrl ||
                  applicant.linkedinUrl ||
                  applicant.githubUrl) && (
                  <div className="flex flex-wrap gap-2">
                    {applicant.resumeUrl && (
                      <a
                        href={applicant.resumeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-200 transition-colors"
                      >
                        📄 View Resume ↗
                      </a>
                    )}
                    {applicant.portfolioUrl && (
                      <a
                        href={applicant.portfolioUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-200 transition-colors"
                      >
                        🌐 Portfolio ↗
                      </a>
                    )}
                    {applicant.linkedinUrl && (
                      <a
                        href={applicant.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-200 transition-colors"
                      >
                        LinkedIn ↗
                      </a>
                    )}
                    {applicant.githubUrl && (
                      <a
                        href={applicant.githubUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-800 dark:text-zinc-200 transition-colors"
                      >
                        GitHub ↗
                      </a>
                    )}
                  </div>
                )}
              </div>

              {/* Employer Internal Review Note & Decision Actions */}
              <div className="pt-5 space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="employer-review-note"
                      className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400"
                    >
                      Internal Hiring Note
                    </label>
                    <button
                      type="button"
                      disabled={savingNote}
                      onClick={handleSaveNote}
                      className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer disabled:opacity-50"
                    >
                      {savingNote ? "Saving..." : "Save Note"}
                    </button>
                  </div>
                  <textarea
                    id="employer-review-note"
                    rows={3}
                    value={noteDraft}
                    onChange={(e) => setNoteDraft(e.target.value)}
                    placeholder="Add interview feedback, salary notes, or evaluation remarks..."
                    className="w-full p-3.5 rounded-2xl bg-slate-50 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700 text-xs sm:text-sm text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-blue-500 transition-colors resize-none"
                  />
                </div>

                {/* Action Buttons */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleStatusChange(app, "reviewed", noteDraft)}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer disabled:opacity-50 ${
                      currentStatus === "reviewed"
                        ? "bg-sky-600 text-white border-sky-600"
                        : "bg-sky-50 hover:bg-sky-100 dark:bg-sky-950/50 dark:hover:bg-sky-900/60 text-sky-700 dark:text-sky-300 border-sky-200 dark:border-sky-800"
                    }`}
                  >
                    Mark Reviewed
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleStatusChange(app, "shortlisted", noteDraft)}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer disabled:opacity-50 ${
                      currentStatus === "shortlisted"
                        ? "bg-violet-600 text-white border-violet-600"
                        : "bg-violet-50 hover:bg-violet-100 dark:bg-violet-950/50 dark:hover:bg-violet-900/60 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800"
                    }`}
                  >
                    ★ Shortlist
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleStatusChange(app, "accepted", noteDraft)}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold transition-all cursor-pointer disabled:opacity-50 ${
                      currentStatus === "accepted"
                        ? "bg-emerald-700 text-white ring-2 ring-emerald-400/50"
                        : "bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm shadow-emerald-600/20"
                    }`}
                  >
                    ✓ Accept
                  </button>

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleStatusChange(app, "rejected", noteDraft)}
                    className={`py-2.5 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer disabled:opacity-50 ${
                      currentStatus === "rejected"
                        ? "bg-rose-600 text-white border-rose-600"
                        : "bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-400 border-rose-200 dark:border-rose-800"
                    }`}
                  >
                    ✕ Reject
                  </button>
                </div>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}

export default function JobApplications() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-zinc-950">
          <div className="w-8 h-8 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
        </div>
      }
    >
      <EmployerApplicationsContent />
    </Suspense>
  );
}
