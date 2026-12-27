import "dotenv/config";
import express from "express";
import mongoose from "mongoose";
import './services/telegram.js';
import cors from "cors";
import { authMiddleware } from "./middleware/auth.js";
import { DEMO_MODE } from "./demo/config.js";
import { demoGuard, startDemoMode } from "./demo/index.js";

function requireEnv(name) {
  const value = process.env[name];
  if (!value) {
    console.error(`FATAL: ${name} is not set. Set it in your environment or .env file.`);
    process.exit(1);
  }
  return value;

}

requireEnv("MONGO_URI");

import userRoutes from "./routes/users.js";
import salesRoutes from "./routes/sales.js";
import productRoutes from "./routes/product.js";
import goodInRoutes from "./routes/goodIn.js";
import transferRoutes from "./routes/transfers.js";
import storeRoutes from "./routes/stores.js";
import categoryRoutes from "./routes/categories.js";
import subCategoryRoutes from "./routes/subCategories.js";
import authRoutes from "./routes/auth.js";
import dashboardRoutes from "./routes/dashboard.js";
import stockRoutes from "./routes/stock.js";
import stockoutRoutes from "./routes/stockout.js";
import reportRoutes from "./routes/reports.js";
import productGroupRoutes from "./routes/productGroups.js";
import currencyRoutes from "./routes/currency.js";
import pedsRoutes from "./routes/peds.js";
import einvoiceRoutes from "./routes/einvoices.js";
import platformRoutes from "./routes/platform.js";
import { ensureMainCompany } from "./services/companies.js";
import { startEInvoiceWorker } from "./services/einvoice/index.js";
import { getProvider } from "./services/einvoice/providers/index.js";

// Stop now rather than take sales that could never be registered
try {
  getProvider()?.assertReady();
} catch (err) {
  console.error(`FATAL: ${err.message}`);
  process.exit(1);
}

const app = express();
// Behind nginx every request comes from a private address. Trust those proxies so
// login limits count per visitor, not for all companies together.
app.set("trust proxy", ["loopback", "linklocal", "uniquelocal"]);

const corsOrigin = process.env.CORS_ORIGIN;
const corsOptions = corsOrigin
  ? { origin: corsOrigin.split(",").map((s) => s.trim()) }
  : {};
app.use(cors(corsOptions));

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));
app.use("/uploads", express.static("uploads"));
if (DEMO_MODE) app.use(demoGuard);

// Database connection

const dbURI = process.env.MONGO_URI || "mongodb://localhost:27017/inventory_db";
mongoose
  .connect(dbURI)
  .then(async () => {
    console.log("Successfully connected to MongoDB")

    // Auto-fix: ensure email index is sparse so null/undefined emails don't collide
    try {
      const db = mongoose.connection.db
      const indexes = await db.collection("users").indexes()
      const emailIdx = indexes.find((i) => i.key && i.key.email === 1)
      if (emailIdx && !emailIdx.sparse) {
        console.log("[INDEX-FIX] Dropping old non-sparse email index:", emailIdx.name)
        await db.collection("users").dropIndex(emailIdx.name)
        await db.collection("users").createIndex(
          { email: 1 },
          { unique: true, sparse: true }
        )
        console.log("[INDEX-FIX] Sparse email index created successfully")
      } else {
        console.log("[INDEX-FIX] Email index OK (sparse or missing)")
      }
    } catch (idxErr) {
      console.error("[INDEX-FIX] Failed to fix email index:", idxErr.message)
    }

    const mainCompany = await ensureMainCompany()
    console.log(`[companies] Main company: ${mainCompany.name} (code ${mainCompany.code})`)

    await startDemoMode()
    startEInvoiceWorker()
  })
  .catch((err) => console.error("Initial MongoDB connection error:", err));

mongoose.connection.on("error", (err) => {
  console.error("MongoDB runtime error:", err);
});

// Your Application Routes
app.use("/api/auth", authRoutes);
app.use("/api/platform", platformRoutes);

app.use("/api/users", authMiddleware, userRoutes);
app.use("/api/sales", authMiddleware, salesRoutes);
app.use("/api/products", authMiddleware, productRoutes);
app.use("/api/goodIns", authMiddleware, goodInRoutes);
app.use("/api/transfers", authMiddleware, transferRoutes);
app.use("/api/stores", authMiddleware, storeRoutes);
app.use("/api/categories", authMiddleware, categoryRoutes);
app.use("/api/sub-categories", authMiddleware, subCategoryRoutes);
app.use("/api/dashboard", authMiddleware, dashboardRoutes);
app.use("/api/stock", authMiddleware, stockRoutes);
app.use("/api/stockouts", authMiddleware, stockoutRoutes);
app.use("/api/reports", authMiddleware, reportRoutes);
app.use("/api/product-groups", authMiddleware, productGroupRoutes);
app.use("/api/currency-rates", authMiddleware, currencyRoutes);
app.use("/api/peds", pedsRoutes);
app.use("/api/einvoices", authMiddleware, einvoiceRoutes);

app.get("/health", (_req, res) => {
  const dbState = mongoose.connection.readyState;
  res.status(dbState === 1 ? 200 : 503).json({
    status: dbState === 1 ? "ok" : "error",
    db: dbState === 1 ? "connected" : "disconnected",
  });
});

app.use((err, req, res) => {
  console.error(err.stack);
  res.status(500).json({ message: err.message || "Something went wrong on the server" });
});

// eslint-disable-next-line no-undef
const PORT = process.env.PORT || 3000;
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server is running on port ${PORT}`);
});
