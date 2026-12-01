import dns from "node:dns";

// Configure DNS to bypass local ISP SRV lookup failures (only outside Vercel)
if (!process.env.VERCEL) {
  try {
    dns.setServers(["8.8.8.8", "8.8.4.4", "1.1.1.1", "1.0.0.1"]);
    if (dns.setDefaultResultOrder) {
      dns.setDefaultResultOrder("ipv4first");
    }
  } catch (e) {
    console.warn("Could not set DNS servers:", e);
  }
}

import { auth, db } from "@/lib/auth";
import { toNextJsHandler } from "better-auth/next-js";
import { ObjectId } from "mongodb";

const handlers = toNextJsHandler(auth);

// Auto-repair orphaned OAuth accounts when user was deleted but account record remained
async function autoRepairOrphanedAccounts() {
  try {
    const accounts = await db.collection("account").find({}).toArray();
    for (const acc of accounts) {
      if (!acc.userId) continue;
      const userConditions = [{ id: acc.userId }];
      try {
        if (ObjectId.isValid(acc.userId)) {
          userConditions.push({ _id: new ObjectId(acc.userId) });
        }
      } catch {}
      try {
        userConditions.push({ _id: acc.userId });
      } catch {}

      const user = await db.collection("user").findOne({ $or: userConditions });
      if (!user) {
        console.warn(
          `[Better Auth Repair] Cleaning up orphaned account (${acc.providerId}: ${acc.accountId}) referencing non-existent user (${acc.userId})`
        );
        await db.collection("account").deleteOne({ _id: acc._id });
      }
    }
  } catch (err) {
    console.error("[Better Auth Repair] Error checking orphaned accounts:", err);
  }
}

let didRepairOnce = false;

export const GET = async (req) => {
  if (!didRepairOnce) {
    didRepairOnce = true;
    await autoRepairOrphanedAccounts();
  }
  return handlers.GET(req);
};

export const POST = async (req) => {
  return handlers.POST(req);
};
