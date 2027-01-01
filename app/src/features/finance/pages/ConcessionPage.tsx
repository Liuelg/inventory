import { useState, type FormEvent } from "react"
import { FileDown } from "lucide-react"
import { ErrorText, Field, PageHeader, PANEL } from "@/components/erp"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { formatPeriod, money, today } from "@/lib/erp-format"
import { saveFile } from "@/lib/native"
import { showDone } from "@/lib/notice"
import { cn } from "@/lib/utils"
import { financeApi } from "../api"
import templateUrl from "../assets/concession-and-mag.docx?url"
import { nextMonth, workOutConcession } from "../concession"
import { fillConcessionDocument } from "../concession-document"
import { useConcession, useRefreshFinance } from "../hooks"
import type { ConcessionDraft, ConcessionReport } from "../types"
import { t } from "@/lib/i18n"

const WORD =
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
const HALF = "@2xl:col-span-6 @5xl:col-span-3"
const AMOUNT = { type: "number", min: "0", step: "0.01", required: true }
const PERCENT = { ...AMOUNT, max: "100" }

function lastMonth() {
  const [year, month] = today().split("-").map(Number)
  return new Date(Date.UTC(year, month - 2)).toISOString().slice(0, 7)
}

async function downloadDocument(report: ConcessionReport) {
  const response = await fetch(templateUrl)
  if (!response.ok) throw new Error(t("The document couldn't be loaded"))
  const template = new Uint8Array(await response.arrayBuffer())
  const file = fillConcessionDocument(template, report)
  await saveFile(
    new Blob([file as Uint8Array<ArrayBuffer>], { type: WORD }),
    `Concession and MAG ${formatPeriod(report.month)}.docx`
  )
}

