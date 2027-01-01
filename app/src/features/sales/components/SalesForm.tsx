import { useState, useMemo, useRef, useEffect } from "react"
import { ErrorText, Field, SelectField } from "@/components/erp"
import { FormButtons, RemoveLine } from "@/components/inventory"
import { ProductCode, ProductThumb } from "@/components/ProductImageCell"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Check, ChevronDown, ImagePlus, Plus, Search, X } from "lucide-react"
import { useAuthSession } from "@/hooks/use-auth-session.ts"
import { useProducts } from "@/features/products/hooks"
import {
  getPriceCurrency,
  getProductImageUrl,
  matchesProduct,
} from "@/features/products/utils"
import { useStore, useStores } from "@/features/stores/hooks"
import { useCreateSale, useUpdateSale } from "../hooks"
import { useEInvoicingStatus } from "@/features/einvoices/hooks"
import type { Sale, SalePayload } from "../types"
import type { Product } from "@/features/products/types"
import { t } from "@/lib/i18n"

interface SalesFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing?: Sale | null
  onSuccess?: (sale: Sale) => void
}

type SaleItemForm = {
  item_id: string
  quantity: string
  eur: string
  usd: string
  birr: string
  visa: string
  gbp: string
  storePrice: string
  image: string
  imageFile: File | null
  previewUrl?: string
}

type SaleFormState = {
  date: string
  remarks: string
  customerName: string
  customerTin: string
  items: SaleItemForm[]
}

const emptyItem: SaleItemForm = {
  item_id: "",
  quantity: "1",
  eur: "",
  usd: "",
  birr: "",
  visa: "",
  gbp: "",
  storePrice: "",
  image: "",
  imageFile: null,
}

const initialState: SaleFormState = {
  date: "",
  remarks: "",
  customerName: "",
  customerTin: "",
  items: [{ ...emptyItem }],
}

function getItemId(item_id: string | Product): string {
  return typeof item_id === "object" && item_id !== null ? item_id._id : item_id
}

function migrateOldPrice(
  item: Sale["items"][number]
): Omit<SaleItemForm, "item_id" | "quantity" | "image" | "imageFile"> {
  const storePrice = item.price ? String(item.price) : ""
  // New format: item already has eur/usd/birr/visa/gbp
  if (
    "eur" in item ||
    "usd" in item ||
    "birr" in item ||
    "visa" in item ||
    "gbp" in item
  ) {
    return {
      storePrice,
      eur: item.eur ? String(item.eur) : "",
      usd: item.usd ? String(item.usd) : "",
      birr: item.birr ? String(item.birr) : "",
      visa: item.visa ? String(item.visa) : "",
      gbp: item.gbp ? String(item.gbp) : "",
    }
  }
  // Old format: item has price + currency — map to the right field
  const price = (item as unknown as { price?: number }).price ?? 0
  const currency = (item as unknown as { currency?: string }).currency || "USD"
  if (currency === "ETB") {
    return {
      storePrice,
      eur: "",
      usd: "",
      birr: String(price),
      visa: "",
      gbp: "",
    }
  }
  if (currency === "EUR") {
    return {
      storePrice,
      eur: String(price),
      usd: "",
      birr: "",
      visa: "",
      gbp: "",
    }
  }
  return {
    storePrice,
    eur: "",
    usd: String(price),
    birr: "",
    visa: "",
    gbp: "",
  }
}

