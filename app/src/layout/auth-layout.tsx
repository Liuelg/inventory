import type { ReactNode } from "react"
import { Link, Outlet } from "react-router-dom"

import { isNative } from "@/lib/native"
import { APP_NAME, IS_DEMO } from "@/lib/demo.ts"

export type AuthLayoutProps = {
  children?: ReactNode
}

export function AuthLayout({ children }: AuthLayoutProps) {
  return (
    <div className="horizon flex min-h-svh flex-col bg-background">
      <div className="page-grid mx-auto w-full max-w-[1440px] flex-1 content-center gap-y-8 p-4 md:p-8">
        <Link
          to="/"
          className="flex items-center gap-3 justify-self-center rounded-lg text-foreground transition-colors hover:text-foreground/80 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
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
              <span className="text-muted-foreground"> · Demo</span>
            ) : null}
          </span>
        </Link>
        <div className="stagger sm:col-span-8 sm:col-start-3 lg:col-span-6 lg:col-start-4 xl:col-span-4 xl:col-start-5">
          {children ?? <Outlet />}
        </div>
      </div>
    </div>
  )
}
