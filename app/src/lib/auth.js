import dns from "node:dns";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { admin } from "better-auth/plugins";

// Fix querySrv ECONNREFUSED on local ISP DNS (only outside Vercel cloud containers)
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

const mongoUri =
  process.env.MONGODB_URI ||
  (process.env.DB_USERNAME && process.env.DB_PASSWORD
    ? `mongodb+srv://${process.env.DB_USERNAME}:${process.env.DB_PASSWORD}@cluster0.hffrouf.mongodb.net/`
    : "mongodb://127.0.0.1:27017");

if (!process.env.MONGODB_URI && process.env.NODE_ENV === "production") {
  console.warn("MONGODB_URI is not set in environment variables.");
}

const mongoOptions = {
  maxPoolSize: 10,
  serverSelectionTimeoutMS: 8000,
  connectTimeoutMS: 8000,
  socketTimeoutMS: 20000,
};

const globalForMongo = globalThis;
export const client =
  globalForMongo.__hiremeAuthMongoClient ||
  (globalForMongo.__hiremeAuthMongoClient = new MongoClient(mongoUri, mongoOptions));
export const db = client.db("HireMedb");

// Temporarily holds validated signup role ('seeker' | 'employer') across hooks before user creation
const pendingSignupRoles = new Map();

const prodUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : null;
const previewUrl = process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null;

export const auth = betterAuth({
  baseURL:
    process.env.BETTER_AUTH_URL ||
    prodUrl ||
    previewUrl ||
    "http://localhost:3000",
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: [
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3001",
    ...(process.env.BETTER_AUTH_URL ? [process.env.BETTER_AUTH_URL] : []),
    ...(process.env.NEXT_PUBLIC_BETTER_AUTH_URL ? [process.env.NEXT_PUBLIC_BETTER_AUTH_URL] : []),
    ...(prodUrl ? [prodUrl] : []),
    ...(previewUrl ? [previewUrl] : []),
  ],
  account: {
    accountLinking: {
      enabled: true,
      trustedProviders: ["google"],
    },
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "seeker",
      },
      companyName: {
        type: "string",
        required: false,
      },
      plan: {
        type: "string",
        required: false,
        defaultValue: "normal",
      },
      pro: {
        type: "boolean",
        required: false,
        defaultValue: false,
      },
      premium: {
        type: "boolean",
        required: false,
        defaultValue: false,
      },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email" && ctx.body && "role" in ctx.body) {
        const normalized = String(ctx.body.role || "seeker")
          .toLowerCase()
          .trim();

        if (normalized === "admin") {
          throw new APIError("FORBIDDEN", {
            message: "Admin role cannot be set during sign up or login.",
          });
        }

        const emailKey = String(ctx.body.email || "").toLowerCase().trim();
        if (emailKey) {
          pendingSignupRoles.set(
            emailKey,
            normalized === "employer" ? "employer" : "seeker"
          );
        }

        // Remove role from body so Better Auth's admin() plugin (input: false) allows seeker/employer sign up
        delete ctx.body.role;
      }
    }),
    after: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email" && ctx.body?.email) {
        pendingSignupRoles.delete(String(ctx.body.email).toLowerCase().trim());
      }
    }),
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user, ctx) => {
          if (ctx?.path?.startsWith("/admin/")) {
            return { data: user };
          }

          const emailKey = String(user.email || "").toLowerCase().trim();
          const requestedFromSignup = emailKey
            ? pendingSignupRoles.get(emailKey)
            : undefined;
          if (emailKey) pendingSignupRoles.delete(emailKey);

          const candidateRole = String(
            requestedFromSignup || user.role || "seeker"
          )
            .toLowerCase()
            .trim();

          if (candidateRole === "admin") {
            throw new APIError("FORBIDDEN", {
              message: "Admin role cannot be set during sign up or login.",
            });
          }

          return {
            data: {
              ...user,
              role: candidateRole === "employer" ? "employer" : "seeker",
            },
          };
        },
      },
    },
  },
  emailAndPassword: {
    enabled: true,
  },
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    },
  },
  plugins: [
    admin(),
  ],
  database: mongodbAdapter(db, {
    client,
  }),
});
