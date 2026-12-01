import { ObjectId } from "mongodb";

let usersCol = null;
let sessionsCol = null;
let fallbackSessionsCol = null;

export const setAuthCollections = ({ users, sessions, fallbackSessions = null }) => {
  usersCol = users;
  sessionsCol = sessions;
  fallbackSessionsCol = fallbackSessions;
};

const parseSessionCookie = (cookieHeader = "") => {
  if (!cookieHeader || typeof cookieHeader !== "string") return null;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const eqIndex = part.indexOf("=");
    if (eqIndex === -1) continue;
    const name = part.slice(0, eqIndex).trim();
    if (
      name === "better-auth.session_token" ||
      name === "__Secure-better-auth.session_token"
    ) {
      try {
        const decoded = decodeURIComponent(part.slice(eqIndex + 1).trim());
        // Better Auth signed cookie format: `<token>.<signature>`
        const dotIndex = decoded.lastIndexOf(".");
        const token = (dotIndex > 0 ? decoded.slice(0, dotIndex) : decoded).trim();
        if (token && token !== "undefined" && token !== "null") {
          return token;
        }
      } catch {
        return null;
      }
    }
  }
  return null;
};

export const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const bearerToken = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : authHeader?.trim();

    const cookieToken = parseSessionCookie(req.headers.cookie);
    const token =
      bearerToken && bearerToken !== "undefined" && bearerToken !== "null"
        ? bearerToken
        : cookieToken;

    if (!token) {
      return res.status(401).json({ status: 401, error: "Unauthorized", message: "Unauthorized" });
    }

    if (!sessionsCol || !usersCol) {
      return res.status(500).json({ status: 500, message: "Auth collections not initialized" });
    }

    let session = await sessionsCol.findOne({ token });
    if (!session && fallbackSessionsCol) {
      session = await fallbackSessionsCol.findOne({ token });
    }
    if (!session) {
      return res.status(401).json({ status: 401, error: "Unauthorized", message: "Unauthorized" });
    }

    if (session.expiresAt && new Date(session.expiresAt) < new Date()) {
      return res.status(401).json({ status: 401, error: "Session expired", message: "Session expired" });
    }

    const userId = session.userId;
    if (!userId) {
      return res.status(401).json({ status: 401, error: "Unauthorized", message: "Unauthorized" });
    }

    const userQuery = ObjectId.isValid(userId)
      ? { $or: [{ _id: new ObjectId(userId) }, { _id: userId }, { id: String(userId) }] }
      : { $or: [{ _id: userId }, { id: String(userId) }] };

    const user = await usersCol.findOne(userQuery, { projection: { password: 0 } });
    if (!user) {
      return res.status(401).json({ status: 401, error: "Unauthorized", message: "Unauthorized" });
    }

    req.user = user;
    req.token = token;
    next();
  } catch (error) {
    console.error("Token verification error:", error);
    return res.status(401).json({ status: 401, error: "Unauthorized", message: "Unauthorized" });
  }
};

export const verifySeeker = (req, res, next) => {
  const role = (req.user?.role || "seeker").toLowerCase();
  if (role !== "seeker") {
    return res.status(403).json({
      status: 403,
      error: "Forbidden: Seeker access required",
      message: "Forbidden: Seeker access required",
    });
  }
  next();
};

export const verifyEmployer = (req, res, next) => {
  const role = (req.user?.role || "seeker").toLowerCase();
  if (role !== "employer") {
    return res.status(403).json({
      status: 403,
      error: "Forbidden: Employer access required",
      message: "Forbidden: Employer access required",
    });
  }
  next();
};

export const verifyAdmin = (req, res, next) => {
  const role = (req.user?.role || "seeker").toLowerCase();
  if (role !== "admin") {
    return res.status(403).json({
      status: 403,
      error: "Forbidden: Admin access required",
      message: "Forbidden: Admin access required",
    });
  }
  next();
};

export const verifyAdminOrEmployer = (req, res, next) => {
  const role = (req.user?.role || "seeker").toLowerCase();
  if (role !== "admin" && role !== "employer") {
    return res.status(403).json({
      status: 403,
      error: "Forbidden: Admin or Employer access required",
      message: "Forbidden: Admin or Employer access required",
    });
  }
  next();
};

export default verifyToken;
