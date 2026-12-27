import { useState, useMemo, useRef, useEffect } from "react"
import { FormActions } from "@/components/ui/form-actions"
import { Button } from "@/components/ui/button"
import { DateInput } from "@/components/ui/date-input"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Search, Check, ImagePlus, Minus, Plus, Trash2, X } from "lucide-react"
import { formatAmount } from "@/lib/format"
import { useAuthSession } from "@/hooks/use-auth-session.ts"
import { useProducts } from "@/features/products/hooks"
import { getProductImageUrl, getPriceCurrency } from "@/features/products/utils"
import { useStore, useStores } from "@/features/stores/hooks"
import { useCreateSale, useUpdateSale } from "../hooks"
import { useEInvoicingStatus } from "@/features/einvoices/hooks"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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

const PAID_CURRENCIES = [
  { field: "birr", label: t("Birr") },
  { field: "usd", label: "USD" },
  { field: "eur", label: "EUR" },
  { field: "visa", label: t("USD Visa") },
  { field: "gbp", label: "GBP" },
] as const

function QuantityStepper({
  value,
  max,
  onChange,
}: {
  value: string
  max?: number
  onChange: (value: string) => void
}) {
  const count = Number(value) || 0
  const stepClass =
    "flex size-11 items-center justify-center outline-none transition-colors focus-visible:bg-muted active:bg-muted disabled:opacity-40"
  return (
    <div className="grid gap-2">
      <span className="text-[13px] font-medium">
        {t("Quantity")}
        {max != null ? (
          <span className="font-normal text-muted-foreground">
            {" "}
            {t("of {0}", max)}
          </span>
        ) : null}
      </span>
      <div className="flex w-fit items-center overflow-hidden rounded-lg border border-input dark:bg-input/30">
        <button
          type="button"
          aria-label={t("One fewer")}
          disabled={count <= 1}
          onClick={() => onChange(String(count - 1))}
          className={stepClass}
        >
          <Minus className="size-4" />
        </button>
        <input
          type="number"
          min="1"
          max={max}
          inputMode="numeric"
          aria-label={t("Quantity")}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-11 w-12 bg-transparent text-center font-mono text-base tabular-nums outline-none focus-visible:bg-muted"
        />
        <button
          type="button"
          aria-label={t("One more")}
          disabled={max != null && count >= max}
          onClick={() => onChange(String(count + 1))}
          className={stepClass}
        >
          <Plus className="size-4" />
        </button>
      </div>
    </div>
  )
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
  image?: string
  price: number
  currency?: string
  quantity: number
}

