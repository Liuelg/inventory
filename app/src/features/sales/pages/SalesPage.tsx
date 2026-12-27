import { useState, useMemo } from "react"
import { PageHeader } from "@/components/PageHeader"
import { SalesTable } from "../components/SalesTable"
import { SalesForm } from "../components/SalesForm"
import { CurrencySelector } from "../components/CurrencySelector"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ListFilter, X, Download } from "lucide-react"
import { useCurrencyRates } from "@/features/currency/hooks"
import { useSales } from "../hooks"
import { ReceiptDialog } from "@/features/einvoices/components/ReceiptDialog"
import { useProducts } from "@/features/products/hooks"
import { exportSalesToExcel } from "../utils"
import type { Sale, SaleLineItemRow } from "../types"
import type { CurrencyCode } from "@/features/currency/types"
import { t } from "@/lib/i18n"

const DEFAULT_RATES = { eur: 1, usd: 1, birr: 1, visa: 1, gbp: 1 }

function getSaleProductIds(sale: Sale): string[] {
  const ids: string[] = []
  for (const item of sale.items) {
    if (typeof item.item_id === "object" && item.item_id !== null) {
      const id = item.item_id._id
      if (id) ids.push(id)
    } else if (typeof item.item_id === "string") {
      if (item.item_id) ids.push(item.item_id)
    }
  }
  return [...new Set(ids)]
}

function getItemProductId(item: Sale["items"][number]): string | null {
  if (typeof item.item_id === "object" && item.item_id !== null) {
    return item.item_id._id || null
  }
  if (typeof item.item_id === "string") {
    return item.item_id || null
  }
  return null
}