function formatDateInputValue(isoDate: string): string {
  const d = new Date(isoDate)
  const year = d.getUTCFullYear()
  const month = String(d.getUTCMonth() + 1).padStart(2, "0")
  const day = String(d.getUTCDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function getInitialState(editing?: Sale | null): SaleFormState {
  if (!editing) return { ...initialState }
  return {
    date: editing.date_time ? formatDateInputValue(editing.date_time) : "",
    remarks: editing.remarks ?? "",
    customerName: editing.customerName ?? "",
    customerTin: editing.customerTin ?? "",
    items: editing.items.length
      ? editing.items.map((i) => ({
          item_id: getItemId(i.item_id),
          quantity: String(i.quantity),
          image: i.image || "",
          imageFile: null,
          ...migrateOldPrice(i),
        }))
      : [{ ...emptyItem }],
  }
}

function toPayload(
  form: SaleFormState,
  editing?: Sale | null,
  storeId?: string
): SalePayload {
  const items = form.items
    .filter((i) => i.item_id && Number(i.quantity) > 0)
    .map((i) => ({
      item_id: i.item_id,
      quantity: Number(i.quantity),
      eur: Number(i.eur) || 0,
      usd: Number(i.usd) || 0,
      birr: Number(i.birr) || 0,
      visa: Number(i.visa) || 0,
      gbp: Number(i.gbp) || 0,
      price: i.storePrice ? Number(i.storePrice) : undefined,
      image: i.image || "",
    }))

  const totalAmount = items.reduce(
    (sum, i) => sum + (i.eur + i.usd + i.birr + i.visa + i.gbp),
    0
  )

  const payload: SalePayload = {
    remarks: form.remarks.trim() || undefined,
    items,
    totalAmount,
  }

  if (!editing) {
    // New sale: store the exact current time
    payload.date_time = new Date().toISOString()
    if (storeId) {
      payload.store = storeId
    }
  } else if (form.date) {
    // Editing: use the selected date but preserve the original time component
    const [year, month, day] = form.date.split("-").map(Number)
    const original = editing.date_time ? new Date(editing.date_time) : null
    const now = new Date()
    payload.date_time = new Date(
      Date.UTC(
        year,
        month - 1,
        day,
        original ? original.getUTCHours() : now.getUTCHours(),
        original ? original.getUTCMinutes() : now.getUTCMinutes(),
        original ? original.getUTCSeconds() : now.getUTCSeconds()
      )
    ).toISOString()
  }

  return payload
}

type StoreVariant = {
  key: string
  productId: string
  name: string
  code?: string
  image?: string
  price: number
  currency?: string
  quantity: number
}

function VariantSearchSelect({
  label,
  variants,
  value,
  onChange,
}: {
  label: string
  variants: StoreVariant[]
  value: string
  onChange: (key: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const containerRef = useRef<HTMLDivElement>(null)

  const selectedVariant = variants.find((v) => v.key === value)

  const filtered = useMemo(() => {
    return variants.filter((v) => matchesProduct(v, query))
  }, [variants, query])

  useEffect(() => {
    function handleDocClick(e: MouseEvent) {
      if (!containerRef.current?.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("mousedown", handleDocClick)
    return () => document.removeEventListener("mousedown", handleDocClick)
  }, [])

  const selectedLabel = selectedVariant
    ? `${selectedVariant.name} (${selectedVariant.price}${selectedVariant.currency ? " " + selectedVariant.currency : ""})`
    : t("Choose a product")

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={`${label}, ${selectedLabel}`}
        aria-haspopup="listbox"
        aria-expanded={open}
        className="flex h-10 w-full items-center gap-2 rounded-lg border border-input px-2.5 text-left text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30 dark:hover:bg-input/50"
        onClick={() => {
          setOpen((v) => !v)
          if (!open) setQuery("")
        }}
      >
        {selectedVariant ? (
          <ProductThumb image={selectedVariant.image} className="size-6" />
        ) : null}
        <span
          className={cn(
            "min-w-0 flex-1 truncate",
            !selectedVariant && "text-muted-foreground"
          )}
        >
          {selectedLabel}
        </span>
        <ChevronDown
          aria-hidden
          className="size-4 shrink-0 text-muted-foreground"
        />
      </button>

      {open && (
        <div
          // The form scrolls, so the list can open below what is in view
          ref={(list) => {
            list?.scrollIntoView({ block: "nearest" })
          }}
          className="absolute z-50 mt-1 w-full scroll-mb-4 rounded-lg bg-popover shadow-md ring-1 ring-foreground/10"
        >
          <div className="flex items-center gap-2 border-b border-border px-3">
            <Search
              aria-hidden
              strokeWidth={1.5}
              className="size-4 shrink-0 text-muted-foreground"
            />
            <Input
              type="text"
              aria-label={t("Search products")}
              placeholder={t("Search name or code")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="border-0 bg-transparent px-0 text-sm focus-visible:ring-0 dark:bg-transparent"
              autoFocus
            />
          </div>
          <div role="listbox" className="max-h-60 overflow-auto p-1">
            {filtered.length === 0 ? (
              <p className="px-2 py-3 text-sm text-muted-foreground">
                {variants.length === 0
                  ? t("This store has no products")
                  : t("No products match")}
              </p>
            ) : (
              filtered.map((v) => {
                const isSelected = v.key === value
                return (
                  <button
                    key={v.key}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    className={cn(
                      "flex min-h-10 w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm outline-none hover:bg-accent focus-visible:bg-accent",
                      isSelected && "bg-accent"
                    )}
                    onClick={() => {
                      onChange(v.key)
                      setOpen(false)
                      setQuery("")
                    }}
                  >
                    <ProductThumb image={v.image} className="size-6" />
                    <span className="min-w-0 flex-1 break-words">
                      {v.name} ({v.price}
                      {v.currency ? ` ${v.currency}` : ""})
                      <span className="block">
                        <ProductCode code={v.code} />
                      </span>
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {t("{0} left", v.quantity)}
                    </span>
                    {isSelected ? (
                      <Check aria-hidden className="size-4 shrink-0" />
                    ) : null}
                  </button>
                )
              })
            )}
          </div>
        </div>
      )}
    </div>
  )
}

/* On a phone each item takes three lines: the product, then the amounts */
const ROW =
  "grid grid-cols-6 gap-2 sm:grid-cols-[2.5rem_minmax(0,1fr)_4.25rem_repeat(5,4.25rem)_2.5rem]"

/** `phone` puts what is used most first where the fields wrap */
const CURRENCY_FIELDS = [
  { key: "eur", label: "EUR", phone: "max-sm:order-4" },
  { key: "usd", label: "USD", phone: "max-sm:order-3" },
  { key: "birr", label: t("Birr"), phone: "max-sm:order-2" },
  { key: "visa", label: t("USD Visa"), phone: "max-sm:order-5" },
  { key: "gbp", label: "GBP", phone: "max-sm:order-6" },
] as const

/** One figure of an item. Its label shows only on a phone; else it's on top. */
function Amount({
  label,
  name,
  className,
  onChange,
  ...props
}: {
  label: string
  name: string
  onChange: (value: string) => void
} & Omit<React.ComponentProps<typeof Input>, "onChange">) {
  return (
    <div className={cn("grid min-w-0 gap-1 max-sm:col-span-2", className)}>
      <span aria-hidden className="text-xs text-muted-foreground sm:hidden">
        {label}
      </span>
      <Input
        type="number"
        aria-label={`${name}, ${label}`}
        className="px-2 font-sans text-base tabular-nums sm:text-[13px]"
        onChange={(e) => onChange(e.target.value)}
        {...props}
      />
    </div>
  )
}

export function SalesForm({
  open,
  onOpenChange,
  editing,
  onSuccess,
}: SalesFormProps) {
  const [form, setForm] = useState<SaleFormState>(() =>
    getInitialState(editing)
  )
  const [error, setError] = useState<string | null>(null)
  const [selectedStoreId, setSelectedStoreId] = useState<string>("")
  // Stays the same when the sale is resent after a lost connection, so the
  // server can tell it apart from a second sale
  const [clientRef] = useState(
    () => crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`
  )
  const { data: einvoicing } = useEInvoicingStatus()
  const { data: session } = useAuthSession()
  const { data: products } = useProducts()
  const { data: allStores } = useStores()

  const isAdmin = session?.role === "admin"

  // Determine which store's inventory to use
  const editingStoreId = editing
    ? typeof editing.store === "string"
      ? editing.store
      : (editing.store?._id ?? "")
    : ""

  const activeStoreId = editing
    ? editingStoreId
    : isAdmin
      ? selectedStoreId
      : session?.store || ""

  const registersTax =
    !!einvoicing?.enabled && einvoicing.stores.includes(activeStoreId)

  const { data: activeStore } = useStore(activeStoreId)
  const create = useCreateSale()
  const update = useUpdateSale()
  const formRef = useRef(form)

  useEffect(() => {
    formRef.current = form
  })

  // Clean up object URLs on unmount
  useEffect(() => {
    return () => {
      formRef.current.items.forEach((item) => {
        if (item.previewUrl) {
          URL.revokeObjectURL(item.previewUrl)
        }
      })
    }
  }, [])

  // Build flattened list of store variants for the dropdown
  const storeVariants = useMemo(() => {
    if (!products) return []
    const variantMap = new Map<string, StoreVariant>()

    const items = (activeStore?.items || []) as Array<{
      item_id: string | { _id: string; name?: string }
      quantity: number
      price?: number
    }>

    for (const item of items) {
      const productId =
        typeof item.item_id === "string"
          ? item.item_id
          : (item.item_id?._id ?? "")
      if (!productId || item.quantity <= 0) continue
      const product = products.find((p) => p._id === productId)
      if (!product) continue

      const price = item.price ?? 0
      const key = `${productId}|${price}`
      variantMap.set(key, {
        key,
        productId,
        name: product.name,
        code: product.code,
        image: product.image,
        price,
        currency: getPriceCurrency(product, price),
        quantity: item.quantity,
      })
    }

    // For editing: ensure sale items' variants remain selectable
    if (editing) {
      for (const saleItem of editing.items) {
        const productId = getItemId(saleItem.item_id)
        const product = products.find((p) => p._id === productId)
        if (!product) continue
        const price = saleItem.price ?? 0
        const key = `${productId}|${price}`
        if (!variantMap.has(key)) {
          variantMap.set(key, {
            key,
            productId,
            name: product.name,
            code: product.code,
            image: product.image,
            price,
            currency: getPriceCurrency(product, price),
            quantity: 0,
          })
        }
      }
    }

    return Array.from(variantMap.values()).sort(
      (a, b) => a.name.localeCompare(b.name) || a.price - b.price
    )
  }, [products, activeStore, editing])

  // Build a quick lookup map for validation
  const variantByKey = useMemo(() => {
    const map = new Map<string, StoreVariant>()
    for (const v of storeVariants) {
      map.set(v.key, v)
    }
    return map
  }, [storeVariants])

  const activeStoreName =
    activeStore?.name ?? activeStoreId ?? t("Not assigned")

  function setField<Key extends keyof SaleFormState>(
    key: Key,
    value: SaleFormState[Key]
  ) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  function setItemField(
    index: number,
    key: keyof SaleItemForm,
    value: string | File | null
  ) {
    setForm((prev) => {
      const items = [...prev.items]
      items[index] = { ...items[index], [key]: value }
      return { ...prev, items }
    })
  }

  function handleVariantChange(index: number, variantKey: string) {
    const [productId, price] = variantKey.split("|")
    setForm((prev) => {
      const items = [...prev.items]
      items[index] = {
        ...items[index],
        item_id: productId || "",
        storePrice: price || "",
      }
      return { ...prev, items }
    })
  }

  function handleImageChange(index: number, file: File | null) {
    setForm((prev) => {
      const items = [...prev.items]
      const prevItem = items[index]
      if (prevItem.previewUrl) {
        URL.revokeObjectURL(prevItem.previewUrl)
      }
      items[index] = {
        ...prevItem,
        imageFile: file,
        image: file ? "" : prevItem.image,
        previewUrl: file ? URL.createObjectURL(file) : undefined,
      }
      return { ...prev, items }
    })
  }

  function clearImage(index: number) {
    setForm((prev) => {
      const items = [...prev.items]
      const prevItem = items[index]
      if (prevItem.previewUrl) {
        URL.revokeObjectURL(prevItem.previewUrl)
      }
      items[index] = {
        ...prevItem,
        imageFile: null,
        image: "",
        previewUrl: undefined,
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
      const item = prev.items[index]
      if (item.previewUrl) {
        URL.revokeObjectURL(item.previewUrl)
      }
      const items = prev.items.filter((_, i) => i !== index)
      return { ...prev, items }
    })
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    // Creating a sale always requires a store; editing relies on the sale's own store
    if (!editing && !activeStoreId) {
      setError(
        isAdmin
          ? t("Choose a store")
          : t("Your account is not assigned to a store. Contact an admin.")
      )
      return
    }
    const validItems = form.items.filter(
      (i) => i.item_id && Number(i.quantity) > 0
    )
    if (validItems.length === 0) {
      setError(t("Add at least one item with a quantity"))
      return
    }

    // Validate that at least one price field is filled per item
    for (const item of validItems) {
      const hasPrice =
        Number(item.eur) > 0 ||
        Number(item.usd) > 0 ||
        Number(item.birr) > 0 ||
        Number(item.visa) > 0 ||
        Number(item.gbp) > 0
      if (!hasPrice) {
        const productName =
          products?.find((p) => p._id === item.item_id)?.name || item.item_id
        setError(
          t("{0}: fill in what was paid, in at least one currency", productName)
        )
        return
      }
    }

    // Validate stock availability (skip for admins when editing — backend handles it)
    if (!isAdmin || !editing) {
      for (const item of validItems) {
        const key = `${item.item_id}|${item.storePrice}`
        const variant = variantByKey.get(key)
        const available = variant?.quantity ?? 0
        const requested = Number(item.quantity)
        if (requested > available) {
          const productName = variant?.name || item.item_id
          setError(
            t(
              "{0}: {1} asked for, but the store has only {2}",
              productName,
              requested,
              available
            )
          )
          return
        }
      }
    }

    const customerTin = form.customerTin.trim()
    if (registersTax && customerTin && !/^\d{10}$/.test(customerTin)) {
      setError(t("The customer's TIN must be 10 digits"))
      return
    }

    if (!session?.id) {
      setError(t("You are signed out. Sign in again."))
      return
    }

    const payload = toPayload(
      form,
      editing,
      isAdmin ? selectedStoreId : undefined
    )
    if (registersTax) {
      payload.customerName = form.customerName.trim()
      payload.customerTin = customerTin
    }
    if (!editing) payload.clientRef = clientRef
    const fd = new FormData()
    fd.append("data", JSON.stringify(payload))

    form.items.forEach((item, index) => {
      if (item.imageFile) {
        fd.append(`image_${index}`, item.imageFile)
      }
    })

    if (editing) {
      update.mutate(
        { id: editing._id, payload: fd },
        {
          onSuccess: (sale) => onSuccess?.(sale),
          onError: (err) => setError(err.message),
        }
      )
      return
    }

    create.mutate(fd, {
      onSuccess: (sale) => onSuccess?.(sale),
      onError: (err) => setError(err.message),
    })
  }

  const isPending = create.isPending || update.isPending

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-auto sm:max-w-4xl">
        <DialogHeader>
          <DialogTitle>{editing ? t("Edit sale") : t("Add sale")}</DialogTitle>
          <DialogDescription>
            {t("Fill in what was paid in each currency")}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            {!editing && isAdmin ? (
              <SelectField
                label={t("Store")}
                placeholder={t("Choose a store")}
                value={selectedStoreId}
                onChange={setSelectedStoreId}
                options={(allStores ?? []).map((s) => ({
                  value: s._id,
                  label: s.name,
                }))}
              />
            ) : (
              <Field label={t("Store")} value={activeStoreName} disabled />
            )}
            {editing ? (
              <Field
                label={t("Sale date")}
                type="date"
                value={form.date}
                onChange={(e) => setField("date", e.target.value)}
              />
            ) : null}
            <Field
              label={t("Remarks (optional)")}
              className={editing ? "sm:col-span-2" : undefined}
              value={form.remarks}
              onChange={(e) => setField("remarks", e.target.value)}
            />
            {registersTax ? (
              <>
                <Field
                  label={t("Customer name (optional)")}
                  value={form.customerName}
                  onChange={(e) => setField("customerName", e.target.value)}
                />
                <Field
                  label={t("Customer TIN (optional)")}
                  inputMode="numeric"
                  value={form.customerTin}
                  onChange={(e) => setField("customerTin", e.target.value)}
                />
              </>
            ) : null}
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
              <span>{t("Quantity")}</span>
              {CURRENCY_FIELDS.map(({ key, label }) => (
                <span key={key}>{label}</span>
              ))}
            </div>

            <ul className="divide-y divide-border sm:divide-y-0">
              {form.items.map((item, index) => {
                const preview =
                  item.previewUrl ||
                  (item.image ? getProductImageUrl(item.image) : undefined)
                const inStore = variantByKey.get(
                  `${item.item_id}|${item.storePrice}`
                )?.quantity
                const name = t("Item {0}", index + 1)

                return (
                  <li
                    key={index}
                    className={cn(ROW, "items-start py-3 sm:py-1")}
                  >
                    {preview ? (
                      <div className="relative size-10">
                        <img
                          src={preview}
                          alt={`${name}, photo`}
                          className="size-full rounded-lg border border-border object-cover"
                        />
                        <button
                          type="button"
                          aria-label={t("{0}, remove the photo", name)}
                          onClick={() => clearImage(index)}
                          className="absolute -top-1.5 -right-1.5 flex size-5 items-center justify-center rounded-full border border-border bg-popover text-foreground outline-none hover:text-destructive focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <X aria-hidden className="size-3" />
                        </button>
                      </div>
                    ) : (
                      <label
                        title={t("Add a photo")}
                        className="flex size-10 cursor-pointer items-center justify-center rounded-lg border border-dashed border-input text-muted-foreground transition-colors focus-within:ring-2 focus-within:ring-ring hover:bg-accent hover:text-foreground"
                      >
                        <ImagePlus
                          aria-hidden
                          strokeWidth={1.5}
                          className="size-4"
                        />
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          aria-label={t("{0}, add a photo", name)}
                          className="sr-only"
                          onChange={(e) => {
                            const file = e.target.files?.[0] || null
                            if (file && file.size > 2 * 1024 * 1024) {
                              setError(
                                t("Each image must be smaller than 2 MB")
                              )
                              return
                            }
                            handleImageChange(index, file)
                          }}
                        />
                      </label>
                    )}

                    <div className="min-w-0 max-sm:col-span-4">
                      <VariantSearchSelect
                        label={t("{0}, product", name)}
                        variants={storeVariants}
                        value={`${item.item_id}|${item.storePrice}`}
                        onChange={(v) => handleVariantChange(index, v)}
                      />
                      {inStore !== undefined ? (
                        <p className="mt-1 text-xs text-muted-foreground">
                          {t("{0} left in the store", inStore)}
                        </p>
                      ) : null}
                    </div>

                    <Amount
                      label={t("Quantity")}
                      name={name}
                      min="1"
                      max={inStore}
                      className="max-sm:order-1"
                      value={item.quantity}
                      onChange={(value) =>
                        setItemField(index, "quantity", value)
                      }
                    />
                    {CURRENCY_FIELDS.map(({ key, label, phone }) => (
                      <Amount
                        key={key}
                        label={label}
                        name={name}
                        min="0"
                        step="0.01"
                        placeholder="0"
                        className={phone}
                        value={item[key]}
                        onChange={(value) => setItemField(index, key, value)}
                      />
                    ))}

                    <RemoveLine
                      label={t("Remove item {0}", index + 1)}
                      disabled={form.items.length <= 1}
                      onClick={() => removeItem(index)}
                    />
                  </li>
                )
              })}
            </ul>

            <div className="mt-2 flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={addItem}
                disabled={storeVariants.length === 0}
              >
                <Plus data-icon="inline-start" />
                {t("Add item")}
              </Button>
              {storeVariants.length === 0 && !editing ? (
                <p className="text-xs text-muted-foreground">
                  {activeStoreId
                    ? t("This store has no products")
                    : t("Choose a store to see its products")}
                </p>
              ) : null}
            </div>
          </section>

          <ErrorText>{error}</ErrorText>
          <FormButtons
            submitLabel={editing ? t("Save") : t("Add sale")}
            pending={isPending}
            onCancel={() => onOpenChange(false)}
          />
        </form>
      </DialogContent>
    </Dialog>
  )
}
