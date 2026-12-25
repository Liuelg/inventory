import { fetcher } from "@/lib/api-client"
import type { DailySalesRow, MonthlySalesData, StoreDailyDetail } from "./types"

export const dashboardApi = {
  dailySales: () =>
    fetcher<{ success: boolean; data: DailySalesRow[] }>("/api/dashboard/daily-sales"),

  monthlySales: () =>
    fetcher<{ success: boolean; data: MonthlySalesData }>("/api/dashboard/monthly-sales"),

  storeDaily: (storeId: string) =>
    fetcher<{ success: boolean; data: StoreDailyDetail }>(`/api/dashboard/store/${storeId}`),
}
