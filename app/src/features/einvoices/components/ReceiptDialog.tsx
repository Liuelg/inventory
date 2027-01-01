import { formatMoment } from "@/lib/erp-format"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { isNative, saveFile } from "@/lib/native"
import { useAuthSession } from "@/hooks/use-auth-session"
import { useCancelInvoice, useRetryInvoice, useSaleInvoice } from "../hooks"
import { renderReceipt } from "../receipt"
import type { EInvoice } from "../types"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { t } from "@/lib/i18n"

function Receipt({ invoice }: { invoice: EInvoice }) {
  const [receipt, setReceipt] = useState<{ blob: Blob; url: string } | null>(
    null
  )
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let url: string | undefined
    let stale = false
    renderReceipt(invoice)
      .then((blob) => {
        if (stale) return
        url = URL.createObjectURL(blob)
        setReceipt({ blob, url })
      })
      .catch((err: Error) => !stale && setError(err.message))
    return () => {
      stale = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [invoice])

  return (
    <>
      {error ? (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      ) : null}
      {receipt ? (
        <img
          src={receipt.url}
          alt={t(
            "Receipt {0}, total {1} ETB, registration number {2}",
            invoice.invoiceNumber,
            invoice.document?.totals.gross,
            invoice.irn
          )}
          className="mx-auto w-full max-w-80 rounded-md border"
        />
      ) : null}
      <Button
        disabled={!receipt}
        onClick={() => {
          if (!receipt) return
          setError(null)
          saveFile(receipt.blob, `${invoice.invoiceNumber}.png`).catch(
            (err: Error) => setError(err.message)
          )
        }}
      >
        {isNative ? t("Share receipt") : t("Download receipt")}
      </Button>
    </>
  )
}

function CancelForm({ invoice }: { invoice: EInvoice }) {
  const cancel = useCancelInvoice()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState("")

  if (!open) {
    return (
      <Button variant="outline" onClick={() => setOpen(true)}>
        {t("Cancel this invoice")}
      </Button>
    )
  }
  return (
    <form
      className="grid gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        cancel.mutate({ id: invoice._id, reason })
      }}
    >
      <Label htmlFor="cancel-reason">{t("Reason for cancelling")}</Label>
      <Input
        id="cancel-reason"
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        required
      />
      {cancel.error ? (
        <p className="text-sm text-destructive" role="alert">
          {cancel.error.message}
        </p>
      ) : null}
      <Button type="submit" variant="destructive" pending={cancel.isPending}>
        {t("Request cancellation")}
      </Button>
    </form>
  )
}

function describe(invoice: EInvoice) {
  switch (invoice.status) {
    case "pending":
    case "submitting":
      return t(
        "The sale is saved. The receipt appears here once the invoice is registered. Deadline: {0}.",
        formatMoment(invoice.dueAt, true)
      )
    case "rejected":
      return t(
        "The invoice could not be registered. Fix the problem below, then try again."
      )
    case "cancel_requested":
      return t("Cancellation requested. Waiting for approval.")
    case "cancelled":
      return t("This invoice was cancelled.")
    case "registered":
      return invoice.isTest
        ? t("Test registration. Do not give this receipt to a customer.")
        : t("Registered. The receipt is ready.")
  }
}

export function ReceiptDialog({
  saleId,
  onClose,
}: {
  saleId: string | null
  onClose: () => void
}) {
  const { data: session } = useAuthSession()
  const { data: invoice, error, isLoading } = useSaleInvoice(saleId)
  const retry = useRetryInvoice()
  const problem = retry.error?.message ?? invoice?.lastError

  return (
    <Dialog open={!!saleId} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90svh] overflow-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {invoice
              ? t("Tax invoice {0}", invoice.invoiceNumber)
              : t("Tax invoice")}
          </DialogTitle>
          <DialogDescription>
            {invoice
              ? describe(invoice)
              : isLoading
                ? t("Loading…")
                : (error?.message ?? "")}
          </DialogDescription>
        </DialogHeader>
        {invoice ? (
          <div className="flex flex-col gap-3">
            {problem ? (
              <p className="text-sm text-destructive" role="alert">
                {problem}
              </p>
            ) : null}
            {invoice.status === "registered" ? (
              <>
                <Receipt invoice={invoice} />
                {session?.role === "admin" ? (
                  <CancelForm key={invoice._id} invoice={invoice} />
                ) : null}
              </>
            ) : null}
            {invoice.status === "pending" || invoice.status === "rejected" ? (
              <Button
                disabled={retry.isPending}
                onClick={() => retry.mutate(invoice._id)}
              >
                {retry.isPending ? t("Sending…") : t("Try again now")}
              </Button>
            ) : null}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
