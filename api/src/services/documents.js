import path from "node:path"

/** MongoDB refuses anything above 16 MB */
export const MAX_DOCUMENT_MB = 10
export const MAX_DOCUMENTS = 20

const starts = (data, ...bytes) => bytes.every((byte, i) => data[i] === byte)

const TYPES = [
  { type: "application/pdf", extensions: [".pdf"], is: (d) => d.subarray(0, 1024).includes("%PDF-") },
  { type: "image/jpeg", extensions: [".jpg", ".jpeg"], is: (d) => starts(d, 0xff, 0xd8, 0xff) },
  { type: "image/png", extensions: [".png"], is: (d) => starts(d, 0x89, 0x50, 0x4e, 0x47) },
  {
    type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    extensions: [".docx"],
    is: (d) => starts(d, 0x50, 0x4b, 0x03, 0x04) && d.includes("word/"),
  },
  { type: "application/msword", extensions: [".doc"], is: (d) => starts(d, 0xd0, 0xcf, 0x11, 0xe0) },
]

/**
 * What a file really is, from its name and its first bytes together. What the
 * browser claims is ignored. Undefined when it isn't an accepted document.
 */
export function documentType(name, data) {
  const extension = path.extname(name).toLowerCase()
  return TYPES.find((t) => t.extensions.includes(extension) && t.is(data))?.type
}

/** The name to show and save under: no folders, no control characters. */
export function documentName(original) {
  // multer reads names as latin1, which breaks Amharic
  const name = Buffer.from(String(original), "latin1").toString("utf8")
  // eslint-disable-next-line no-control-regex
  const clean = name.split(/[/\\]/).pop().replace(/[\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]/g, "").trim()
  const extension = path.extname(clean)
  return path.basename(clean, extension).slice(0, 150) + extension
}

/** Private files: never kept by anything between here and the person asking. */
export function sendDocument(res, document) {
  res.set({
    "Content-Type": document.type,
    "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(document.name)}`,
    "Cache-Control": "private, no-store",
    "X-Content-Type-Options": "nosniff",
  })
  res.end(document.data)
}