export function SalesPage() {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Sale | null>(null)
  const [receiptSaleId, setReceiptSaleId] = useState<string | null>(null)
  const [displayCurrency, setDisplayCurrency] = useState<CurrencyCode>("usd")
  const { data: ratesData } = useCurrencyRates()

  // Filters
  const [showFilters, setShowFilters] = useState(false)
  const [salesPerson, setSalesPerson] = useState<string>("all")
  const [startDate, setStartDate] = useState<string>("")
  const [endDate, setEndDate] = useState<string>("")
  const [product, setProduct] = useState<string>("all")

  const activeFilterCount = useMemo(() => {
    let count = 0
    if (salesPerson !== "all") count++
    if (startDate) count++
    if (endDate) count++
    if (product !== "all") count++
    return count
  }, [salesPerson, startDate, endDate, product])

  const { data: sales, isLoading } = useSales()
  const { data: products } = useProducts()

  const rates = ratesData?.data?.rates ?? DEFAULT_RATES

  const salesPersons = useMemo(() => {
    if (!sales) return []
    const names = new Set<string>()
    for (const s of sales) {
      if (s.salesName) names.add(s.salesName)
    }
    return [...names].sort()
  }, [sales])

  const filteredSales = useMemo(() => {
    if (!sales) return []
    let result = [...sales]

    if (salesPerson && salesPerson !== "all") {
      result = result.filter((s) => s.salesName === salesPerson)
    }

    if (startDate) {
      const start = new Date(startDate)
      start.setHours(0, 0, 0, 0)
      result = result.filter((s) => new Date(s.date_time) >= start)
    }

    if (endDate) {
      const end = new Date(endDate)
      end.setHours(23, 59, 59, 999)
      result = result.filter((s) => new Date(s.date_time) <= end)
    }

    if (product && product !== "all") {
      result = result.filter((s) => getSaleProductIds(s).includes(product))
    }

    return result.sort((a, b) => {
      const dateDifference =
        new Date(b.date_time).getTime() - new Date(a.date_time).getTime()
      return dateDifference || b._id.localeCompare(a._id)
    })
  }, [sales, salesPerson, startDate, endDate, product])

  const lineItems: SaleLineItemRow[] | undefined = useMemo(() => {
    if (product === "all" || !product) return undefined
    const rows: SaleLineItemRow[] = []
    for (const sale of filteredSales) {
      for (let i = 0; i < sale.items.length; i++) {
        const item = sale.items[i]
        if (getItemProductId(item) === product) {
          rows.push({
            _id: `${sale._id}-${item._id ?? i}`,
            sale,
            item,
          })
        }
      }
    }
    return rows
  }, [filteredSales, product])

  const openAdd = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const openEdit = (sale: Sale) => {
    setEditing(sale)
    setFormOpen(true)
  }

  const handleExport = () => {
    if (filteredSales.length === 0) return
    const productFilter = product !== "all" ? product : undefined
    exportSalesToExcel(filteredSales, displayCurrency, rates, productFilter)
  }

  return (
    <div className="page-fill w-full min-w-0 gap-4">
      <PageHeader
        title={t("Sales")}
        description={t("Sales and invoices")}
        action={{ label: t("New sale"), onClick: openAdd }}
      >
        <div className="flex w-full items-center gap-2 md:w-auto">
          <Button
            variant="outline"
            size="sm"
            aria-expanded={showFilters}
            onClick={() => setShowFilters((v) => !v)}
            className="shrink-0"
          >
            <ListFilter strokeWidth={1.5} />
            {t("Filters")}
            {activeFilterCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-md bg-brand px-1 font-mono text-[11px] text-brand-foreground">
                {activeFilterCount}
              </span>
            )}
          </Button>
          <CurrencySelector
            value={displayCurrency}
            onChange={setDisplayCurrency}
          />
          <Button
            variant="outline"
            size="sm"
            onClick={handleExport}
            disabled={filteredSales.length === 0}
            aria-label={t("Export to Excel")}
            className="max-md:w-10 max-md:px-0"
          >
            <Download strokeWidth={1.5} />
            <span className="max-md:hidden">{t("Export")}</span>
          </Button>
        </div>
      </PageHeader>

      {showFilters && (
        <div className="grid shrink-0 grid-cols-2 gap-3 rounded-xl border border-border bg-card p-4 md:flex md:flex-row md:items-end">
          <div className="col-span-2 grid w-full gap-1.5 md:w-[200px]">
            <Label className="text-xs text-muted-foreground">
              {t("Sales person")}
            </Label>
            <Select value={salesPerson} onValueChange={setSalesPerson}>
              <SelectTrigger>
                <SelectValue placeholder={t("All sales persons")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("All")}</SelectItem>
                {salesPersons.map((name) => (
                  <SelectItem key={name} value={name}>
                    {name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid w-full min-w-0 gap-1.5 md:w-[160px]">
            <Label className="text-xs text-muted-foreground">{t("From")}</Label>
            <Input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          <div className="grid w-full min-w-0 gap-1.5 md:w-[160px]">
            <Label className="text-xs text-muted-foreground">{t("To")}</Label>
            <Input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          <div className="col-span-2 grid w-full gap-1.5 md:w-[200px]">
            <Label className="text-xs text-muted-foreground">
              {t("Product")}
            </Label>
            <Select value={product} onValueChange={setProduct}>
              <SelectTrigger>
                <SelectValue placeholder={t("All products")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("All")}</SelectItem>
                {products?.map((p) => (
                  <SelectItem key={p._id} value={p._id}>
                    {p.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {activeFilterCount > 0 && (
            <div className="col-span-2 flex items-end">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSalesPerson("all")
                  setStartDate("")
                  setEndDate("")
                  setProduct("all")
                }}
              >
                <X className="mr-1 h-4 w-4" />
                {t("Clear")}
              </Button>
            </div>
          )}
        </div>
      )}

      <SalesTable
        sales={filteredSales}
        lineItems={lineItems}
        isLoading={isLoading}
        onEdit={openEdit}
        onReceipt={setReceiptSaleId}
        displayCurrency={displayCurrency}
        rates={rates}
      />

      {formOpen ? (
        <SalesForm
          key={editing?._id ?? "new-sale"}
          open={formOpen}
          onOpenChange={setFormOpen}
          editing={editing}
          onSuccess={(sale) => {
            setFormOpen(false)
            setEditing(null)
            if (sale.einvoice) setReceiptSaleId(sale._id)
          }}
        />
      ) : null}

      <ReceiptDialog
        key={receiptSaleId}
        saleId={receiptSaleId}
        onClose={() => setReceiptSaleId(null)}
      />
    </div>
  )
}
