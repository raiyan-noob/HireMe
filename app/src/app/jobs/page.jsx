import React, { Suspense } from "react";
import { db } from "@/lib/auth";
import JobsFeed from "./JobsFeed";

async function JobsContent({ searchParamsPromise }) {
  const search = await searchParamsPromise;
  const queryObj = search || {};

  let jobs = [];
  try {
    const mongoQuery = {};
    if (queryObj.email) mongoQuery.employerEmail = queryObj.email;
    if (queryObj.category && queryObj.category !== "All") {
      mongoQuery.category = queryObj.category;
    }
    const wp = queryObj.workplaceType || queryObj.workplace;
    if (wp && wp !== "All") {
      mongoQuery.workplaceType = { $regex: new RegExp(`^${wp}$`, "i") };
    }
    if (queryObj.employmentType && queryObj.employmentType !== "All") {
      mongoQuery.employmentType = queryObj.employmentType;
    }
    const searchTerm = queryObj.search || queryObj.title || queryObj.q;
    if (searchTerm) {
      mongoQuery.$or = [
        { jobTitle: { $regex: searchTerm, $options: "i" } },
        { companyName: { $regex: searchTerm, $options: "i" } },
        { skills: { $regex: searchTerm, $options: "i" } },
        { location: { $regex: searchTerm, $options: "i" } },
        { category: { $regex: searchTerm, $options: "i" } },
      ];
    }

    const rawJobs = await db
      .collection("jobs")
      .find(mongoQuery)
      .sort({ createdAt: -1 })
      .toArray();

    jobs = rawJobs.map((j) => ({
      ...j,
      _id: j._id ? j._id.toString() : undefined,
    }));
  } catch (error) {
    console.warn("Jobs fetch failed:", error?.message);
  }

  return <JobsFeed initialJobs={jobs} initialQuery={queryObj} />;
}

export default function JobPage({ searchParams }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-50 dark:bg-zinc-950" />}>
      <JobsContent searchParamsPromise={searchParams} />
    </Suspense>
  );
}
