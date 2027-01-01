import { useState } from "react"
import { PageHeader, Stats } from "@/components/erp"
import { formatMoment } from "@/lib/erp-format"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Skeleton } from "@/components/ui/skeleton"
import { Button } from "@/components/ui/button"
import { ReportFilters } from "../components/ReportFilters"
import { ReportSummaryCards } from "../components/ReportSummaryCards"
import { ReportBreakdownTable } from "../components/ReportBreakdownTable"
import { ReportTransactionsTable } from "../components/ReportTransactionsTable"
import { useReport } from "../hooks"
import { generateReportExcel, lastDay } from "../utils"
import type { ReportParams, ReportType } from "../types"
import { FileSpreadsheet } from "lucide-react"
import { t } from "@/lib/i18n"

const TITLES: Record<ReportType, string> = {
  sales: t("Sales"),
  goodIns: t("Stock in"),
  stockouts: t("Stockouts"),
  remaining: t("Remaining products"),
}

export function ReportsPage() {
  const [params, setParams] = useState<ReportParams | null>(null)
  const { data, isLoading, isFetching } = useReport(params)
  const report = data?.data

  const handleGenerate = (newParams: ReportParams) => {
    setParams(newParams)
  }

  const loading = isLoading || isFetching

  return (
    <div className="page-grid gap-y-5">
      <PageHeader
        title={t("Reports")}
        description={t(
          "Sales, stock in, stockouts and remaining products for a date range"
        )}
      />

      <ReportFilters onGenerate={handleGenerate} isLoading={loading} />

      {report ? (
        <div className="page-row items-end gap-y-3">
          <div className="@2xl:col-span-8">
            <h2 className="text-base font-medium">{TITLES[report.type]}</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {report.type === "remaining"
                ? t("As of {0}", formatMoment(report.start))
                : [
                    ...new Set([
                      formatMoment(report.start),
                      formatMoment(lastDay(report.end).toISOString()),
                    ]),
                  ].join(" to ")}
            </p>
          </div>
          <Button
            variant="outline"
            className="justify-self-start @2xl:col-span-4 @2xl:justify-self-end"
            onClick={() => generateReportExcel(report)}
          >
            <FileSpreadsheet data-icon="inline-start" />
            {t("Export to Excel")}
          </Button>
        </div>
      ) : null}

      {loading && params ? (
        <div className="page-row gap-y-5">
          <Stats
            loading
            items={[t("Records"), t("Items"), t("Total value")].map(
              (label) => ({
                label,
                value: "",
              })
            )}
          />
          <Skeleton className="h-64 w-full rounded-xl" />
        </div>
      ) : report ? (
        <div className="page-row gap-y-5">
          <ReportSummaryCards
            summary={report.summary}
            currency={report.currency}
          />
          {report.type === "sales" ? (
            <Tabs defaultValue="product" className="gap-4">
              <TabsList className="group-data-horizontal/tabs:h-10">
                <TabsTrigger value="product" className="px-3">
                  {t("By product")}
                </TabsTrigger>
                <TabsTrigger value="transaction" className="px-3">
                  {t("By transaction")}
                </TabsTrigger>
              </TabsList>
              <TabsContent value="product">
                <ReportBreakdownTable
                  data={report.breakdown}
                  currency={report.currency}
                />
              </TabsContent>
              <TabsContent value="transaction">
                <ReportTransactionsTable
                  data={report.transactions}
                  currency={report.currency}
                />
              </TabsContent>
            </Tabs>
          ) : (
            <ReportBreakdownTable
              data={report.breakdown}
              currency={report.currency}
            />
          )}
        </div>
      ) : null}

      {!params && !loading ? (
        <div className="py-16 text-center">
          <h2 className="text-base font-medium">{t("No report yet")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("Choose what to report on and the dates, then generate it")}
          </p>
        </div>
      ) : null}
    </div>
  )
}
