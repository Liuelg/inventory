import { useState, useEffect, useMemo } from "react"
import { FormActions } from "@/components/ui/form-actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { useAuthSession } from "@/hooks/use-auth-session.ts"
import { useProducts } from "@/features/products/hooks"
import { useStores } from "@/features/stores/hooks"
import { useCreateGoodIn, useUpdateGoodIn } from "../hooks"
import { formatProductLabel, getProductPrices } from "@/features/products/utils"
import type { Product } from "@/features/products/types"
import type { GoodIn, GoodInPayload } from "../types"
import { t } from "@/lib/i18n"

interface GoodInFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing?: GoodIn | null
  onSuccess?: () => void
}

type GoodInItemForm = {
  item_id: string
  quantity: string
  price: string
}

type GoodInFormState = {
  storeId: string
  items: GoodInItemForm[]
  is_accepted: boolean
}

const emptyItem: GoodInItemForm = { item_id: "", quantity: "1", price: "" }

const initialState: GoodInFormState = {
  storeId: "",
  items: [{ ...emptyItem }],
  is_accepted: false,
}

function getInitialState(editing?: GoodIn | null): GoodInFormState {
  if (!editing) return { ...initialState }
  return {
    storeId:
      typeof editing.store === "string"
        ? editing.store
        : (editing.store?._id ?? ""),
    items: editing.items.length
      ? editing.items.map((i) => ({
          item_id: i.item_id,
          quantity: String(i.quantity),
          price: String(i.price),
        }))
      : [{ ...emptyItem }],
    is_accepted: editing.is_accepted ?? false,
  }
}

function toPayload(form: GoodInFormState, userId: string): GoodInPayload {
  const items = form.items
    .filter((i) => i.item_id && Number(i.quantity) > 0 && i.price)
    .map((i) => ({
      item_id: i.item_id,
      quantity: Number(i.quantity),
      price: Number(i.price),
    }))

  return {
    created_by: userId,
    user: userId,
    store: form.storeId,
    items,
    date: new Date().toISOString(),
    is_accepted: form.is_accepted,
    accepted_at: form.is_accepted ? new Date().toISOString() : null,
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

export function GoodInForm({
  open,
  onOpenChange,
  editing,
  onSuccess,
}: GoodInFormProps) {
  const [form, setForm] = useState<GoodInFormState>(() =>
    getInitialState(editing)
  )
  const [error, setError] = useState<string | null>(null)
  const { data: session } = useAuthSession()
  const { data: products } = useProducts()
  const { data: stores } = useStores()
  const create = useCreateGoodIn()
  const update = useUpdateGoodIn()

  const sortedProducts = useMemo(() => {
    if (!products) return []
    return [...products].sort((a, b) => a.name.localeCompare(b.name))
  }, [products])

  useEffect(() => {
    setForm(getInitialState(editing))
    setError(null)
  }, [editing, open])

  function setField<Key extends keyof GoodInFormState>(
    key: Key,
    value: GoodInFormState[Key]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function setItemField(
    index: number,
    key: keyof GoodInItemForm,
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
      (i) => i.item_id && Number(i.quantity) > 0 && i.price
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
      <DialogContent className="max-h-[90vh] w-fit max-w-[95vw] overflow-auto">
        <DialogHeader>
          <DialogTitle>
            {editing ? t("Edit Stock In") : t("Add Stock In")}
          </DialogTitle>
          <DialogDescription>
            {editing
              ? t("Update the stock entry details.")
              : t("Record goods received at a store.")}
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

          <div className="flex items-center gap-2">
            <input
              id="goodin-accepted"
              type="checkbox"
              checked={form.is_accepted}
              onChange={(e) => setField("is_accepted", e.target.checked)}
              className="h-4 w-4 rounded border-border"
            />
            <Label htmlFor="goodin-accepted" className="cursor-pointer">
              {t("Accepted")}
            </Label>
          </div>

          <Label>{t("Items")}</Label>

          {form.items.map((item, index) => {
            const product = products?.find((p) => p._id === item.item_id)
            const priceOptions = getPriceOptions(product)

            return (
              <div
                key={index}
                className="grid grid-cols-[auto_90px_90px_36px] items-end gap-3"
              >
                <div className="grid gap-1">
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
                          textValue={formatProductLabel(p)}
                        >
                          {formatProductLabel(p)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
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
                      value={item.price}
                      onChange={(e) =>
                        setItemField(index, "price", e.target.value)
                      }
                    />
                  )}
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => removeItem(index)}
                  disabled={form.items.length <= 1}
                >
                  <span className="text-destructive">×</span>
                </Button>
              </div>
            )
          })}

          <Button type="button" variant="outline" size="sm" onClick={addItem}>
            {t("+ Add Item")}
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
              {editing ? t("Update") : t("Create")}
            </Button>
          </FormActions>
        </form>
      </DialogContent>
    </Dialog>
  )
}
