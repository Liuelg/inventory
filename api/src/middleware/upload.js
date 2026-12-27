import multer from "multer";
import fs from "fs";
import path from "path";
import { keepCompany } from "../tenancy/context.js";

const productsDir = "uploads/products";
const salesDir = "uploads/sales";
fs.mkdirSync(productsDir, { recursive: true });
fs.mkdirSync(salesDir, { recursive: true });

const fileFilter = (_req, file, cb) => {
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
