import {
  ErrorText,
  Field,
  FilterSelect,
  SelectField,
  SwitchField,
} from "@/components/erp"
import { FormButtons, RemoveLine } from "@/components/inventory"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useAuthSession } from "@/hooks/use-auth-session"
import { useCategories } from "@/features/categories/hooks"
import { useSubCategoriesByCategory } from "@/features/sub-categories/hooks"
import { useCreateProduct, useUpdateProduct } from "../hooks"
import type { Product, ProductPayload } from "../types"
import { Plus } from "lucide-react"
import { t } from "@/lib/i18n"

interface ProductFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing?: Product | null
  onSuccess?: () => void
}

type PriceRow = {
  amount: string
  currency: string
}

type ProductFormState = {
  name: string
  code: string
  description: string
  category: string
  subCategory: string
  prices: PriceRow[]
  previousPrice: string
  tags: string
  taxable: boolean
}

const CURRENCIES = ["USD", "ETB", "EUR", "GBP"]

const emptyPriceRow: PriceRow = { amount: "", currency: "USD" }

const initialState: ProductFormState = {
  name: "",
  code: "",
  description: "",
  category: "",
  subCategory: "",
  prices: [{ ...emptyPriceRow }],
  previousPrice: "",
  tags: "",
  taxable: false,
}

function getId(value: string | { _id: string } | undefined | null): string {
  if (!value) return ""
  if (typeof value === "string") return value
  return value._id ?? ""
}

function getInitialState(editing?: Product | null): ProductFormState {
  if (!editing) {
    return initialState
  }

  const prices: PriceRow[] = []
  if (editing.price?.amount != null) {
    prices.push({
      amount: String(editing.price.amount),
      currency: editing.price.currency ?? "USD",
    })
  }
  if (editing.prices) {
    for (const p of editing.prices) {
      if (p.amount != null) {
        prices.push({
          amount: String(p.amount),
          currency: p.currency ?? "USD",
        })
      }
    }
  }
  if (prices.length === 0) {
    prices.push({ ...emptyPriceRow })
  }

  return {
    name: editing.name ?? "",
    code: editing.code ?? "",
    description: editing.description ?? "",
    category: getId(editing.category),
    subCategory: getId(editing.subCategory),
    prices,
    previousPrice:
      editing.previous_prices !== undefined
        ? String(editing.previous_prices)
        : "",
    tags: editing.tags?.join(", ") ?? "",
    taxable: editing.taxType === 1,
  }
}

function toPayload(form: ProductFormState, isAdmin: boolean): ProductPayload {
  const tags = form.tags
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean)

  const payload: ProductPayload = {
    name: form.name.trim(),
    // Sent when empty too, so a code can be taken away
    code: form.code.trim(),
    description: form.description.trim() || undefined,
    category: form.category.trim() || undefined,
    subCategory: form.subCategory.trim() || undefined,
    tags: tags.length ? tags : undefined,
  }

  if (isAdmin) {
    payload.taxType = form.taxable ? 1 : 4

    const validPrices = form.prices
      .map((p) => ({
        amount: p.amount.trim() ? Number(p.amount) : undefined,
        currency: p.currency.trim() || "USD",
      }))
      .filter((p) => p.amount !== undefined)

    if (validPrices.length > 0) {
      payload.price = {
        amount: validPrices[0].amount,
        currency: validPrices[0].currency,
      }
      if (validPrices.length > 1) {
        payload.prices = validPrices.slice(1)
      }
    }

    const previousPrice = form.previousPrice.trim()
      ? Number(form.previousPrice)
      : undefined
    if (previousPrice !== undefined) {
      payload.previous_prices = previousPrice
    }
  }

  return payload
}

