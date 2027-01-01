import { Link } from "react-router-dom"
import { Fingerprint } from "lucide-react"
import { PageHeader, PANEL } from "@/components/erp"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { t } from "@/lib/i18n"

/** Empty until the fingerprint device is installed and can be connected. */
export function AttendancePage() {
  return (
    <div className="page-grid gap-y-5">
      <PageHeader title={t("Attendance")} />
      <section className={cn(PANEL, "page-row gap-y-5 p-6")}>
        <Fingerprint
          aria-hidden
          className="size-10 text-(--module-attendance) @2xl:col-span-2 @5xl:col-span-1"
          strokeWidth={1.25}
        />
        <div className="@2xl:col-span-10 @5xl:col-span-6">
          <h2 className="text-base font-medium">
            {t("No fingerprint device connected")}
          </h2>
          <p className="mt-1 text-sm text-subtle-foreground">
            {t(
              "Clock-ins will show here once the device is installed. Until then, enter unpaid days and overtime on the monthly payroll."
            )}
          </p>
          <Button asChild variant="outline" className="mt-4">
            <Link to="/payroll/runs">{t("Open monthly payroll")}</Link>
          </Button>
        </div>
      </section>
    </div>
  )
}
