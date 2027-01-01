import { useState, useEffect, useMemo } from "react"
import { ErrorText, Field, FilterSelect, SelectField } from "@/components/erp"
import { FormButtons, RemoveLine } from "@/components/inventory"
import { ProductCode, ProductThumb } from "@/components/ProductImageCell"
import { cn } from "@/lib/utils"
import { Plus } from "lucide-react"
import { Button } from "@/components/ui/button.tsx"
import { Input } from "@/components/ui/input.tsx"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog.tsx"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select.tsx"
import { useAuthSession } from "@/hooks/use-auth-session.ts"
import { useProducts } from "@/features/products/hooks"
import { getProductPrices } from "@/features/products/utils"
import { useStores } from "@/features/stores/hooks"
import { useCreateStockout, useUpdateStockout } from "../hooks"
import type { Product } from "@/features/products/types"
import type { Stockout, StockoutPayload } from "../types"
import { t } from "@/lib/i18n"

interface StockoutFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing?: Stockout | null
  onSuccess?: () => void
}

type StockoutItemForm = {
  item_id: string
  quantity: string
  price: string
}

type StockoutFormState = {
  storeId: string
  items: StockoutItemForm[]
  note: string
}

const emptyItem: StockoutItemForm = { item_id: "", quantity: "1", price: "" }

const initialState: StockoutFormState = {
  storeId: "",
  items: [{ ...emptyItem }],
  note: "",
}

function getInitialState(editing?: Stockout | null): StockoutFormState {
  if (!editing) return { ...initialState }
  return {
    storeId:
      typeof editing.store === "string"
        ? editing.store
        : (editing.store?._id ?? ""),
    items: editing.items.length
      ? editing.items.map((i) => ({
          item_id: typeof i.item_id === "string" ? i.item_id : i.item_id._id,
          quantity: String(i.quantity),
          price: String(i.price),
        }))
      : [{ ...emptyItem }],
    note: editing.note ?? "",
  }
}

function toPayload(form: StockoutFormState, userId: string): StockoutPayload {
  const items = form.items
    .filter((i) => i.item_id && Number(i.quantity) > 0)
    .map((i) => ({
      item_id: i.item_id,
      quantity: Number(i.quantity),
      price: Number(i.price) || 0,
    }))

  return {
    created_by: userId,
    store: form.storeId,
    items,
    date: new Date().toISOString(),
    note: form.note || undefined,
  }
}

function getPriceOptions(product: Product | undefined) {
  if (!product) return []
  return getProductPrices(product)
}

function formatPriceOption(p: { amount?: number; currency?: string }): string {
  if (p.amount == null) return "–"
  return `${p.amount} ${p.currency || ""}`.trim()
}

/* On a phone each item takes two lines: the product, then price and quantity */
const ROW =
  "grid grid-cols-[2.5rem_minmax(0,1fr)_4rem_2.5rem] items-center gap-2 sm:grid-cols-[2.5rem_minmax(0,1fr)_9rem_6rem_2.5rem]"