export function ProductForm({
  open,
  onOpenChange,
  editing,
  onSuccess,
}: ProductFormProps) {
  const [form, setForm] = useState<ProductFormState>(() =>
    getInitialState(editing)
  )
  const [error, setError] = useState<string | null>(null)
  const { data: categories } = useCategories()
  const { data: subCategories } = useSubCategoriesByCategory(form.category)
  const { data: session } = useAuthSession()
  const isAdmin = session?.role === "admin"
  const create = useCreateProduct()
  const update = useUpdateProduct()

  useEffect(() => {
    if (open) {
      setForm(getInitialState(editing))
      setError(null)
    }
  }, [open, editing])

  function setField<Key extends keyof ProductFormState>(
    key: Key,
    value: ProductFormState[Key]
  ) {
    setForm((prev) => {
      const next = { ...prev, [key]: value }
      if (key === "category") {
        next.subCategory = ""
      }
      return next
    })
  }

  function setPriceRow(index: number, key: keyof PriceRow, value: string) {
    setForm((prev) => {
      const prices = [...prev.prices]
      prices[index] = { ...prices[index], [key]: value }
      return { ...prev, prices }
    })
  }

  function addPriceRow() {
    setForm((prev) => ({
      ...prev,
      prices: [...prev.prices, { ...emptyPriceRow }],
    }))
  }

  function removePriceRow(index: number) {
    setForm((prev) => {
      if (prev.prices.length <= 1) return prev
      const prices = prev.prices.filter((_, i) => i !== index)
      return { ...prev, prices }
    })
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    if (!form.name.trim()) return

    const payload = toPayload(form, isAdmin)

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
      <DialogContent
        aria-describedby={undefined}
        className="max-h-[90vh] overflow-auto sm:max-w-lg"
      >
        <DialogHeader>
          <DialogTitle>
            {editing ? t("Edit product") : t("Add product")}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
            <Field
              label={t("Name")}
              autoFocus={!editing}
              value={form.name}
              onChange={(e) => setField("name", e.target.value)}
            />
            <Field
              label={t("Product code")}
              autoComplete="off"
              spellCheck={false}
              maxLength={50}
              value={form.code}
              onChange={(e) => setField("code", e.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label={t("Category")}
              placeholder={t("Choose a category")}
              value={form.category}
              onChange={(v) => setField("category", v)}
              options={(categories ?? []).map((c) => ({
                value: c._id,
                label: c.name,
              }))}
            />
            <SelectField
              label={t("Subcategory")}
              placeholder={
                form.category
                  ? t("Choose a subcategory")
                  : t("Choose a category first")
              }
              value={form.subCategory}
              onChange={(v) => setField("subCategory", v)}
              disabled={!form.category}
              options={(subCategories ?? []).map((sc) => ({
                value: sc._id,
                label: sc.name,
              }))}
            />
          </div>

          {isAdmin ? (
            <fieldset className="border-t border-border pt-4">
              <legend className="sr-only">{t("Prices")}</legend>
              <p aria-hidden className="text-sm font-medium">
                {t("Prices")}
              </p>
              <div className="mt-2 flex flex-col gap-2">
                {form.prices.map((row, index) => (
                  <div
                    key={index}
                    className="grid grid-cols-[minmax(0,1fr)_7rem_2.5rem] gap-2"
                  >
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      placeholder="0.00"
                      aria-label={t("Price {0}, amount", index + 1)}
                      className="font-sans text-sm tabular-nums"
                      value={row.amount}
                      onChange={(e) =>
                        setPriceRow(index, "amount", e.target.value)
                      }
                    />
                    <FilterSelect
                      label={t("Price {0}, currency", index + 1)}
                      className="w-full"
                      value={row.currency}
                      onChange={(v) => setPriceRow(index, "currency", v)}
                      options={[...new Set([...CURRENCIES, row.currency])].map(
                        (code) => ({ value: code, label: code })
                      )}
                    />
                    <RemoveLine
                      label={t("Remove this price")}
                      disabled={form.prices.length <= 1}
                      onClick={() => removePriceRow(index)}
                    />
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={addPriceRow}
                  className="w-fit"
                >
                  <Plus data-icon="inline-start" />
                  {t("Add price")}
                </Button>
              </div>
            </fieldset>
          ) : null}

          {isAdmin ? (
            <div className="border-t border-border pt-4">
              <SwitchField
                label={t("VAT applies to this product")}
                checked={form.taxable}
                onChange={(isOn) => setField("taxable", isOn)}
              />
            </div>
          ) : null}

          <ErrorText>{error}</ErrorText>
          <FormButtons
            submitLabel={editing ? t("Save") : t("Add product")}
            pending={isPending}
            onCancel={() => onOpenChange(false)}
          />
        </form>
      </DialogContent>
    </Dialog>
  )
}
