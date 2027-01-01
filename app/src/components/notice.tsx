import { useEffect, useSyncExternalStore } from "react"
import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { closeNotice, currentNotice, onNotice } from "@/lib/notice"
import { t } from "@/lib/i18n"

const DONE_SHOWN_FOR = 1800

export function NoticeArea() {
  const notice = useSyncExternalStore(onNotice, currentNotice)

  useEffect(() => {
    if (notice?.kind !== "done") return
    const timer = setTimeout(() => closeNotice(notice.id), DONE_SHOWN_FOR)
    return () => clearTimeout(timer)
  }, [notice])

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-20 z-60 flex justify-center px-4 md:bottom-6">
      <div role="status">
        {notice?.kind === "done" ? (
          <p
            key={notice.id}
            className="done-notice flex h-10 items-center gap-2 rounded-lg bg-foreground px-4 text-sm font-medium text-background"
          >
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              className="size-4"
              fill="none"
              stroke="currentColor"
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path
                className="done-tick"
                pathLength={1}
                d="M4 12.5l5 5L20 6.5"
              />
            </svg>
            {t("Done")}
          </p>
        ) : null}
      </div>
      <div role="alert" className="min-w-0">
        {notice?.kind === "refused" ? (
          <div
            key={notice.id}
            className="refused-notice pointer-events-auto flex max-w-md items-start gap-3 rounded-xl border border-destructive/50 bg-popover py-3 pr-2 pl-4 text-popover-foreground shadow-md"
          >
            <div className="min-w-0 py-1">
              <p className="text-sm font-medium text-destructive">
                {notice.title}
              </p>
              <p className="mt-0.5 text-sm break-words">{notice.reason}</p>
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label={t("Close")}
              onClick={() => closeNotice(notice.id)}
            >
              <X />
            </Button>
          </div>
        ) : null}
      </div>
    </div>
  )
}
