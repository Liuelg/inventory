import jwt from "jsonwebtoken";
import process from "node:process";
import Company from "../models/Company.js";
import PlatformOwner from "../models/PlatformOwner.js";
import { runInCompany } from "../tenancy/context.js";

function readToken(req) {
  const authHeader = req.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
  if (!token || !process.env.JWT_SECRET) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
}

/** Staff of a company. Everything after this runs on that company's data. */
export async function authMiddleware(req, res, next) {
  const decoded = readToken(req);
  // Tokens from before there were companies don't name one: sign in again
  if (!decoded?.sub || !decoded.company) {
    return res.status(401).json({ message: "Please sign in again" });
  }
  let company;
  try {
    company = await Company.findOne({ _id: decoded.company, isActive: true }).lean();
  } catch (err) {
    return res.status(503).json({ message: err.message });
  }
  if (!company) {
    return res.status(401).json({ message: "This company's account is not active" });
  }
  req.user = decoded;
  req.company = company;
  runInCompany(company, () => next());
}

/** The platform owner, who manages companies but has no access to their data. */
export async function ownerMiddleware(req, res, next) {
  const decoded = readToken(req);
  if (decoded?.scope !== "platform") {
    return res.status(401).json({ message: "Please sign in as the owner" });
  }
  try {
    if (!(await PlatformOwner.exists({ _id: decoded.sub }))) {
      return res.status(401).json({ message: "Please sign in as the owner" });
    }
  } catch (err) {
    return res.status(503).json({ message: err.message });
  }
  next();
}
