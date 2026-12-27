import { Plus, Trash2 } from "lucide-react"
import { useState, useEffect, useMemo } from "react"
import { FormActions } from "@/components/ui/form-actions"
import { Button } from "@/components/ui/button.tsx"
import { Input } from "@/components/ui/input.tsx"
import { Label } from "@/components/ui/label.tsx"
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
import { getProductImageUrl, getProductPrices } from "@/features/products/utils"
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

function getProductImage(
  products: Product[] | undefined,
  itemId: string
): string | undefined {
  const product = products?.find((p) => p._id === itemId)
  return product?.image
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
  if (p.amount == null) return "—"
  return `${p.amount} ${p.currency || ""}`.trim()
}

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
      setError(t("Please select a store."))
      return
    }

    const validItems = form.items.filter(
      (i) => i.item_id && Number(i.quantity) > 0
    )
    if (validItems.length === 0) {
      setError(t("Please add at least one valid item."))
      return
    }

    const userId = session?.id
    if (!userId) {
      setError(t("You must be logged in."))
      return
    }

    if (editing && editing.status !== "pending") {
      setError(t("Only pending stockouts can be edited."))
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
      <DialogContent className="max-h-[90vh] w-full overflow-auto sm:max-w-[800px]">
        <DialogHeader>
          <DialogTitle>
            {editing ? t("Edit stockout") : t("New stockout")}
          </DialogTitle>
          <DialogDescription>
            {editing ? t("Change what is sent") : t("Send products to a store")}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {error ? (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          ) : null}

          <div className="grid gap-2">
            <Label>{t("Store")}</Label>
            <Select
              value={form.storeId}
              onValueChange={(v) => setField("storeId", v)}
            >
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t("Select store")} />
              </SelectTrigger>
              <SelectContent>
                {stores?.map((s) => (
                  <SelectItem key={s._id} value={s._id}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-2">
            <Label>{t("Note")}</Label>
            <Input
              type="text"
              placeholder={t("Optional note")}
              value={form.note}
              onChange={(e) => setField("note", e.target.value)}
            />
          </div>

          <Label>{t("Items")}</Label>

          {form.items.map((item, index) => {
            const product = products?.find((p) => p._id === item.item_id)
            const priceOptions = getPriceOptions(product)

            return (
              <div
                key={index}
                className="flex flex-col gap-3 rounded-xl border bg-card p-3 max-sm:grid max-sm:grid-cols-2 sm:grid sm:grid-cols-[48px_1fr_140px_90px_40px] sm:items-center sm:gap-3 sm:border-0 sm:bg-transparent sm:p-0"
              >
                <div className="flex items-end gap-3 max-sm:col-span-2 sm:items-center sm:justify-center">
                  <div className="size-10 shrink-0 overflow-hidden rounded-md bg-muted max-sm:size-11">
                    {item.item_id && getProductImage(products, item.item_id) ? (
                      <img
                        src={getProductImage(products, item.item_id)}
                        alt=""
                        className="h-full w-full object-cover"
                      />
                    ) : null}
                  </div>
                  <div className="grid min-w-0 flex-1 gap-1 sm:hidden">
                    <Label className="text-xs">{t("Product")}</Label>
                    <Select
                      value={item.item_id}
                      onValueChange={(v) => setItemField(index, "item_id", v)}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder={t("Select product")} />
                      </SelectTrigger>
                      <SelectContent>
                        {sortedProducts.map((p) => (
                          <SelectItem
                            key={p._id}
                            value={p._id}
                            textValue={p.name}
                          >
                            <div className="flex items-center gap-2">
                              {p.image ? (
                                <img
                                  src={getProductImageUrl(p.image)}
                                  alt=""
                                  className="h-6 w-6 rounded object-cover"
                                />
                              ) : (
                                <div className="h-6 w-6 rounded bg-muted" />
                              )}
                              <span>{p.name}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => removeItem(index)}
                    disabled={form.items.length <= 1}
                    aria-label={t("Remove item {0}", index + 1)}
                    className="sm:hidden"
                  >
                    <Trash2 className="text-destructive" strokeWidth={1.5} />
                  </Button>
                </div>
                <div className="hidden gap-1 sm:grid">
                  <Label className="text-xs">{t("Product")}</Label>
                  <Select
                    value={item.item_id}
                    onValueChange={(v) => setItemField(index, "item_id", v)}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue placeholder={t("Select product")} />
                    </SelectTrigger>
                    <SelectContent>
                      {sortedProducts.map((p) => (
                        <SelectItem
                          key={p._id}
                          value={p._id}
                          textValue={p.name}
                        >
                          <div className="flex items-center gap-2">
                            {p.image ? (
                              <img
                                src={getProductImageUrl(p.image)}
                                alt=""
                                className="h-6 w-6 rounded object-cover"
                              />
                            ) : (
                              <div className="h-6 w-6 rounded bg-muted" />
                            )}
                            <span>{p.name}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-1">
                  <Label className="text-xs">{t("Price")}</Label>
                  {priceOptions.length > 1 ? (
                    <Select
                      value={item.price}
                      onValueChange={(v) => setItemField(index, "price", v)}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder={t("Select price")} />
                      </SelectTrigger>
                      <SelectContent>
                        {priceOptions.map((p, idx) => (
                          <SelectItem key={idx} value={String(p.amount)}>
                            {formatPriceOption(p)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  ) : (
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      value={item.price}
                      onChange={(e) =>
                        setItemField(index, "price", e.target.value)
                      }
                    />
                  )}
                </div>

                <div className="grid gap-1">
                  <Label className="text-xs">{t("Qty")}</Label>
                  <Input
                    type="number"
                    min="1"
                    value={item.quantity}
                    onChange={(e) =>
                      setItemField(index, "quantity", e.target.value)
                    }
                  />
                </div>

                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => removeItem(index)}
                  disabled={form.items.length <= 1}
                  aria-label={t("Remove item {0}", index + 1)}
                  className="hidden sm:flex"
                >
                  <Trash2 className="text-destructive" strokeWidth={1.5} />
                </Button>
              </div>
            )
          })}

          <Button type="button" variant="outline" size="sm" onClick={addItem}>
            <Plus />
            {t("Add item")}
          </Button>

          <FormActions>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("Cancel")}
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending
                ? t("Saving…")
                : editing
                  ? t("Save changes")
                  : t("Send stock")}
            </Button>
          </FormActions>
        </form>
      </DialogContent>
    </Dialog>
  )
}
