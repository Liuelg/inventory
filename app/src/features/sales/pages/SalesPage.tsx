import { useState, useMemo } from "react"
import { SalesTable } from "../components/SalesTable"
import { SalesForm } from "../components/SalesForm"
import { CurrencySelector } from "../components/CurrencySelector"
import { Field, PageHeader, SelectField } from "@/components/erp"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Plus, ListFilter, X, Download } from "lucide-react"
import { useCurrencyRates } from "@/features/currency/hooks"
import { useViewState } from "@/lib/view-state"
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
  const [salesPerson, setSalesPerson] = useViewState("person", "all")
  const [startDate, setStartDate] = useViewState("from", "")
  const [endDate, setEndDate] = useViewState("to", "")
  const [product, setProduct] = useViewState("product", "all")

  const activeFilterCount = useMemo(() => {
    let count = 0
    if (salesPerson !== "all") count++
    if (startDate) count++
    if (endDate) count++
    if (product !== "all") count++
    return count
  }, [salesPerson, startDate, endDate, product])

  const { data: sales, isLoading, error, refetch } = useSales()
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

  const toolbar = (
    <>
      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline" className="h-10">
            <ListFilter data-icon="inline-start" />
            {t("Filters")}
            {activeFilterCount > 0 ? (
              <span className="text-[13px] text-muted-foreground tabular-nums">
                {activeFilterCount}
              </span>
            ) : null}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          aria-label={t("Filters")}
          className="grid w-96 grid-cols-2 gap-4"
        >
          <SelectField
            label={t("Sales person")}
            className="col-span-2"
            value={salesPerson}
            onChange={setSalesPerson}
            options={[
              { value: "all", label: t("All sales people") },
              ...salesPersons.map((name) => ({ value: name, label: name })),
            ]}
          />
          <SelectField
            label={t("Product")}
            className="col-span-2"
            value={product}
            onChange={setProduct}
            options={[
              { value: "all", label: t("All products") },
              ...(products ?? []).map((p) => ({ value: p._id, label: p.name })),
            ]}
          />
          <Field
            label={t("From")}
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
          <Field
            label={t("To")}
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </PopoverContent>
      </Popover>
      {activeFilterCount > 0 ? (
        <Button
          variant="ghost"
          size="icon"
          className="size-10"
          aria-label={t("Clear filters")}
          onClick={() => {
            setSalesPerson("all")
            setStartDate("")
            setEndDate("")
            setProduct("all")
          }}
        >
          <X />
        </Button>
      ) : null}
      <div className="order-last ml-auto">
        <CurrencySelector
          value={displayCurrency}
          onChange={setDisplayCurrency}
        />
      </div>
    </>
  )

  return (
    <div className="page-grid page-fill grid-rows-[auto_minmax(18rem,1fr)] gap-y-5">
      <PageHeader
        title={t("Sales")}
        description={t("Every sale and its invoice")}
      >
        <Button
          variant="outline"
          onClick={handleExport}
          disabled={filteredSales.length === 0}
        >
          <Download data-icon="inline-start" />
          {t("Export")}
        </Button>
        <Button onClick={openAdd}>
          <Plus data-icon="inline-start" />
          {t("Add sale")}
        </Button>
      </PageHeader>

      <SalesTable
        toolbar={toolbar}
        sales={filteredSales}
        lineItems={lineItems}
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        filterKey={[salesPerson, startDate, endDate, product].join()}
        isFiltered={activeFilterCount > 0}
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
