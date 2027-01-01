import type { ReactNode } from "react"
import { Link, Outlet } from "react-router-dom"

import { ThemeSwitch } from "@/components/ThemeSwitch.tsx"
import { isNative } from "@/lib/native"
import { APP_NAME, IS_DEMO } from "@/lib/demo.ts"
import { t } from "@/lib/i18n"

export type AuthLayoutProps = {
  children?: ReactNode
}

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="horizon h-svh bg-background">
      {/* The page itself never scrolls, so a short window needs this */}
      <div className="h-full overflow-y-auto">
        <div className="page-grid mx-auto min-h-full w-full max-w-[1200px] grid-rows-[auto_1fr] gap-y-10 px-4 pt-[calc(var(--safe-top)+1.25rem)] pb-10 sm:px-8 sm:pt-8 lg:pb-[clamp(1.5rem,calc(100svh-34rem),8rem)]">
          <div className="flex items-center justify-between gap-4">
            <Link
              to="/"
              className="flex items-center gap-3 rounded-lg text-foreground transition-colors hover:text-foreground/80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {/* The boxes icon belongs to the phone app; the website keeps its own */}
              {isNative ? (
                <img src="/ims.svg" alt="" className="size-8" />
              ) : (
                <span
                  aria-hidden
                  className="flex size-8 items-center justify-center rounded-lg bg-brand text-sm font-medium text-brand-foreground"
                >
                  {APP_NAME.trim().charAt(0).toUpperCase()}
                </span>
              )}
              <span className="text-[17px] font-medium">
                {APP_NAME}
                {IS_DEMO ? (
                  <span className="text-muted-foreground"> {t("· Demo")}</span>
                ) : null}
              </span>
            </Link>
            {isNative ? null : <ThemeSwitch />}
          </div>
          {children ?? <Outlet />}
        </div>
      </div>
    </div>
  )
}

/** One step of signing in: what it is about, and beside it what to fill in. */
export function AuthStep({
  title,
  note,
  children,
}: {
  title: string
  note?: ReactNode
  children: ReactNode
}) {
  return (
    <main className="stagger page-row content-start items-center gap-y-7 sm:content-center">
      <div className="flex flex-col items-start gap-3 sm:col-span-8 sm:col-start-3 lg:col-span-6 lg:col-start-1">
        <h1 className="text-4xl leading-[1.08] text-balance break-words sm:text-5xl lg:text-6xl">
          {title}
        </h1>
        {note ? (
          <div className="flex max-w-[44ch] flex-col items-start gap-2 text-base text-subtle-foreground">
            {note}
          </div>
        ) : null}
      </div>
      <div className="rounded-xl border bg-card panel p-5 panel-raised sm:col-span-8 sm:col-start-3 sm:p-6 lg:col-span-5 lg:col-start-8">
        {children}
      </div>
    </main>
  )
}
