import { NextResponse } from "next/server";
import { db } from "@/lib/auth";

export async function GET() {
  const envStatus = {
    hasMongoUri: Boolean(process.env.MONGODB_URI),
    hasBetterAuthSecret: Boolean(process.env.BETTER_AUTH_SECRET),
    hasBetterAuthUrl: Boolean(process.env.BETTER_AUTH_URL),
    hasBackendUrl: Boolean(process.env.NEXT_PUBLIC_BACKEND_URL),
    hasImgbbKey: Boolean(process.env.IMGBB_API_KEY),
  };

  try {
    const [jobsCount, usersCount] = await Promise.all([
      db.collection("jobs").countDocuments({}),
      db.collection("user").countDocuments({}),
    ]);

    return NextResponse.json({
      ok: true,
      dbConnected: true,
      jobsCount,
      usersCount,
      env: envStatus,
    });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        dbConnected: false,
        error: err?.message || "Database connection failed",
        env: envStatus,
      },
      { status: 500 }
    );
  }
}