export function StockoutForm({
  open,
  onOpenChange,
  editing,
  onSuccess,
}: StockoutFormProps) {
  const [form, setForm] = useState<StockoutFormState>(() =>
    getInitialState(editing)
  )
  const [error, setError] = useState<string | null>(null)
  const { data: session } = useAuthSession()
  const { data: products } = useProducts()
  const { data: stores } = useStores()
  const create = useCreateStockout()
  const update = useUpdateStockout()

  const sortedProducts = useMemo(() => {
    if (!products) return []
    return [...products].sort((a, b) => a.name.localeCompare(b.name))
  }, [products])

  useEffect(() => {
    setForm(getInitialState(editing))
    setError(null)
  }, [editing, open])

  function setField<Key extends keyof StockoutFormState>(
    key: Key,
    value: StockoutFormState[Key]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function setItemField(
    index: number,
    key: keyof StockoutItemForm,
    value: string
  ) {
    setForm((prev) => {
      const items = [...prev.items]
      items[index] = { ...items[index], [key]: value }
      if (key === "item_id" && value) {
        const product = products?.find((p) => p._id === value)
        const priceOptions = getPriceOptions(product)
        if (priceOptions.length > 0 && priceOptions[0].amount != null) {
          items[index].price = String(priceOptions[0].amount)
        } else {
          items[index].price = ""
        }
      }
      return { ...prev, items }
    })
  }

  function addItem() {
    setForm((prev) => ({
      ...prev,
      items: [...prev.items, { ...emptyItem }],
    }))
  }

  function removeItem(index: number) {
    setForm((prev) => {
      if (prev.items.length <= 1) return prev
      const items = prev.items.filter((_, i) => i !== index)
      return { ...prev, items }
    })
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!form.storeId) {
      setError(t("Choose a store"))
      return
    }

    const validItems = form.items.filter(
      (i) => i.item_id && Number(i.quantity) > 0
    )
    if (validItems.length === 0) {
      setError(t("Add at least one item with a quantity"))
      return
    }

    const userId = session?.id
    if (!userId) {
      setError(t("You are signed out. Sign in again."))
      return
    }

    if (editing && editing.status !== "pending") {
      setError(t("Only pending stockouts can be edited"))
      return
    }

    const payload = toPayload(form, userId)
    if (editing) {
      update.mutate(
        { id: editing._id, payload },
        {
          onSuccess: () => onSuccess?.(),
          onError: (err) => setError(err.message),
        }
      )
      return
    }

    create.mutate(payload, {
      onSuccess: () => onSuccess?.(),
      onError: (err) => setError(err.message),
    })
  }

  const isPending = create.isPending || update.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-auto sm:max-w-3xl">
        <DialogHeader>
          <DialogTitle>
            {editing ? t("Edit stockout") : t("Add stockout")}
          </DialogTitle>
          <DialogDescription>
            {t("The store gets these products once it accepts them")}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label={t("Store")}
              placeholder={t("Choose a store")}
              value={form.storeId}
              onChange={(v) => setField("storeId", v)}
              options={(stores ?? []).map((s) => ({
                value: s._id,
                label: s.name,
              }))}
            />
            <Field
              label={t("Note (optional)")}
              value={form.note}
              onChange={(e) => setField("note", e.target.value)}
            />
          </div>

          <section className="border-t border-border pt-4">
            <h3 className="text-sm font-medium">{t("Items")}</h3>
            <div
              aria-hidden
              className={cn(
                ROW,
                "mt-3 text-xs text-muted-foreground max-sm:hidden"
              )}
            >
              <span className="col-start-2">{t("Product")}</span>
              <span>{t("Price")}</span>
              <span>{t("Quantity")}</span>
            </div>
            <ul className="divide-y divide-border sm:divide-y-0">
              {form.items.map((item, index) => {
                const product = products?.find((p) => p._id === item.item_id)
                const priceOptions = getPriceOptions(product)
                return (
                  <li key={index} className={cn(ROW, "py-3 sm:py-1")}>
                    <ProductThumb image={product?.image} />
                    <Select
                      value={item.item_id}
                      onValueChange={(v) => setItemField(index, "item_id", v)}
                    >
                      <SelectTrigger
                        aria-label={t("Item {0}, product", index + 1)}
                        className="w-full min-w-0 data-[size=default]:h-10 max-sm:col-span-2"
                      >
                        <SelectValue placeholder={t("Choose a product")} />
                      </SelectTrigger>
                      <SelectContent>
                        {sortedProducts.map((p) => (
                          <SelectItem
                            key={p._id}
                            value={p._id}
                            textValue={p.name}
                          >
                            <ProductThumb image={p.image} className="size-6" />
                            {p.name}
                            <ProductCode code={p.code} />
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>

                    <div className="grid gap-1 max-sm:col-span-2 max-sm:col-start-1 max-sm:row-start-2">
                      <span
                        aria-hidden
                        className="text-xs text-muted-foreground sm:hidden"
                      >
                        {t("Price")}
                      </span>
                      {priceOptions.length > 1 ? (
                        <FilterSelect
                          label={t("Item {0}, price", index + 1)}
                          className="w-full"
                          value={item.price}
                          onChange={(v) => setItemField(index, "price", v)}
                          options={priceOptions.map((p) => ({
                            value: String(p.amount),
                            label: formatPriceOption(p),
                          }))}
                        />
                      ) : (
                        <Input
                          type="number"
                          min="0"
                          step="0.01"
                          placeholder="0.00"
                          aria-label={t("Item {0}, price", index + 1)}
                          className="font-sans text-sm tabular-nums"
                          value={item.price}
                          onChange={(e) =>
                            setItemField(index, "price", e.target.value)
                          }
                        />
                      )}
                    </div>

                    <div className="grid gap-1 max-sm:col-span-2 max-sm:row-start-2">
                      <span
                        aria-hidden
                        className="text-xs text-muted-foreground sm:hidden"
                      >
                        {t("Quantity")}
                      </span>
                      <Input
                        type="number"
                        min="1"
                        aria-label={t("Item {0}, quantity", index + 1)}
                        className="font-sans text-sm tabular-nums"
                        value={item.quantity}
                        onChange={(e) =>
                          setItemField(index, "quantity", e.target.value)
                        }
                      />
                    </div>

                    <RemoveLine
                      label={t("Remove item {0}", index + 1)}
                      disabled={form.items.length <= 1}
                      onClick={() => removeItem(index)}
                      className="max-sm:col-start-4 max-sm:row-start-1"
                    />
                  </li>
                )
              })}
            </ul>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addItem}
              className="mt-2"
            >
              <Plus data-icon="inline-start" />
              {t("Add item")}
            </Button>
          </section>

          <ErrorText>{error}</ErrorText>
          <FormButtons
            submitLabel={editing ? t("Save") : t("Add stockout")}
            pending={isPending}
            onCancel={() => onOpenChange(false)}
          />
        </form>
      </DialogContent>
    </Dialog>
  )
}
