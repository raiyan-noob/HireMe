import React, { Suspense } from "react";
import { connection } from "next/server";
import { db } from "@/lib/auth";
import CompanyDirectory from "./CompanyDirectory";

export const metadata = {
  title: "Verified Companies - HireMe",
  description: "Explore hiring companies, open roles, and employer profiles on HireMe.",
};

async function CompanyDirectoryData() {
  await connection();
  let companies = [];
  let totalOpenJobs = 0;

  try {
    const [rawJobs, employerUsers] = await Promise.all([
      db.collection("jobs").find({}).sort({ createdAt: -1 }).toArray(),
      db
        .collection("user")
        .find(
          { role: "employer" },
          {
            projection: {
              _id: 0,
              companyName: 1,
              name: 1,
              industry: 1,
              location: 1,
              companySize: 1,
              website: 1,
              bio: 1,
              headline: 1,
            },
          }
        )
        .toArray(),
    ]);

    totalOpenJobs = rawJobs.length;
    const companyMap = new Map();

    const ensureEntry = (rawName) => {
      const displayName = (rawName || "").trim();
      if (!displayName) return null;
      const key = displayName.toLowerCase();
      if (!companyMap.has(key)) {
        companyMap.set(key, {
          name: displayName,
          industry: "",
          location: "",
          companySize: "",
          website: "",
          bio: "",
          openRoles: 0,
          hasRemote: false,
          hasFeatured: false,
          categories: new Set(),
          workplaces: new Set(),
          sampleJobs: [],
        });
      }
      return companyMap.get(key);
    };

    employerUsers.forEach((emp) => {
      const name = (emp.companyName || emp.name || "").trim();
      const entry = ensureEntry(name);
      if (!entry) return;
      if (emp.industry) entry.industry = emp.industry;
      if (emp.location) entry.location = emp.location;
      if (emp.companySize) entry.companySize = emp.companySize;
      if (emp.website) entry.website = emp.website;
      if (emp.bio || emp.headline) entry.bio = emp.bio || emp.headline;
    });

    rawJobs.forEach((job) => {
      const entry = ensureEntry(job.companyName || "Hiring Partner");
      if (!entry) return;

      entry.openRoles += 1;
      if (!entry.location && job.location) entry.location = job.location;
      if (!entry.industry && job.category) entry.industry = job.category;
      if (job.category) entry.categories.add(job.category);
      if (job.workplaceType) {
        entry.workplaces.add(job.workplaceType);
        if (String(job.workplaceType).toLowerCase().includes("remote")) {
          entry.hasRemote = true;
        }
      }
      if (job.featured) entry.hasFeatured = true;

      if (entry.sampleJobs.length < 6) {
        entry.sampleJobs.push({
          _id: job._id ? job._id.toString() : undefined,
          jobTitle: job.jobTitle || "Open Position",
          location: job.location || "Flexible",
          workplaceType: job.workplaceType || "Remote",
          employmentType: job.employmentType || "Full-time",
          minSalary: job.minSalary || null,
          maxSalary: job.maxSalary || null,
          currency: job.currency || "USD",
        });
      }
    });

    companies = Array.from(companyMap.values()).map((c) => ({
      name: c.name,
      industry: c.industry || "General",
      location: c.location || "Global",
      companySize: c.companySize || "",
      website: c.website || "",
      bio: c.bio || "",
      openRoles: c.openRoles,
      hasRemote: c.hasRemote,
      hasFeatured: c.hasFeatured,
      categories: Array.from(c.categories),
      workplaces: Array.from(c.workplaces),
      sampleJobs: c.sampleJobs,
    }));
  } catch (err) {
    console.warn("Failed to load companies directory:", err?.message);
  }

  return (
    <CompanyDirectory
      initialCompanies={companies}
      totalOpenJobs={totalOpenJobs}
    />
  );
}

export default function CompanyPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-zinc-950">
          <div className="w-9 h-9 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
        </div>
      }
    >
      <CompanyDirectoryData />
    </Suspense>
  );
}
