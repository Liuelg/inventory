import { t } from "@/lib/i18n"
import { formatDate } from "@/lib/date"
import { useCallback, useState } from "react"
import { PageHeader } from "@/components/PageHeader"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { ReportFilters } from "../components/ReportFilters"
import { ReportSummaryCards } from "../components/ReportSummaryCards"
import { ReportBreakdownTable } from "../components/ReportBreakdownTable"
import { ReportTransactionsTable } from "../components/ReportTransactionsTable"
import { useIsMobile } from "@/hooks/use-mobile"
import { useReport } from "../hooks"
import { generateReportExcel } from "../utils"
import type { ReportParams } from "../types"
import { FileSpreadsheet } from "lucide-react"

const REPORT_TITLES: Record<string, string> = {
  sales: t("Sales"),
  goodIns: t("Stock in"),
  stockouts: t("Stockouts"),
  remaining: t("Remaining products"),
}

/** "2026-12-27", read as a local day */
function formatLocalDay(value?: string) {
  if (!value) return ""
  return formatDate(`${value}T00:00:00`, {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

export function ReportsPage() {
  const [params, setParams] = useState<ReportParams | null>(null)
  const { data, isLoading, isFetching } = useReport(params)
  const report = data?.data

  const handleGenerate = (newParams: ReportParams) => {
    setParams(newParams)
  }

  const loading = isLoading || isFetching
  const isMobile = useIsMobile()
  // On a phone the form fills the screen, so bring the result into view
  const scrollToReport = useCallback(
    (element: HTMLDivElement | null) => {
      if (isMobile) element?.scrollIntoView({ behavior: "smooth" })
    },
    [isMobile]
  )

  return (
    <div className="flex w-full flex-col gap-4">
      <PageHeader
        title={t("Reports")}
        description={t(
          "Sales, stock in, stockouts and remaining products for a date range"
        )}
      />

      <ReportFilters onGenerate={handleGenerate} isLoading={loading} />

      {report && (
        <div
          ref={scrollToReport}
          className="flex scroll-mt-4 items-center justify-between gap-3"
        >
          <h2 className="text-base font-medium">
            {REPORT_TITLES[report.type]}
            <span className="block text-sm font-normal text-muted-foreground">
              {report.type === "remaining"
                ? t("As of {0}", formatLocalDay(params?.endDate))
                : params?.startDate === params?.endDate
                  ? formatLocalDay(params?.startDate)
                  : `${formatLocalDay(params?.startDate)} – ${formatLocalDay(params?.endDate)}`}
            </span>
          </h2>
          <Button
            variant="outline"
            size="sm"
            onClick={() => generateReportExcel(report)}
          >
            <FileSpreadsheet className="mr-2 h-4 w-4" />
            {t("Export to Excel")}
          </Button>
        </div>
      )}

      {loading && params ? (
        <div className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
          <Skeleton className="h-64 w-full" />
        </div>
      ) : report ? (
        <div className="flex flex-col gap-4">
          <ReportSummaryCards
            summary={report.summary}
            currency={report.currency}
          />

          <div>
            {report.type === "remaining" ? (
              <ReportBreakdownTable
                data={report.breakdown}
                currency={report.currency}
              />
            ) : (
              <Tabs defaultValue="product">
                <TabsList>
                  <TabsTrigger value="product">{t("By product")}</TabsTrigger>
                  {report.type === "sales" && (
                    <TabsTrigger value="transaction">
                      {t("By sale")}
                    </TabsTrigger>
                  )}
                </TabsList>
                <TabsContent value="product" className="pt-2">
                  <ReportBreakdownTable
                    data={report.breakdown}
                    currency={report.currency}
                  />
                </TabsContent>

                {report.type === "sales" && (
                  <TabsContent value="transaction" className="pt-2">
                    <ReportTransactionsTable
                      data={report.transactions}
                      currency={report.currency}
                    />
                  </TabsContent>
                )}
              </Tabs>
            )}
          </div>
        </div>
      ) : null}

      {!params && !loading && (
        <p className="rounded-xl border border-dashed border-input px-6 py-10 text-center text-sm text-muted-foreground">
          {t("Your report appears here")}
        </p>
      )}
    </div>
  )
}
