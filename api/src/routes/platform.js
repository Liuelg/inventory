import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import process from "node:process";
import rateLimit from "express-rate-limit";
import Company from "../models/Company.js";
import PlatformOwner from "../models/PlatformOwner.js";
import { ownerMiddleware } from "../middleware/auth.js";
import { createCompany } from "../services/companies.js";

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: "Too many attempts, please try again later." },
});

const text = (value) => (typeof value === "string" ? value.trim() : "");

const present = (company) => ({
  id: String(company._id),
  name: company.name,
  code: company.code,
  isActive: company.isActive,
  isMain: company.isMain,
  createdAt: company.createdAt,
});

const handle = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: "Another company already uses this code" });
    }
    if (err.name === "ValidationError") {
      return res.status(400).json({ message: Object.values(err.errors)[0].message });
    }
    if (err.name === "CastError") {
      return res.status(400).json({ message: "Invalid company" });
    }
    console.error("[platform]", err);
    res.status(500).json({ message: "Something went wrong on the server" });
  }
};

router.post("/login", loginLimiter, handle(async (req, res) => {
  const email = text(req.body.email).toLowerCase();
  const password = typeof req.body.password === "string" ? req.body.password : "";
  const owner = email ? await PlatformOwner.findOne({ email }) : null;
  if (!owner || !(await bcrypt.compare(password, owner.password))) {
    return res.status(401).json({ message: "Invalid email or password" });
  }
  const token = jwt.sign({ sub: String(owner._id), scope: "platform" }, process.env.JWT_SECRET, {
    expiresIn: "12h",
  });
  res.json({ token });
}));

router.use(ownerMiddleware);

router.get("/companies", handle(async (_req, res) => {
  const companies = await Company.find().sort({ isMain: -1, name: 1 });
  res.json(companies.map(present));
}));

router.post("/companies", handle(async (req, res) => {
  const admin = {
    name: text(req.body.adminName),
    email: text(req.body.adminEmail),
    password: typeof req.body.adminPassword === "string" ? req.body.adminPassword : "",
  };
  if (!admin.name) return res.status(400).json({ message: "Enter the admin's name" });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(admin.email)) {
    return res.status(400).json({ message: "Enter a valid admin email" });
  }
  if (admin.password.length < 8) {
    return res.status(400).json({ message: "The admin password needs at least 8 characters" });
  }
  const company = await createCompany({ name: text(req.body.name), code: text(req.body.code), admin });
  res.status(201).json(present(company));
}));

router.patch("/companies/:id", handle(async (req, res) => {
  const company = await Company.findById(req.params.id);
  if (!company) return res.status(404).json({ message: "Company not found" });
  if (req.body.name !== undefined) company.name = text(req.body.name);
  if (req.body.code !== undefined) company.code = text(req.body.code);
  if (typeof req.body.isActive === "boolean") company.isActive = req.body.isActive;
  await company.save();
  res.json(present(company));
}));

export default router;