function Results({ report }: { report: ConcessionReport }) {
  const sums = workOutConcession(report)
  const sales = formatPeriod(report.month)
  const paid = formatPeriod(nextMonth(report.month))
  const rows: { label: string; value: number; note?: string; sum?: boolean }[] =
    [
      { label: t("Total sales before VAT"), value: report.salesBeforeVat },
      { label: t("{0}% concession", report.concessionRate), value: sums.share },
      { label: t("Less MAG {0}", sales), value: report.mag },
      {
        label: t("Less {0}% incentive discount", report.discountRate),
        value: sums.discount,
        note: t(
          "On what is above the MAG by more than {0}",
          money(sums.discountFrom)
        ),
      },
      { label: t("Concession before VAT"), value: sums.concession },
      { label: t("{0}% VAT", report.vatRate), value: sums.concessionVat },
      {
        label: t("Total concession {0}", sales),
        value: sums.concessionTotal,
        sum: true,
      },
      { label: t("MAG {0}", paid), value: report.mag },
      { label: t("{0}% VAT", report.vatRate), value: sums.magVat },
      { label: t("Total MAG {0}", paid), value: sums.magTotal, sum: true },
    ]
  return (
    <section className={cn(PANEL, "p-5 @5xl:col-span-6")}>
      <h2 className="text-base font-medium">{t("To pay in {0}", paid)}</h2>
      <p className="mt-1 text-[28px] leading-tight font-medium tabular-nums">
        {money(sums.total)}{" "}
        <span className="text-sm font-normal text-muted-foreground">
          {t("birr")}
        </span>
      </p>
      <dl className="mt-4 text-sm">
        {rows.map(({ label, value, note, sum }, index) => (
          <div
            key={index}
            className={cn(
              "flex items-baseline justify-between gap-4 border-t border-border py-2.5",
              sum && "font-medium"
            )}
          >
            <dt>
              {label}
              {note ? (
                <span className="block text-xs text-muted-foreground">
                  {note}
                </span>
              ) : null}
            </dt>
            <dd className="tabular-nums">{money(value)}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

function ConcessionForm({ draft }: { draft: ConcessionDraft }) {
  const refresh = useRefreshFinance()
  const text = (value?: string | number) => String(value ?? "")
  const [values, setValues] = useState({
    businessName: text(draft.businessName),
    machineNumber: text(draft.machineNumber),
    // Empty even for a saved month, whose figures come back with a button
    salesUsd: "",
    salesWithVat: "",
    mag: text(draft.mag),
    concessionRate: text(draft.concessionRate),
    discountRate: text(draft.discountRate),
    vatRate: text(draft.vatRate),
  })
  // Worked out from the sales with VAT until something else is typed
  const [typedBeforeVat, setTypedBeforeVat] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isPending, setIsPending] = useState(false)

  const beforeVat =
    typedBeforeVat ??
    (values.salesWithVat
      ? (
          Number(values.salesWithVat) /
          (1 + Number(values.vatRate) / 100)
        ).toFixed(2)
      : "")
  const report: ConcessionReport = {
    month: draft.month,
    businessName: values.businessName.trim(),
    machineNumber: values.machineNumber.trim(),
    salesUsd: Number(values.salesUsd),
    salesWithVat: Number(values.salesWithVat),
    salesBeforeVat: Number(beforeVat),
    mag: Number(values.mag),
    concessionRate: Number(values.concessionRate),
    discountRate: Number(values.discountRate),
    vatRate: Number(values.vatRate),
  }

  const field = (key: keyof typeof values) => ({
    value: values[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setValues((prev) => ({ ...prev, [key]: e.target.value })),
  })

  function setSales(from?: ConcessionDraft) {
    setValues((prev) => ({
      ...prev,
      salesUsd: text(from?.salesUsd),
      salesWithVat: text(from?.salesWithVat),
    }))
    setTypedBeforeVat(from ? text(from.salesBeforeVat) : null)
  }

  const isEmpty = !values.salesUsd && !values.salesWithVat && !typedBeforeVat

  async function save(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setIsPending(true)
    try {
      await financeApi.saveConcession(report)
      await downloadDocument(report)
      showDone()
      setSales()
      await refresh()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setIsPending(false)
    }
  }

  return (
    <form onSubmit={save} className="page-row items-start gap-y-4">
      <div className="page-row gap-y-4 @5xl:col-span-6">
        <section className={cn(PANEL, "page-row gap-y-4 p-5")}>
          <h2 className="text-base font-medium">
            {t("Sales of {0}", formatPeriod(draft.month))}
          </h2>
          {draft.saved && isEmpty ? (
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
              {t("This month is already saved. Saving again replaces it.")}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSales(draft)}
              >
                {t("Open saved figures")}
              </Button>
            </div>
          ) : null}
          <Field
            label={t("Total in USD")}
            className={HALF}
            {...AMOUNT}
            step="0.001"
            {...field("salesUsd")}
          />
          <Field
            label={t("Total in birr with VAT")}
            className={HALF}
            {...AMOUNT}
            {...field("salesWithVat")}
          />
          <Field
            label={t("Total in birr before VAT")}
            {...AMOUNT}
            hint={t(
              "Worked out for you. Change it if the machine's total differs."
            )}
            value={beforeVat}
            onChange={(e) => setTypedBeforeVat(e.target.value || null)}
          />
        </section>
        <section className={cn(PANEL, "page-row gap-y-4 p-5")}>
          <h2 className="text-base font-medium">
            {t("Kept for the next months")}
          </h2>
          <Field
            label={t("Name on the document")}
            className={HALF}
            required
            maxLength={100}
            {...field("businessName")}
          />
          <Field
            label={t("Machine number")}
            className={HALF}
            required
            maxLength={40}
            {...field("machineNumber")}
          />
          <Field
            label={t("Monthly guaranteed amount (MAG)")}
            {...AMOUNT}
            {...field("mag")}
          />
          <Field
            label={t("Concession (%)")}
            className="col-span-4 content-end @5xl:col-span-2"
            {...PERCENT}
            {...field("concessionRate")}
          />
          <Field
            label={t("Discount (%)")}
            className="col-span-4 content-end @5xl:col-span-2"
            {...PERCENT}
            {...field("discountRate")}
          />
          <Field
            label={t("VAT (%)")}
            className="col-span-4 content-end @5xl:col-span-2"
            {...PERCENT}
            {...field("vatRate")}
          />
        </section>
      </div>
      {beforeVat ? (
        <Results report={report} />
      ) : (
        <section className={cn(PANEL, "p-5 @5xl:col-span-6")}>
          <h2 className="text-base font-medium">
            {t("To pay in {0}", formatPeriod(nextMonth(draft.month)))}
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("Fill in the sales to see the amount")}
          </p>
        </section>
      )}
      <ErrorText>{error}</ErrorText>
      <Button type="submit" className="justify-self-start" pending={isPending}>
        <FileDown data-icon="inline-start" />
        {isPending ? t("Saving…") : t("Save and download Word")}
      </Button>
    </form>
  )
}

export function ConcessionPage() {
  const [month, setMonth] = useState(lastMonth)
  const { data: draft, error } = useConcession(month)
  return (
    <div className="page-grid gap-y-5">
      <PageHeader
        title={t("Concession and MAG")}
        description={t(
          "The monthly payment to the airport, as a Word document"
        )}
      >
        <Field
          label={t("Month of the sales")}
          type="month"
          required
          value={month}
          onChange={(e) => setMonth(e.target.value)}
        />
      </PageHeader>
      <ErrorText>{error?.message}</ErrorText>
      {draft ? (
        <ConcessionForm key={draft.month} draft={draft} />
      ) : error || !month ? null : (
        <Skeleton className="h-64" />
      )}
    </div>
  )
}
