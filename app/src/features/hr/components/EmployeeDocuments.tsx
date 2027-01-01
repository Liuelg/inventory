import { useRef, useState } from "react"
import { Download, FileText, Upload } from "lucide-react"
import { ConfirmDialog, ErrorText, PANEL } from "@/components/erp"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { formatDay } from "@/lib/erp-format"
import { showDone } from "@/lib/notice"
import { hrApi } from "../api"
import {
  DOCUMENT_ACCEPT,
  DOCUMENT_HINT,
  downloadDocument,
  fileSize,
  openDocument,
  uploadDocuments,
} from "../documents"
import { useEmployeeDocuments, useRefreshHr } from "../hooks"
import type { EmployeeDocument } from "../types"
import { t } from "@/lib/i18n"

export function EmployeeDocuments({ employeeId }: { employeeId: string }) {
  const { data: documents, error: loadError } = useEmployeeDocuments(employeeId)
  const refresh = useRefreshHr()
  const input = useRef<HTMLInputElement>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [removing, setRemoving] = useState<EmployeeDocument | null>(null)

  async function upload(files: File[]) {
    if (files.length === 0) return
    setError(null)
    setIsUploading(true)
    try {
      await uploadDocuments(employeeId, files)
      showDone()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      // Also after a refusal: the files before it were saved
      await refresh()
      setIsUploading(false)
    }
  }

  function run(action: Promise<unknown>) {
    setError(null)
    action.catch((err: Error) => setError(err.message))
  }

  return (
    <section className={cn(PANEL, "page-row")}>
      <div className="flex items-center justify-between gap-4 px-5 py-4">
        <div className="min-w-0">
          <h2 className="text-base font-medium">{t("Contract documents")}</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {DOCUMENT_HINT}
          </p>
        </div>
        <input
          ref={input}
          type="file"
          multiple
          hidden
          aria-label={t("Contract documents to upload")}
          accept={DOCUMENT_ACCEPT}
          onChange={(e) => {
            const files = [...(e.target.files ?? [])]
            // So the same file can be chosen again after a refusal
            e.target.value = ""
            void upload(files)
          }}
        />
        <Button
          size="sm"
          variant="outline"
          pending={isUploading}
          onClick={() => input.current?.click()}
        >
          {isUploading ? null : <Upload data-icon="inline-start" />}
          {isUploading ? t("Uploading…") : t("Upload")}
        </Button>
      </div>
      {error || loadError ? (
        <div className="px-5 pb-4">
          <ErrorText>{error ?? loadError?.message}</ErrorText>
        </div>
      ) : null}
      {!documents ? (
        loadError ? null : (
          <Skeleton className="mx-5 mb-5 h-10" />
        )
      ) : documents.length === 0 ? (
        <p className="px-5 pb-5 text-sm text-muted-foreground">
          {t("No signed contract here yet")}
        </p>
      ) : (
        <ul className="page-row divide-y divide-border border-t border-border">
          {documents.map((document) => (
            <li
              key={document._id}
              className="page-row items-center px-5 py-3 text-sm"
            >
              <div className="col-span-7 flex items-center gap-3 @2xl:col-span-9">
                <FileText
                  aria-hidden
                  className="size-5 shrink-0 text-muted-foreground"
                  strokeWidth={1.5}
                />
                <div className="min-w-0 flex-1">
                  <button
                    type="button"
                    className="max-w-full rounded-sm text-left font-medium break-words outline-none hover:underline hover:underline-offset-3 focus-visible:ring-2 focus-visible:ring-ring"
                    onClick={() => run(openDocument(employeeId, document))}
                  >
                    {document.name}
                  </button>
                  <p className="mt-0.5 flex flex-wrap gap-x-3 text-xs text-muted-foreground">
                    <span>{fileSize(document.size)}</span>
                    <span>
                      {t(
                        "Added {0}{1}",
                        formatDay(document.createdAt.slice(0, 10)),
                        document.uploadedBy ? ` by ${document.uploadedBy}` : ""
                      )}
                    </span>
                  </p>
                </div>
              </div>
              <div className="col-span-5 flex items-center justify-end gap-3 @2xl:col-span-3">
                <Button
                  size="icon-sm"
                  variant="ghost"
                  title={t("Download")}
                  aria-label={t("Download {0}", document.name)}
                  onClick={() => run(downloadDocument(employeeId, document))}
                >
                  <Download />
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setRemoving(document)}
                >
                  {t("Delete")}
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {removing ? (
        <ConfirmDialog
          title={t("Delete this document?")}
          description={t("{0} is removed for good.", removing.name)}
          confirmLabel={t("Delete")}
          destructive
          onConfirm={async () => {
            await hrApi.deleteDocument(employeeId, removing._id)
            await refresh()
          }}
          onClose={() => setRemoving(null)}
        />
      ) : null}
    </section>
  )
}
