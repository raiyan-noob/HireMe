import { ObjectId } from "mongodb";

let usersCol = null;
let sessionsCol = null;
let fallbackSessionsCol = null;

export const setAuthCollections = ({ users, sessions, fallbackSessions = null }) => {
  usersCol = users;
  sessionsCol = sessions;
  fallbackSessionsCol = fallbackSessions;
};

export const verifyToken = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith("Bearer ")
      ? authHeader.slice(7).trim()
      : authHeader?.trim();

    if (!token || token === "undefined" || token === "null") {
      return res.status(401).json({ status: 401, message: "Unauthorized" });
    }

    if (!sessionsCol || !usersCol) {
      return res.status(500).json({ status: 500, message: "Auth collections not initialized" });
    }

    let session = await sessionsCol.findOne({ token });
    if (!session && fallbackSessionsCol) {
      session = await fallbackSessionsCol.findOne({ token });
    }
    if (!session) {
      return res.status(401).json({ status: 401, message: "Unauthorized" });
    }

    if (session.expiresAt && new Date(session.expiresAt) < new Date()) {
      return res.status(401).json({ status: 401, message: "Session expired" });
    }

    const userId = session.userId;
    if (!userId) {
      return res.status(401).json({ status: 401, message: "Unauthorized" });
    }

    const userQuery = ObjectId.isValid(userId)
      ? { $or: [{ _id: new ObjectId(userId) }, { _id: userId }, { id: String(userId) }] }
      : { $or: [{ _id: userId }, { id: String(userId) }] };

    const user = await usersCol.findOne(userQuery, { projection: { password: 0 } });
    if (!user) {
      return res.status(401).json({ status: 401, message: "Unauthorized" });
    }

    req.user = user;
    req.token = token;
    next();
  } catch (error) {
    console.error("Token verification error:", error);
    return res.status(401).json({ status: 401, message: "Unauthorized" });
  }
};

export default verifyToken;
