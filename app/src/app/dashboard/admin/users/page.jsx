"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/lib/auth-client";
import {
  getUsers,
  updateUserRole,
  updateUser,
  deleteUser,
} from "@/lib/actions/users";

const ROLE_META = {
  admin: {
    label: "Admin",
    badge:
      "bg-violet-50 dark:bg-violet-950/60 text-violet-700 dark:text-violet-300 border-violet-200/80 dark:border-violet-800/70",
    dot: "bg-violet-500",
    avatarGradient: "from-violet-600 via-purple-600 to-indigo-600",
  },
  employer: {
    label: "Employer",
    badge:
      "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border-indigo-200/80 dark:border-indigo-800/70",
    dot: "bg-indigo-500",
    avatarGradient: "from-blue-600 via-indigo-600 to-cyan-500",
  },
  seeker: {
    label: "Job Seeker",
    badge:
      "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border-emerald-200/80 dark:border-emerald-800/70",
    dot: "bg-emerald-500",
    avatarGradient: "from-emerald-500 via-teal-500 to-cyan-600",
  },
};

const PLAN_META = {
  premium: {
    label: "Premium VIP",
    icon: "👑",
    badge:
      "bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 border-amber-300/80 dark:border-amber-700/80",
  },
  pro: {
    label: "Pro Member",
    icon: "★",
    badge:
      "bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 border-blue-200/80 dark:border-blue-800/80",
  },
  normal: {
    label: "Normal",
    icon: null,
    badge:
      "bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-400 border-slate-200/80 dark:border-zinc-700/80",
  },
};

const ROLE_TABS = [
  { id: "all", label: "All Users" },
  { id: "seeker", label: "Job Seekers" },
  { id: "employer", label: "Employers" },
  { id: "admin", label: "Admins" },
];

const getInitials = (name = "", email = "") => {
  const source = (name || email || "U").trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
};

