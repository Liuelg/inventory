import { GoodInTable } from "../components/GoodInTable"

export function GoodInPage() {
  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex w-full flex-col sm:flex-row items-start justify-between gap-4">
        <div>
          <h1 className="text-[28px] leading-tight font-medium">Stock in</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Review and accept stock sent from the warehouse
          </p>
        </div>
      </div>
      <GoodInTable />
    </div>
  )
}
