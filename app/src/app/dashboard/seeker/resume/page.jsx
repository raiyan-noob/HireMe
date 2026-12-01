"use client";

import React, { useEffect, useRef, useState } from "react";
import { useSession } from "@/lib/auth-client";
import { getMyProfile, updateMyProfile } from "@/lib/actions/users";

export default function SeekerResumePage() {
  const { data: session, isPending: sessionLoading } = useSession();
  const user = session?.user;
  const fileRef = useRef(null);

  const [isFetching, setIsFetching] = useState(true);
  const [saving, setSaving] = useState(false);
  const loading = sessionLoading || (!!user?.email && isFetching);
  const [toast, setToast] = useState(null);

  const [resumeFileName, setResumeFileName] = useState("");
  const [headline, setHeadline] = useState("");
  const [resumeSummary, setResumeSummary] = useState("");
  const [experience, setExperience] = useState("");
  const [education, setEducation] = useState("");
  const [skillsText, setSkillsText] = useState("");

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
        setHeadline(p?.headline || "");
        setResumeSummary(p?.resumeSummary || p?.bio || "");
        setExperience(p?.experience || "");
        setEducation(p?.education || "");
        setResumeFileName(p?.resumeFileName || "");
        setSkillsText(Array.isArray(p?.skills) ? p.skills.join(", ") : "");
        setIsFetching(false);
      })
      .catch(() => {
        if (active) setIsFetching(false);
      });

    return () => {
      active = false;
    };
  }, [user?.email]);

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setResumeFileName(file.name);
    showToast(`Selected "${file.name}" — click Save Resume Profile to store reference.`);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const skills = skillsText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      await updateMyProfile({
        headline,
        resumeSummary,
        experience,
        education,
        resumeFileName,
        skills,
      });
      showToast("Resume profile saved successfully!");
    } catch (err) {
      showToast(err.message || "Failed to save resume", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-12 animate-fade-up">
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
      <div className="p-6 sm:p-7 rounded-3xl bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 text-white shadow-xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="inline-block px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-white/15 border border-white/20 mb-2">
            Resume Studio
          </span>
          <h1 className="text-2xl sm:text-3xl font-black">
            Build & Attach Your Resume
          </h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-1">
            Upload a resume file from your device and keep an instant live summary ready for recruiters.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="p-12 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 flex items-center justify-center">
          <div className="w-8 h-8 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Form Column */}
          <form
            onSubmit={handleSave}
            className="lg:col-span-7 p-6 rounded-3xl bg-white/95 dark:bg-zinc-900/90 border border-slate-200/80 dark:border-zinc-800 shadow-sm space-y-5"
          >
            {/* Device Upload Box */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-2">
                Attach Resume File (PDF / DOCX)
              </label>
              <input
                ref={fileRef}
                type="file"
                accept=".pdf,.doc,.docx"
                onChange={handleFileSelect}
                className="hidden"
              />
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-2xl bg-slate-50 dark:bg-zinc-800/70 border border-dashed border-slate-300 dark:border-zinc-700">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-blue-100 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                    📄
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-slate-800 dark:text-white truncate">
                      {resumeFileName || "No file chosen from device"}
                    </p>
                    <p className="text-[11px] text-slate-400 dark:text-zinc-500">
                      PDF, DOC, or DOCX recommended
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="px-4 py-2 rounded-xl text-xs font-bold bg-white dark:bg-zinc-700 border border-slate-200 dark:border-zinc-600 text-slate-700 dark:text-zinc-100 hover:bg-slate-100 cursor-pointer shrink-0"
                >
                  Choose File
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                Target Role / Headline
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="e.g. Senior Frontend Engineer"
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                Executive Summary
              </label>
              <textarea
                rows={3}
                value={resumeSummary}
                onChange={(e) => setResumeSummary(e.target.value)}
                placeholder="Highlight years of experience, core domain expertise, and measurable impact..."
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                Work Experience
              </label>
              <textarea
                rows={4}
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                placeholder="• Software Engineer @ Company (2022–Present) — Built scalable APIs and React apps..."
                className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm outline-none focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                  Education
                </label>
                <input
                  type="text"
                  value={education}
                  onChange={(e) => setEducation(e.target.value)}
                  placeholder="B.Sc. in Computer Science"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-zinc-400 mb-1.5">
                  Skills (Comma Separated)
                </label>
                <input
                  type="text"
                  value={skillsText}
                  onChange={(e) => setSkillsText(e.target.value)}
                  placeholder="React, Next.js, MongoDB, Node.js"
                  className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-zinc-800 border border-slate-200 dark:border-zinc-700 text-sm outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 rounded-xl text-xs sm:text-sm font-bold text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 shadow-lg shadow-blue-500/20 cursor-pointer disabled:opacity-60"
            >
              {saving ? "Saving Resume..." : "Save Resume Profile"}
            </button>
          </form>

          {/* Live Formatted Resume Preview */}
          <div className="lg:col-span-5 p-6 sm:p-7 rounded-3xl bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 shadow-lg space-y-5 h-fit">
            <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-3">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                Live Recruiter Preview
              </span>
              {resumeFileName && (
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                  📎 {resumeFileName}
                </span>
              )}
            </div>

            <div>
              <h2 className="text-xl font-black text-slate-900 dark:text-white">
                {user?.name || "Candidate Name"}
              </h2>
              <p className="text-xs font-semibold text-blue-600 dark:text-blue-400">
                {headline || "Target Role Headline"}
              </p>
              <p className="text-xs text-slate-400 dark:text-zinc-500 mt-0.5">
                {user?.email || ""}
              </p>
            </div>

            <div className="space-y-1">
              <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Summary
              </h3>
              <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
                {resumeSummary || "Your professional summary will appear here as you type."}
              </p>
            </div>

            <div className="space-y-1">
              <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Experience
              </h3>
              <p className="text-xs text-slate-600 dark:text-zinc-300 leading-relaxed whitespace-pre-line">
                {experience || "Add your recent roles and measurable achievements."}
              </p>
            </div>

            {education && (
              <div className="space-y-1">
                <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                  Education
                </h3>
                <p className="text-xs font-semibold text-slate-700 dark:text-zinc-200">
                  {education}
                </p>
              </div>
            )}

            <div className="space-y-2">
              <h3 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Skills
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {skillsText
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .map((skill, idx) => (
                    <span
                      key={`${skill}-${idx}`}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-200"
                    >
                      {skill}
                    </span>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
