import { t } from "@/lib/i18n"
import { checkFileSize, MAX_FILE_MB, openFile } from "@/lib/files"
import { saveFile } from "@/lib/native"
import { hrApi } from "./api"
import type { EmployeeDocument } from "./types"

export const DOCUMENT_HINT = t(
  "PDF, Word, JPG or PNG, up to {0} MB",
  MAX_FILE_MB
)
export const DOCUMENT_ACCEPT = ".pdf,.doc,.docx,.jpg,.jpeg,.png"

/** One after the other, so a refused file says which one it was. */
export async function uploadDocuments(employeeId: string, files: File[]) {
  for (const file of files) {
    try {
      checkFileSize(file)
      await hrApi.uploadDocument(employeeId, file)
    } catch (err) {
      throw new Error(`${file.name}: ${(err as Error).message}`)
    }
  }
}

export const openDocument = (employeeId: string, document: EmployeeDocument) =>
  openFile(() => hrApi.document(employeeId, document._id), document)

export async function downloadDocument(
  employeeId: string,
  { _id, name }: EmployeeDocument
) {
  await saveFile(await hrApi.document(employeeId, _id), name)
}

export const fileSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`