const formatDisplayDate = (dateValue) => {
  if (!dateValue) return "—";
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

export default function AdminUsersPage() {
  const router = useRouter();
  const { data: session, isPending: sessionLoading } = useSession();

  const currentUser = session?.user;
  const currentUserRole = (currentUser?.role || "seeker").toLowerCase();
  const isAdmin = !!currentUser && currentUserRole === "admin";

  // Data state
  const [users, setUsers] = useState([]);
  const [isFetching, setIsFetching] = useState(true);
  const [error, setError] = useState(null);

  // Filters & sorting
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all"); // "all" | "seeker" | "employer" | "admin"
  const [planFilter, setPlanFilter] = useState("all"); // "all" | "normal" | "pro" | "premium"
  const [sortBy, setSortBy] = useState("newest"); // "newest" | "oldest" | "name" | "role"

  // Action & modal states
  const [updatingIds, setUpdatingIds] = useState({});
  const [selectedUser, setSelectedUser] = useState(null);
  const [editRole, setEditRole] = useState("seeker");
  const [editPlan, setEditPlan] = useState("normal");
  const [editCompanyName, setEditCompanyName] = useState("");
  const [savingDetails, setSavingDetails] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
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

  // Enforce Admin access
  useEffect(() => {
    if (sessionLoading) return;
    if (!currentUser) {
      router.replace("/Login?redirect=/dashboard/admin/users");
    } else if (!isAdmin) {
      router.replace("/");
    }
  }, [sessionLoading, currentUser, isAdmin, router]);

  // Fetch all users cleanly
  useEffect(() => {
    if (sessionLoading || !isAdmin) return;

    let ignore = false;
    getUsers()
      .then((data) => {
        if (ignore) return;
        setUsers(Array.isArray(data) ? data : []);
        setError(null);
        setIsFetching(false);
      })
      .catch((err) => {
        if (ignore) return;
        console.error("Failed to fetch users:", err);
        setError(
          "Unable to connect to the backend server. Please ensure the HireMe API server is running."
        );
        setIsFetching(false);
      });

    return () => {
      ignore = true;
    };
  }, [sessionLoading, isAdmin]);

  // Escape key closes modals
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key !== "Escape") return;
      if (deleteTarget && !isDeleting) {
        setDeleteTarget(null);
      } else if (selectedUser && !savingDetails) {
        setSelectedUser(null);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [deleteTarget, isDeleting, selectedUser, savingDetails]);

  const handleRefresh = useCallback(async () => {
    setIsFetching(true);
    setError(null);
    try {
      const data = await getUsers();
      setUsers(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Failed to refresh users:", err);
      setError(
        "Unable to connect to the backend server. Please ensure the HireMe API server is running."
      );
    } finally {
      setIsFetching(false);
    }
  }, []);

  const isSelfUser = useCallback(
    (target) => {
      if (!currentUser || !target) return false;
      const targetEmail = (target.email || "").toLowerCase().trim();
      const myEmail = (currentUser.email || "").toLowerCase().trim();
      if (myEmail && targetEmail && myEmail === targetEmail) return true;
      const targetId = String(target._id || target.id || "");
      const myId = String(currentUser.id || currentUser._id || "");
      return !!myId && targetId === myId;
    },
    [currentUser]
  );

  // Open detail modal
  const openUserModal = (userItem) => {
    setSelectedUser(userItem);
    setEditRole((userItem.role || "seeker").toLowerCase());
    setEditPlan((userItem.plan || "normal").toLowerCase());
    setEditCompanyName(userItem.companyName || "");
    setCopiedEmail(false);
  };

  // Inline quick role update
  const handleQuickRoleChange = async (userItem, nextRole) => {
    const targetId = userItem._id || userItem.id;
    if (!targetId) return;

    if (isSelfUser(userItem) && nextRole !== "admin") {
      showToast("You cannot remove admin privileges from your own active account.", "error");
      return;
    }

    setUpdatingIds((prev) => ({ ...prev, [targetId]: true }));
    try {
      const res = await updateUserRole(targetId, nextRole);
      const updatedRole = (res?.user?.role || nextRole).toLowerCase();

      setUsers((prev) =>
        prev.map((u) =>
          (u._id || u.id) === targetId
            ? { ...u, role: updatedRole, updatedAt: res?.user?.updatedAt || new Date().toISOString() }
            : u
        )
      );
      setSelectedUser((prev) =>
        prev && (prev._id || prev.id) === targetId
          ? { ...prev, role: updatedRole }
          : prev
      );

      showToast(
        `${userItem.name || userItem.email}'s role updated to ${
          ROLE_META[updatedRole]?.label || updatedRole
        }`
      );
    } catch (err) {
      console.error("Role update failed:", err);
      showToast(err.message || "Failed to update user role", "error");
    } finally {
      setUpdatingIds((prev) => {
        const copy = { ...prev };
        delete copy[targetId];
        return copy;
      });
    }
  };

  // Save full user details from modal (role, plan, companyName)
  const handleSaveUserDetails = async (e) => {
    e.preventDefault();
    if (!selectedUser) return;
    const targetId = selectedUser._id || selectedUser.id;
    if (!targetId) return;

    if (isSelfUser(selectedUser) && editRole !== "admin") {
      showToast("You cannot demote your own admin account.", "error");
      return;
    }

    setSavingDetails(true);
    try {
      const payload = {
        role: editRole,
        plan: editPlan,
        companyName: editRole === "employer" ? editCompanyName.trim() : "",
      };
      const res = await updateUser(targetId, payload);
      const updatedUser = res?.user;

      setUsers((prev) =>
        prev.map((u) =>
          (u._id || u.id) === targetId
            ? {
                ...u,
                role: updatedUser?.role || editRole,
                plan: updatedUser?.plan || editPlan,
                pro: updatedUser?.pro ?? (editPlan === "pro" || editPlan === "premium"),
                premium: updatedUser?.premium ?? editPlan === "premium",
                companyName: updatedUser?.companyName ?? payload.companyName,
                updatedAt: updatedUser?.updatedAt || new Date().toISOString(),
              }
            : u
        )
      );

      showToast(`Updated account settings for ${selectedUser.name || selectedUser.email}`);
      setSelectedUser(null);
    } catch (err) {
      console.error("Update user failed:", err);
      showToast(err.message || "Failed to update user", "error");
    } finally {
      setSavingDetails(false);
    }
  };

  // Delete user confirmed
  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    const targetId = deleteTarget._id || deleteTarget.id;
    if (!targetId) return;

    if (isSelfUser(deleteTarget)) {
      showToast("You cannot delete your own signed-in admin account.", "error");
      setDeleteTarget(null);
      return;
    }

    setIsDeleting(true);
    try {
      await deleteUser(targetId);
      setUsers((prev) => prev.filter((u) => (u._id || u.id) !== targetId));
      if (selectedUser && (selectedUser._id || selectedUser.id) === targetId) {
        setSelectedUser(null);
      }
      showToast(`Deleted user "${deleteTarget.name || deleteTarget.email}" permanently.`);
      setDeleteTarget(null);
    } catch (err) {
      console.error("Delete user failed:", err);
      showToast(err.message || "Failed to delete user", "error");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCopyEmail = (email) => {
    if (!email || !navigator?.clipboard?.writeText) return;
    navigator.clipboard.writeText(email);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  // KPI metrics
  const kpiStats = useMemo(() => {
    const counts = {
      total: users.length,
      seeker: 0,
      employer: 0,
      admin: 0,
      paid: 0,
    };
    users.forEach((u) => {
      const r = (u.role || "seeker").toLowerCase();
      if (counts[r] !== undefined) counts[r] += 1;
      else counts.seeker += 1;

      const p = (u.plan || "normal").toLowerCase();
      if (p === "pro" || p === "premium" || u.pro || u.premium) {
        counts.paid += 1;
      }
    });
    return counts;
  }, [users]);

  // Filtered & sorted user list
  const filteredUsers = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();

    const filtered = users.filter((u) => {
      const role = (u.role || "seeker").toLowerCase();
      const plan = (u.plan || "normal").toLowerCase();

      if (roleFilter !== "all" && role !== roleFilter) return false;
      if (planFilter === "paid") {
        if (plan !== "pro" && plan !== "premium") return false;
      } else if (planFilter !== "all" && plan !== planFilter) {
        return false;
      }

      if (!q) return true;

      return (
        (u.name || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        (u.companyName || "").toLowerCase().includes(q) ||
        (u._id || "").toLowerCase().includes(q)
      );
    });

    const sorted = [...filtered];
    sorted.sort((a, b) => {
      if (sortBy === "oldest") {
        return new Date(a.createdAt || 0) - new Date(b.createdAt || 0);
      }
      if (sortBy === "name") {
        return (a.name || a.email || "").localeCompare(b.name || b.email || "");
      }
      if (sortBy === "role") {
        return (a.role || "seeker").localeCompare(b.role || "seeker");
      }
      return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
    });

    return sorted;
  }, [users, searchQuery, roleFilter, planFilter, sortBy]);

  const loading = sessionLoading || (isAdmin && isFetching);

  // While verifying session / redirecting non-admin
  if (sessionLoading || !isAdmin) {
    return (
      <div className="min-h-[75vh] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-500 dark:text-zinc-400">
          <div className="w-8 h-8 rounded-full border-2 border-violet-600 border-t-transparent animate-spin" />
          <p className="text-xs font-semibold">
            {sessionLoading ? "Verifying admin access..." : "Redirecting..."}
          </p>
        </div>
      </div>
    );
  }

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
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[960px] h-[460px] bg-gradient-to-tr from-violet-300/35 via-indigo-200/40 to-blue-200/35 rounded-full blur-[115px]" />
        <div className="absolute top-1/3 -left-16 w-80 h-80 bg-blue-200/30 rounded-full blur-[100px]" />
        <div className="absolute top-1/2 -right-16 w-80 h-80 bg-violet-200/30 rounded-full blur-[100px]" />
      </div>

      {/* Dark Mode Background */}
      <div className="hidden dark:block absolute inset-0 -z-10 pointer-events-none overflow-hidden bg-gradient-to-b from-[#070a12] via-[#090d18] to-[#060910]">
        <div className="absolute inset-0 bg-[size:3.25rem_3.25rem] bg-[linear-gradient(to_right,#1e293b_1px,transparent_1px),linear-gradient(to_bottom,#1e293b_1px,transparent_1px)] [mask-image:radial-gradient(ellipse_80%_60%_at_50%_20%,#000_60%,transparent_100%)] opacity-25" />
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[850px] h-[420px] bg-gradient-to-r from-violet-600/15 via-indigo-600/20 to-blue-600/15 rounded-full blur-[135px]" />
        <div className="absolute top-1/3 -left-32 w-96 h-96 bg-violet-600/10 rounded-full blur-[120px]" />
        <div className="absolute top-1/2 -right-32 w-96 h-96 bg-blue-600/10 rounded-full blur-[120px]" />
      </div>

      {/* Interactive Desktop Mouse Spotlight */}
      {isHovered && (
        <div
          className="pointer-events-none fixed inset-0 -z-5 transition-opacity duration-300 hidden md:block"
          style={{
            background: `radial-gradient(650px circle at ${mousePos.x}px ${mousePos.y}px, rgba(124, 58, 237, 0.08), transparent 80%)`,
          }}
        />
      )}

      {/* Main Content Container */}
      <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-6 pt-4 sm:pt-6">
        {/* Header Section */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 mb-8">
          <div>
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-violet-50/90 dark:bg-violet-950/60 border border-violet-200/70 dark:border-violet-800/60 text-violet-700 dark:text-violet-300 text-xs font-bold tracking-wide uppercase mb-3 backdrop-blur-md">
              <span className="w-2 h-2 rounded-full bg-violet-500 animate-pulse" />
              <span>Superadmin Console • User Directory</span>
            </div>
            <h1 className="text-2xl sm:text-4xl font-black text-slate-900 dark:text-white tracking-tight">
              User Management
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-1.5 max-w-2xl">
              View all registered accounts, inspect user activity, update roles & membership tiers, or remove accounts across the HireMe platform.
            </p>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            <div className="px-3.5 py-2.5 rounded-2xl bg-white/85 dark:bg-zinc-900/85 border border-slate-200/80 dark:border-zinc-800 text-xs font-bold text-slate-600 dark:text-zinc-300 shadow-xs">
              Showing{" "}
              <span className="text-slate-900 dark:text-white font-black">
                {filteredUsers.length}
              </span>{" "}
              of {users.length}
            </div>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={loading}
              className="p-2.5 sm:p-3 rounded-2xl bg-white/85 dark:bg-zinc-900/85 backdrop-blur-md border border-slate-200 dark:border-zinc-700 text-slate-600 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors shadow-xs cursor-pointer disabled:opacity-50"
              title="Refresh user directory"
            >
              <svg
                className={`w-4 h-4 sm:w-5 sm:h-5 ${loading ? "animate-spin text-violet-500" : ""}`}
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
          </div>
        </div>

        {/* Interactive KPI Cards Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5 sm:gap-4 mb-7">
          {[
            {
              key: "all",
              type: "role",
              title: "Total Users",
              value: kpiStats.total,
              sub: "Registered accounts",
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
              key: "seeker",
              type: "role",
              title: "Job Seekers",
              value: kpiStats.seeker,
              sub: "Candidate accounts",
              iconBg: "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400",
              ring: "ring-emerald-500/40 border-emerald-400/70",
              icon: (
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                  <circle cx="12" cy="7" r="4" />
                </svg>
              ),
            },
            {
              key: "employer",
              type: "role",
              title: "Employers",
              value: kpiStats.employer,
              sub: "Hiring companies",
              iconBg: "bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400",
              ring: "ring-indigo-500/40 border-indigo-400/70",
              icon: (
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect width="20" height="14" x="2" y="7" rx="2" />
                  <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                </svg>
              ),
            },
            {
              key: "admin",
              type: "role",
              title: "Admins",
              value: kpiStats.admin,
              sub: "Platform moderators",
              iconBg: "bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400",
              ring: "ring-violet-500/40 border-violet-400/70",
              icon: (
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
              ),
            },
            {
              key: "paid",
              type: "plan",
              title: "Paid Tiers",
              value: kpiStats.paid,
              sub: "Pro & VIP Premium",
              iconBg: "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400",
              ring: "ring-amber-500/40 border-amber-400/70",
              icon: (
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
                </svg>
              ),
            },
          ].map((card) => {
            const isActive =
              card.type === "plan"
                ? planFilter === "paid"
                : roleFilter === card.key && planFilter !== "paid";

            const handleCardClick = () => {
              if (card.type === "plan") {
                setPlanFilter((prev) => (prev === "paid" ? "all" : "paid"));
                setRoleFilter("all");
              } else {
                setPlanFilter("all");
                setRoleFilter((prev) =>
                  prev === card.key && card.key !== "all" ? "all" : card.key
                );
              }
            };

            return (
              <button
                key={card.key}
                type="button"
                onClick={handleCardClick}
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

        {/* Controls Bar */}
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
                placeholder="Search users by name, email, company, or ID..."
                className="w-full pl-10 pr-8 py-2.5 rounded-2xl bg-slate-50/90 dark:bg-zinc-800/80 border border-slate-200/80 dark:border-zinc-700/80 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-violet-500 transition-all"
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
              {/* Plan Filter */}
              <div className="relative flex-1 sm:flex-initial sm:min-w-[160px]">
                <select
                  aria-label="Filter by plan"
                  value={planFilter}
                  onChange={(e) => setPlanFilter(e.target.value)}
                  className="w-full appearance-none pl-3.5 pr-8 py-2.5 rounded-2xl bg-slate-50/90 dark:bg-zinc-800/80 border border-slate-200/80 dark:border-zinc-700/80 text-xs sm:text-sm font-bold text-slate-700 dark:text-zinc-200 outline-none focus:border-violet-500 cursor-pointer"
                >
                  <option value="all">All Plans</option>
                  <option value="paid">Paid (Pro + VIP)</option>
                  <option value="premium">VIP Premium</option>
                  <option value="pro">Pro Member</option>
                  <option value="normal">Normal Free</option>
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
              <div className="relative flex-1 sm:flex-initial sm:min-w-[170px]">
                <select
                  aria-label="Sort users"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="w-full appearance-none pl-3.5 pr-8 py-2.5 rounded-2xl bg-slate-50/90 dark:bg-zinc-800/80 border border-slate-200/80 dark:border-zinc-700/80 text-xs sm:text-sm font-bold text-slate-700 dark:text-zinc-200 outline-none focus:border-violet-500 cursor-pointer"
                >
                  <option value="newest">Sort: Newest Joined</option>
                  <option value="oldest">Sort: Oldest Joined</option>
                  <option value="name">Sort: Name (A–Z)</option>
                  <option value="role">Sort: Role</option>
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
            </div>
          </div>

          {/* Role Filter Pills */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {ROLE_TABS.map((tab) => {
              const active = roleFilter === tab.id;
              const count = tab.id === "all" ? kpiStats.total : kpiStats[tab.id] ?? 0;

              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setRoleFilter(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer border ${
                    active
                      ? "bg-gradient-to-r from-violet-600 to-indigo-600 text-white border-transparent shadow-sm shadow-violet-500/25"
                      : "bg-slate-50 dark:bg-zinc-800/70 text-slate-600 dark:text-zinc-300 border-slate-200/80 dark:border-zinc-700/80 hover:bg-slate-100 dark:hover:bg-zinc-800"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 rounded-full text-[10px] font-black ${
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

        {/* Users List Container */}
        <div className="rounded-3xl bg-white/85 dark:bg-zinc-900/85 backdrop-blur-xl border border-slate-200/80 dark:border-zinc-800 shadow-sm overflow-hidden">
          {loading ? (
            /* Skeleton Loader */
            <div className="p-5 sm:p-6 space-y-4">
              {[1, 2, 3, 4, 5].map((row) => (
                <div
                  key={row}
                  className="p-4 rounded-2xl border border-slate-100 dark:border-zinc-800 animate-pulse flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-2xl bg-slate-200 dark:bg-zinc-800 shrink-0" />
                    <div className="space-y-2">
                      <div className="w-40 h-4 rounded-md bg-slate-200 dark:bg-zinc-800" />
                      <div className="w-56 h-3 rounded-md bg-slate-200 dark:bg-zinc-800" />
                    </div>
                  </div>
                  <div className="hidden sm:flex items-center gap-3">
                    <div className="w-24 h-8 rounded-xl bg-slate-200 dark:bg-zinc-800" />
                    <div className="w-20 h-8 rounded-xl bg-slate-200 dark:bg-zinc-800" />
                  </div>
                </div>
              ))}
            </div>
          ) : filteredUsers.length === 0 ? (
            /* Empty State */
            <div className="py-16 px-6 text-center">
              <div className="w-16 h-16 rounded-3xl bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center mx-auto mb-4 border border-violet-200/70 dark:border-violet-800/70">
                <svg className="w-8 h-8" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">
                No matching users found
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 max-w-sm mx-auto mt-1 mb-5">
                Try clearing your search input or resetting the role and plan filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery("");
                  setRoleFilter("all");
                  setPlanFilter("all");
                }}
                className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-zinc-800 text-xs font-bold text-violet-600 dark:text-violet-400 hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors cursor-pointer"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              {/* Desktop & Tablet Responsive Table */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200/80 dark:border-zinc-800 bg-slate-50/75 dark:bg-zinc-800/40 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400">
                      <th scope="col" className="py-4 px-6">User</th>
                      <th scope="col" className="py-4 px-4">Role</th>
                      <th scope="col" className="py-4 px-4">Plan</th>
                      <th scope="col" className="py-4 px-4">Activity</th>
                      <th scope="col" className="py-4 px-4">Joined</th>
                      <th scope="col" className="py-4 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/70 text-sm">
                    {filteredUsers.map((userItem) => {
                      const uId = userItem._id || userItem.id;
                      const role = (userItem.role || "seeker").toLowerCase();
                      const roleInfo = ROLE_META[role] || ROLE_META.seeker;
                      const plan = (userItem.plan || "normal").toLowerCase();
                      const planInfo = PLAN_META[plan] || PLAN_META.normal;
                      const isSelf = isSelfUser(userItem);
                      const isBusy = !!updatingIds[uId];

                      return (
                        <tr
                          key={uId}
                          className="hover:bg-violet-50/30 dark:hover:bg-zinc-800/40 transition-colors group"
                        >
                          {/* User Info */}
                          <td className="py-4 px-6">
                            <div className="flex items-center gap-3.5 min-w-0">
                              <button
                                type="button"
                                onClick={() => openUserModal(userItem)}
                                className="shrink-0 cursor-pointer focus:outline-none"
                                title="Inspect user details"
                              >
                                {userItem.image ? (
                                  /* eslint-disable-next-line @next/next/no-img-element */
                                  <img
                                    src={userItem.image}
                                    alt={userItem.name}
                                    className="w-11 h-11 rounded-2xl object-cover ring-2 ring-slate-200 dark:ring-zinc-700 group-hover:scale-105 transition-transform"
                                  />
                                ) : (
                                  <div
                                    className={`w-11 h-11 rounded-2xl bg-gradient-to-tr ${roleInfo.avatarGradient} flex items-center justify-center text-white font-black text-sm shadow-xs group-hover:scale-105 transition-transform`}
                                  >
                                    {getInitials(userItem.name, userItem.email)}
                                  </div>
                                )}
                              </button>

                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => openUserModal(userItem)}
                                    className="font-bold text-slate-900 dark:text-white hover:text-violet-600 dark:hover:text-violet-400 transition-colors truncate max-w-[200px] cursor-pointer text-left"
                                  >
                                    {userItem.name}
                                  </button>
                                  {isSelf && (
                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-violet-100 dark:bg-violet-950/80 text-violet-700 dark:text-violet-300 border border-violet-200 dark:border-violet-800">
                                      You
                                    </span>
                                  )}
                                </div>
                                <div className="text-xs text-slate-500 dark:text-zinc-400 truncate max-w-[240px]">
                                  {userItem.email}
                                </div>
                                {userItem.companyName && (
                                  <div className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 truncate max-w-[220px] mt-0.5">
                                    🏢 {userItem.companyName}
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>

                          {/* Role Selector */}
                          <td className="py-4 px-4">
                            <div className="inline-flex items-center gap-2">
                              <div className="relative">
                                <select
                                  aria-label={`Role for ${userItem.name || userItem.email}`}
                                  value={role}
                                  disabled={isBusy || isSelf}
                                  onChange={(e) => handleQuickRoleChange(userItem, e.target.value)}
                                  className={`appearance-none pl-3 pr-7 py-1.5 rounded-xl text-xs font-bold border outline-none transition-all ${
                                    isSelf
                                      ? "opacity-75 cursor-not-allowed"
                                      : "cursor-pointer hover:brightness-95"
                                  } ${roleInfo.badge}`}
                                >
                                  <option value="seeker">Job Seeker</option>
                                  <option value="employer">Employer</option>
                                  <option value="admin">Admin</option>
                                </select>
                                <svg
                                  className="w-3.5 h-3.5 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 opacity-70"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="2.5"
                                >
                                  <path d="m6 9 6 6 6-6" />
                                </svg>
                              </div>
                              {isBusy && (
                                <span className="w-3.5 h-3.5 rounded-full border-2 border-violet-500 border-t-transparent animate-spin" />
                              )}
                            </div>
                          </td>

                          {/* Plan Badge */}
                          <td className="py-4 px-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${planInfo.badge}`}
                            >
                              {planInfo.icon && <span>{planInfo.icon}</span>}
                              <span>{planInfo.label}</span>
                            </span>
                          </td>

                          {/* Activity Summary */}
                          <td className="py-4 px-4 text-xs text-slate-600 dark:text-zinc-300">
                            {role === "employer" ? (
                              <span className="font-semibold">
                                {userItem.jobsCount || 0}{" "}
                                {userItem.jobsCount === 1 ? "job" : "jobs"} posted
                              </span>
                            ) : (
                              <span className="font-semibold">
                                {userItem.applicationsCount || 0}{" "}
                                {userItem.applicationsCount === 1 ? "app" : "apps"}
                              </span>
                            )}
                          </td>

                          {/* Joined Date */}
                          <td className="py-4 px-4 text-xs text-slate-500 dark:text-zinc-400 whitespace-nowrap">
                            {formatDisplayDate(userItem.createdAt)}
                          </td>

                          {/* Actions */}
                          <td className="py-4 px-6 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openUserModal(userItem)}
                                className="p-2 rounded-xl text-slate-500 dark:text-zinc-400 hover:text-violet-600 dark:hover:text-violet-400 hover:bg-violet-50 dark:hover:bg-violet-950/50 transition-colors cursor-pointer"
                                title="Inspect & Edit User"
                              >
                                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                                  <circle cx="12" cy="12" r="3" />
                                </svg>
                              </button>

                              <button
                                type="button"
                                disabled={isSelf}
                                onClick={() => setDeleteTarget(userItem)}
                                className="p-2 rounded-xl text-slate-500 dark:text-zinc-400 hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                                title={
                                  isSelf
                                    ? "Cannot delete your own account"
                                    : "Delete User"
                                }
                              >
                                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <polyline points="3 6 5 6 21 6" />
                                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                </svg>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card View */}
              <div className="md:hidden divide-y divide-slate-100 dark:divide-zinc-800/80">
                {filteredUsers.map((userItem) => {
                  const uId = userItem._id || userItem.id;
                  const role = (userItem.role || "seeker").toLowerCase();
                  const roleInfo = ROLE_META[role] || ROLE_META.seeker;
                  const plan = (userItem.plan || "normal").toLowerCase();
                  const planInfo = PLAN_META[plan] || PLAN_META.normal;
                  const isSelf = isSelfUser(userItem);
                  const isBusy = !!updatingIds[uId];

                  return (
                    <div key={uId} className="p-4 space-y-3.5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          {userItem.image ? (
                            /* eslint-disable-next-line @next/next/no-img-element */
                            <img
                              src={userItem.image}
                              alt={userItem.name}
                              className="w-11 h-11 rounded-2xl object-cover ring-2 ring-slate-200 dark:ring-zinc-700 shrink-0"
                            />
                          ) : (
                            <div
                              className={`w-11 h-11 rounded-2xl bg-gradient-to-tr ${roleInfo.avatarGradient} flex items-center justify-center text-white font-black text-sm shrink-0`}
                            >
                              {getInitials(userItem.name, userItem.email)}
                            </div>
                          )}

                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openUserModal(userItem)}
                                className="font-bold text-sm text-slate-900 dark:text-white truncate text-left"
                              >
                                {userItem.name}
                              </button>
                              {isSelf && (
                                <span className="px-1.5 py-0.5 rounded-full text-[9px] font-black bg-violet-100 dark:bg-violet-950/80 text-violet-700 dark:text-violet-300">
                                  You
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-zinc-400 truncate">
                              {userItem.email}
                            </p>
                          </div>
                        </div>

                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${planInfo.badge}`}
                        >
                          {planInfo.icon && <span>{planInfo.icon}</span>}
                          <span>{planInfo.label}</span>
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-zinc-400">
                        <span>Joined {formatDisplayDate(userItem.createdAt)}</span>
                        <span>
                          {role === "employer"
                            ? `${userItem.jobsCount || 0} jobs posted`
                            : `${userItem.applicationsCount || 0} applications`}
                        </span>
                      </div>

                      <div className="flex items-center gap-2 pt-1">
                        <div className="relative flex-1">
                          <select
                            aria-label={`Role for ${userItem.name || userItem.email}`}
                            value={role}
                            disabled={isBusy || isSelf}
                            onChange={(e) => handleQuickRoleChange(userItem, e.target.value)}
                            className={`w-full appearance-none pl-3 pr-7 py-2 rounded-xl text-xs font-bold border outline-none ${
                              isSelf ? "opacity-75 cursor-not-allowed" : "cursor-pointer"
                            } ${roleInfo.badge}`}
                          >
                            <option value="seeker">Job Seeker</option>
                            <option value="employer">Employer</option>
                            <option value="admin">Admin</option>
                          </select>
                          <svg
                            className="w-3.5 h-3.5 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 opacity-70"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                          >
                            <path d="m6 9 6 6 6-6" />
                          </svg>
                        </div>

                        <button
                          type="button"
                          onClick={() => openUserModal(userItem)}
                          className="px-3 py-2 rounded-xl text-xs font-bold bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200 border border-slate-200/80 dark:border-zinc-700/80"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => setDeleteTarget(userItem)}
                          className="p-2 rounded-xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 border border-rose-200/80 dark:border-rose-800/70 disabled:opacity-35"
                          aria-label={`Delete ${userItem.name || userItem.email}`}
                        >
                          <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                          </svg>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>

      {/* ======================================================== */}
      {/* USER INSPECTOR & EDIT MODAL */}
      {/* ======================================================== */}
      {selectedUser && (() => {
        const roleInfo = ROLE_META[(selectedUser.role || "seeker").toLowerCase()] || ROLE_META.seeker;
        const planInfo = PLAN_META[(selectedUser.plan || "normal").toLowerCase()] || PLAN_META.normal;
        const isSelf = isSelfUser(selectedUser);

        return (
          <div
            role="dialog"
            aria-modal="true"
            className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-md animate-in fade-in duration-200"
            onClick={() => {
              if (!savingDetails) setSelectedUser(null);
            }}
          >
            <div
              className="relative w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xl p-6 sm:p-8 animate-in zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close Button */}
              <button
                type="button"
                disabled={savingDetails}
                onClick={() => setSelectedUser(null)}
                aria-label="Close modal"
                className="absolute top-5 right-5 p-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-zinc-800 dark:hover:bg-zinc-700 text-slate-500 dark:text-zinc-300 transition-colors cursor-pointer disabled:opacity-50"
              >
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M18 6 6 18" />
                  <path d="m6 6 12 12" />
                </svg>
              </button>

              {/* Profile Header */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-4 pb-5 border-b border-slate-100 dark:border-zinc-800 pr-10">
                {selectedUser.image ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={selectedUser.image}
                    alt={selectedUser.name}
                    className="w-16 h-16 rounded-2xl object-cover ring-2 ring-violet-500/30 shrink-0"
                  />
                ) : (
                  <div
                    className={`w-16 h-16 rounded-2xl bg-gradient-to-tr ${roleInfo.avatarGradient} text-white font-black text-xl flex items-center justify-center shadow-md shrink-0`}
                  >
                    {getInitials(selectedUser.name, selectedUser.email)}
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${roleInfo.badge}`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${roleInfo.dot}`} />
                      <span>{roleInfo.label}</span>
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${planInfo.badge}`}
                    >
                      {planInfo.icon && <span>{planInfo.icon}</span>}
                      <span>{planInfo.label}</span>
                    </span>
                    {isSelf && (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-violet-100 dark:bg-violet-950/80 text-violet-700 dark:text-violet-300">
                        Active Admin
                      </span>
                    )}
                  </div>

                  <h2 className="text-xl font-black text-slate-900 dark:text-white truncate">
                    {selectedUser.name}
                  </h2>

                  <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500 dark:text-zinc-400">
                    <span className="truncate">{selectedUser.email}</span>
                    {selectedUser.email && (
                      <button
                        type="button"
                        onClick={() => handleCopyEmail(selectedUser.email)}
                        className="px-2 py-0.5 rounded-lg bg-slate-100 dark:bg-zinc-800 hover:bg-slate-200 dark:hover:bg-zinc-700 text-[11px] font-bold text-slate-600 dark:text-zinc-300 cursor-pointer"
                      >
                        {copiedEmail ? "✓ Copied" : "Copy"}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Account Stats Snapshot */}
              <div className="grid grid-cols-3 gap-3 py-4 border-b border-slate-100 dark:border-zinc-800 text-center">
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Jobs Posted
                  </span>
                  <p className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                    {selectedUser.jobsCount || 0}
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Applications
                  </span>
                  <p className="text-lg font-black text-slate-900 dark:text-white mt-0.5">
                    {selectedUser.applicationsCount || 0}
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-slate-50 dark:bg-zinc-800/50 border border-slate-100 dark:border-zinc-800">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Joined
                  </span>
                  <p className="text-xs font-extrabold text-slate-800 dark:text-zinc-200 mt-1.5">
                    {formatDisplayDate(selectedUser.createdAt)}
                  </p>
                </div>
              </div>

              {/* Role & Plan Editor Form */}
              <form onSubmit={handleSaveUserDetails} className="pt-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="modal-user-role"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5"
                    >
                      Account Role
                    </label>
                    <select
                      id="modal-user-role"
                      value={editRole}
                      disabled={isSelf || savingDetails}
                      onChange={(e) => setEditRole(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700 text-xs sm:text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-violet-500 disabled:opacity-60"
                    >
                      <option value="seeker">Job Seeker</option>
                      <option value="employer">Employer</option>
                      <option value="admin">Administrator</option>
                    </select>
                    {isSelf && (
                      <p className="text-[11px] text-violet-600 dark:text-violet-400 mt-1">
                        Your own admin role is locked for safety.
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="modal-user-plan"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5"
                    >
                      Membership Plan
                    </label>
                    <select
                      id="modal-user-plan"
                      value={editPlan}
                      disabled={savingDetails}
                      onChange={(e) => setEditPlan(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700 text-xs sm:text-sm font-bold text-slate-900 dark:text-white outline-none focus:border-violet-500"
                    >
                      <option value="normal">Normal (Free)</option>
                      <option value="pro">Pro Member</option>
                      <option value="premium">VIP Premium</option>
                    </select>
                  </div>
                </div>

                {editRole === "employer" && (
                  <div>
                    <label
                      htmlFor="modal-company-name"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5"
                    >
                      Company Name
                    </label>
                    <input
                      id="modal-company-name"
                      type="text"
                      value={editCompanyName}
                      disabled={savingDetails}
                      onChange={(e) => setEditCompanyName(e.target.value)}
                      placeholder="e.g. Acme Tech Inc."
                      className="w-full px-3.5 py-2.5 rounded-2xl bg-slate-50 dark:bg-zinc-800/80 border border-slate-200 dark:border-zinc-700 text-xs sm:text-sm font-semibold text-slate-900 dark:text-white placeholder-slate-400 outline-none focus:border-violet-500"
                    />
                  </div>
                )}

                <div className="pt-3 flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={isSelf || savingDetails}
                    onClick={() => setDeleteTarget(selectedUser)}
                    className="px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 dark:hover:bg-rose-900/60 text-rose-600 dark:text-rose-400 border border-rose-200/80 dark:border-rose-800/70 text-xs font-bold transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Delete Account
                  </button>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={savingDetails}
                      onClick={() => setSelectedUser(null)}
                      className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs font-bold text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingDetails}
                      className="flex-1 sm:flex-initial px-5 py-2.5 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 hover:from-violet-500 hover:to-blue-500 text-white text-xs font-bold shadow-md shadow-violet-500/25 transition-all cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
                    >
                      {savingDetails && (
                        <span className="w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                      )}
                      <span>{savingDetails ? "Saving..." : "Save Changes"}</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* ======================================================== */}
      {/* DELETE USER CONFIRMATION DIALOG */}
      {/* ======================================================== */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-user-dialog-title"
          className="fixed inset-0 z-[125] flex items-center justify-center p-4 sm:p-6 bg-slate-950/65 backdrop-blur-md animate-in fade-in duration-200"
          onClick={() => {
            if (!isDeleting) setDeleteTarget(null);
          }}
        >
          <div
            className="relative w-full max-w-md rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-2xl p-6 sm:p-8 animate-in zoom-in-95 duration-200 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="absolute -top-16 -right-16 w-40 h-40 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="flex items-start justify-between gap-4 mb-5">
              <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 border border-rose-200/80 dark:border-rose-900/60 flex items-center justify-center shrink-0">
                <svg className="w-6 h-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <polyline points="3 6 5 6 21 6" />
                  <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  <line x1="10" y1="11" x2="10" y2="17" />
                  <line x1="14" y1="11" x2="14" y2="17" />
                </svg>
              </div>

              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                aria-label="Close delete dialog"
                className="p-2 rounded-2xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-50"
              >
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            </div>

            <div className="mb-5">
              <h3
                id="delete-user-dialog-title"
                className="text-xl font-black text-slate-900 dark:text-white tracking-tight"
              >
                Delete User Account?
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 dark:text-zinc-400 mt-1.5 leading-relaxed">
                This will permanently delete this user and revoke all active login sessions.
              </p>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 dark:bg-zinc-800/60 border border-slate-200/80 dark:border-zinc-700/80 mb-5 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-rose-500 to-red-600 flex items-center justify-center text-white font-black text-sm shrink-0">
                {getInitials(deleteTarget.name, deleteTarget.email)}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {deleteTarget.name}
                </p>
                <p className="text-xs text-slate-500 dark:text-zinc-400 truncate">
                  {deleteTarget.email} • {(deleteTarget.role || "seeker").toUpperCase()}
                </p>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setDeleteTarget(null)}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl border border-slate-200 dark:border-zinc-700 text-xs sm:text-sm font-bold text-slate-700 dark:text-zinc-300 hover:bg-slate-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs sm:text-sm font-bold shadow-md shadow-rose-600/25 transition-all cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {isDeleting && (
                  <span className="w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                )}
                <span>{isDeleting ? "Deleting..." : "Delete Permanently"}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
