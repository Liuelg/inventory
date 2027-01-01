import multer from "multer";
import fs from "fs";
import path from "path";
import { DEMO_MODE } from "../demo/config.js";
import { keepCompany } from "../tenancy/context.js";
import { MAX_DOCUMENT_MB } from "../services/documents.js";

const productsDir = "uploads/products";
const salesDir = "uploads/sales";
fs.mkdirSync(productsDir, { recursive: true });
fs.mkdirSync(salesDir, { recursive: true });

const fileFilter = (_req, file, cb) => {
  // Anyone can sign in to the demo, and these folders are public: the picture
  // is left out, the sale itself is saved
  if (DEMO_MODE) return cb(null, false);
  if (file.mimetype.startsWith("image/")) cb(null, true);
  else cb(new Error("Only image files are allowed"), false);
};

function createStorage(uploadDir) {
  return multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, uploadDir),
    filename: (_req, file, cb) => {
      const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      const ext = path.extname(file.originalname);
      cb(null, `${unique}${ext}`);
    },
  });
}

export const uploadProductImage = keepCompany(multer({
  storage: createStorage(productsDir),
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 },
}).single("image"));

const MAX_SALE_ITEMS = 20;

export const uploadSaleImages = keepCompany(multer({
  storage: createStorage(salesDir),
  fileFilter,
  limits: { fileSize: 2 * 1024 * 1024 },
}).fields(
  Array.from({ length: MAX_SALE_ITEMS }, (_, i) => ({
    name: `image_${i}`,
    maxCount: 1,
  }))
));

const documentUpload = keepCompany(multer({
  // Only in memory: contracts must never reach the public uploads folder
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_DOCUMENT_MB * 1024 * 1024, files: 1 },
}).single("file"));

/** One document in the field "file", as req.file.buffer. */
export function uploadDocument(req, res, next) {
  documentUpload(req, res, (err) => {
    if (!err) return next();
    const message = err.code === "LIMIT_FILE_SIZE"
      ? `The file is larger than ${MAX_DOCUMENT_MB} MB`
      : "The file could not be read. Try again.";
    res.status(400).json({ message });
  });
}

/**
 * Deletes an uploaded image, given its saved path or its /uploads/... URL.
 * The path can come from a request and the server is shared, so only files
 * directly inside the given upload folder are ever removed.
 */
function deleteUpload(uploadDir, imagePath) {
  if (typeof imagePath !== "string" || !imagePath) return;
  const fullPath = path.resolve(imagePath.replace(/^[/\\]+(?=uploads[/\\])/, ""));
  if (path.dirname(fullPath) !== path.resolve(uploadDir)) return;
  fs.promises.unlink(fullPath).catch((err) => {
    if (err.code !== "ENOENT") console.error("Failed to delete image:", err);
  });
}

export const deleteProductImage = (imagePath) => deleteUpload(productsDir, imagePath);
export const deleteSaleImage = (imagePath) => deleteUpload(salesDir, imagePath);