function VariantSearchSelect({
  variants,
  value,
  onChange,
}: {
  variants: StoreVariant[]
  value: string
  onChange: (key: string) => void
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const containerRef = useRef<HTMLDivElement>(null)

  const selectedVariant = variants.find((v) => v.key === value)

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return variants
    return variants.filter((v) => v.name.toLowerCase().includes(q))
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
    : value
      ? t("Select product")
      : t("Select product")
  const selectedImage = selectedVariant?.image

  return (
    <div ref={containerRef} className="relative">
      <Button
        type="button"
        variant="outline"
        className="w-full justify-start font-normal"
        onClick={() => {
          setOpen((v) => !v)
          if (!open) setQuery("")
        }}
      >
        {selectedVariant ? (
          <div className="flex items-center gap-2 overflow-hidden">
            {selectedImage ? (
              <img
                src={getProductImageUrl(selectedImage)}
                alt=""
                className="h-5 w-5 shrink-0 rounded object-cover"
              />
            ) : (
              <div className="h-5 w-5 shrink-0 rounded bg-muted" />
            )}
            <span className="truncate">{selectedLabel}</span>
          </div>
        ) : (
          <span className="text-muted-foreground">{selectedLabel}</span>
        )}
      </Button>

      {open && (
        <div className="absolute z-50 mt-1 w-full rounded-md border bg-popover shadow-md">
          <div className="flex items-center gap-2 border-b px-2 py-1.5">
            <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
            <Input
              type="text"
              placeholder={t("Search products")}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="h-8 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
              autoFocus
            />
          </div>
          <div className="max-h-60 overflow-auto py-1">
            {filtered.length === 0 ? (
              <p className="px-3 py-2 text-sm text-muted-foreground">
                {t("No products found.")}
              </p>
            ) : (
              filtered.map((v) => {
                const isSelected = v.key === value
                return (
                  <button
                    key={v.key}
                    type="button"
                    className={`flex w-full items-center gap-2 px-3 py-2 text-sm hover:bg-accent hover:text-accent-foreground ${
                      isSelected ? "bg-accent text-accent-foreground" : ""
                    }`}
                    onClick={() => {
                      onChange(v.key)
                      setOpen(false)
                      setQuery("")
                    }}
                  >
                    {v.image ? (
                      <img
                        src={getProductImageUrl(v.image)}
                        alt=""
                        className="h-6 w-6 shrink-0 rounded object-cover"
                      />
                    ) : (
                      <div className="h-6 w-6 shrink-0 rounded bg-muted" />
                    )}
                    <span className="flex-1 truncate text-left">
                      {v.name} ({v.price}
                      {v.currency ? " " + v.currency : ""})
                    </span>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {t("({0} in stock)", v.quantity)}
                    </span>
                    {isSelected ? <Check className="h-4 w-4 shrink-0" /> : null}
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
          ? t("Please select a store.")
          : t("Your account is not assigned to a store. Contact an admin.")
      )
      return
    }
    const validItems = form.items.filter(
      (i) => i.item_id && Number(i.quantity) > 0
    )
    if (validItems.length === 0) {
      setError(t("Please add at least one valid item."))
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
          t(
            "{0}: at least one of the five price fields (EUR, USD, BIRR, VISA, GBP) must be filled.",
            productName
          )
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
              "{0}: requested {1} but only {2} available in store.",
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
      setError(t("The customer's TIN must be 10 digits."))
      return
    }

    if (!session?.id) {
      setError(t("You must be logged in."))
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
  const paid = PAID_CURRENCIES.flatMap(({ field, label }) => {
    const total = form.items.reduce(
      (sum, i) => sum + (Number(i[field]) || 0),
      0
    )
    return total > 0 ? `${formatAmount(total)} ${label}` : []
  })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] w-full overflow-auto sm:max-w-[900px]">
        <DialogHeader>
          <DialogTitle>{editing ? t("Edit sale") : t("New sale")}</DialogTitle>
          <DialogDescription>
            {editing
              ? t("Change what was recorded")
              : t("The invoice number is added when you save")}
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
            {editing ? (
              <div className="rounded-md border border-input bg-muted px-3 py-2 text-sm text-muted-foreground">
                {activeStoreName}
              </div>
            ) : isAdmin ? (
              <Select
                value={selectedStoreId}
                onValueChange={setSelectedStoreId}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("Select a store")} />
                </SelectTrigger>
                <SelectContent>
                  {allStores?.map((s) => (
                    <SelectItem key={s._id} value={s._id}>
                      {s.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <div className="rounded-md border border-input bg-muted px-3 py-2 text-sm text-muted-foreground">
                {activeStoreName}
              </div>
            )}
          </div>

          {editing && (
            <div className="grid gap-2">
              <Label htmlFor="sale-date">{t("Sale date")}</Label>
              <DateInput
                id="sale-date"
                value={form.date}
                onChange={(value) => setField("date", value)}
              />
            </div>
          )}

          <div className="grid gap-2">
            <Label htmlFor="sale-remarks">{t("Remarks")}</Label>
            <Input
              id="sale-remarks"
              placeholder={t("Optional")}
              value={form.remarks}
              onChange={(e) => setField("remarks", e.target.value)}
            />
          </div>

          {registersTax ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="grid gap-2">
                <Label htmlFor="customer-name">
                  {t("Customer name (optional)")}
                </Label>
                <Input
                  id="customer-name"
                  value={form.customerName}
                  onChange={(e) => setField("customerName", e.target.value)}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="customer-tin">
                  {t("Customer TIN (optional)")}
                </Label>
                <Input
                  id="customer-tin"
                  inputMode="numeric"
                  value={form.customerTin}
                  onChange={(e) => setField("customerTin", e.target.value)}
                />
              </div>
            </div>
          ) : null}

          <Label>{t("Items")}</Label>

          {form.items.map((item, index) => {
            const preview =
              item.previewUrl ||
              (item.image ? getProductImageUrl(item.image) : undefined)

            const photoTrigger = preview ? (
              <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-md border">
                <img
                  src={preview}
                  alt=""
                  className="h-full w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => clearImage(index)}
                  className="text-destructive-foreground absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-destructive"
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </div>
            ) : (
              <label className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-dashed border-muted-foreground/40 transition-colors hover:border-muted-foreground hover:bg-accent">
                <ImagePlus className="h-4 w-4 text-muted-foreground/60" />
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0] || null
                    if (file && file.size > 2 * 1024 * 1024) {
                      setError(t("Each image must be smaller than 2MB"))
                      return
                    }
                    handleImageChange(index, file)
                  }}
                />
              </label>
            )

            const qtyInput = (
              <div className="grid gap-0.5">
                <Label className="text-[10px] leading-none">
                  {t("Qty")}
                  {item.item_id && item.storePrice && (
                    <span className="ml-0.5 text-muted-foreground">
                      /
                      {variantByKey.get(`${item.item_id}|${item.storePrice}`)
                        ?.quantity ?? 0}
                    </span>
                  )}
                </Label>
                <Input
                  type="number"
                  min="1"
                  max={
                    variantByKey.get(`${item.item_id}|${item.storePrice}`)
                      ?.quantity ?? undefined
                  }
                  value={item.quantity}
                  onChange={(e) =>
                    setItemField(index, "quantity", e.target.value)
                  }
                  className="h-8 px-1.5 text-xs"
                />
              </div>
            )

            const eurInput = (
              <div className="grid gap-0.5">
                <Label className="text-[10px] leading-none">EUR</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  aria-label={t("Paid in EUR")}
                  placeholder="0"
                  value={item.eur}
                  onChange={(e) => setItemField(index, "eur", e.target.value)}
                  className="h-8 px-1.5 text-xs"
                />
              </div>
            )

            const usdInput = (
              <div className="grid gap-0.5">
                <Label className="text-[10px] leading-none">USD</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  aria-label={t("Paid in USD")}
                  placeholder="0"
                  value={item.usd}
                  onChange={(e) => setItemField(index, "usd", e.target.value)}
                  className="h-8 px-1.5 text-xs"
                />
              </div>
            )

            const birrInput = (
              <div className="grid gap-0.5">
                <Label className="text-[10px] leading-none">{t("Birr")}</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  aria-label={t("Paid in Birr")}
                  placeholder="0"
                  value={item.birr}
                  onChange={(e) => setItemField(index, "birr", e.target.value)}
                  className="h-8 px-1.5 text-xs"
                />
              </div>
            )

            const visaInput = (
              <div className="grid gap-0.5">
                <Label className="text-[10px] leading-none">
                  {t("USD Visa")}
                </Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  aria-label={t("Paid in USD by Visa")}
                  placeholder="0"
                  value={item.visa}
                  onChange={(e) => setItemField(index, "visa", e.target.value)}
                  className="h-8 px-1.5 text-xs"
                />
              </div>
            )

            const gbpInput = (
              <div className="grid gap-0.5">
                <Label className="text-[10px] leading-none">GBP</Label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  aria-label={t("Paid in GBP")}
                  placeholder="0"
                  value={item.gbp}
                  onChange={(e) => setItemField(index, "gbp", e.target.value)}
                  className="h-8 px-1.5 text-xs"
                />
              </div>
            )

            return (
              <div key={index}>
                {/* Mobile layout */}
                <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-3 sm:hidden">
                  <div className="flex items-end gap-2">
                    <div className="grid min-w-0 flex-1 gap-2">
                      <Label className="text-[13px]">{t("Product")}</Label>
                      <VariantSearchSelect
                        variants={storeVariants}
                        value={`${item.item_id}|${item.storePrice}`}
                        onChange={(v) => handleVariantChange(index, v)}
                      />
                    </div>
                    {form.items.length > 1 ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={t("Remove item {0}", index + 1)}
                        onClick={() => removeItem(index)}
                        className="text-destructive"
                      >
                        <Trash2 strokeWidth={1.5} />
                      </Button>
                    ) : null}
                  </div>
                  <div className="flex items-end justify-between gap-3">
                    <QuantityStepper
                      value={item.quantity}
                      max={
                        variantByKey.get(`${item.item_id}|${item.storePrice}`)
                          ?.quantity
                      }
                      onChange={(v) => setItemField(index, "quantity", v)}
                    />
                    <div className="grid justify-items-end gap-2">
                      <span className="text-[13px] font-medium">
                        {t("Photo")}
                      </span>
                      <div className="flex size-11 items-center justify-center *:size-11">
                        {photoTrigger}
                      </div>
                    </div>
                  </div>
                  <fieldset className="grid grid-cols-3 gap-x-2 gap-y-3 [&_label]:text-xs [&_label]:font-normal [&_label]:text-muted-foreground">
                    <legend className="mb-2 text-[13px] font-medium">
                      {t("Paid")}
                    </legend>
                    {birrInput}
                    {usdInput}
                    {eurInput}
                    {visaInput}
                    {gbpInput}
                  </fieldset>
                </div>

                {/* Desktop layout */}
                <div className="hidden sm:grid sm:grid-cols-[40px_1fr_52px_56px_56px_56px_56px_56px_28px] sm:items-center sm:gap-2">
                  <div className="flex items-center justify-center">
                    {photoTrigger}
                  </div>
                  <div className="grid min-w-0 gap-0.5">
                    <Label className="text-[10px] leading-none">
                      {t("Product")}
                    </Label>
                    <VariantSearchSelect
                      variants={storeVariants}
                      value={`${item.item_id}|${item.storePrice}`}
                      onChange={(v) => handleVariantChange(index, v)}
                    />
                  </div>
                  {qtyInput}
                  {eurInput}
                  {usdInput}
                  {birrInput}
                  {visaInput}
                  {gbpInput}
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => removeItem(index)}
                    disabled={form.items.length <= 1}
                    className="h-8 w-8"
                  >
                    <span className="text-destructive">×</span>
                  </Button>
                </div>
              </div>
            )
          })}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addItem}
            disabled={storeVariants.length === 0}
          >
            <Plus />
            {t("Add item")}
          </Button>

          {storeVariants.length === 0 && !editing && (
            <p className="text-xs text-muted-foreground">
              {activeStoreId
                ? t("This store has no products in stock")
                : t("Choose a store to see its products")}
            </p>
          )}

          <FormActions
            summary={
              paid.length > 0 ? (
                <p className="flex items-baseline justify-between gap-4 text-sm">
                  <span className="text-muted-foreground">{t("Paid")}</span>
                  <span className="text-right font-mono font-medium tabular-nums">
                    {paid.join(" + ")}
                  </span>
                </p>
              ) : null
            }
          >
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
                  : t("Save sale")}
            </Button>
          </FormActions>
        </form>
      </DialogContent>
    </Dialog>
  )
}
