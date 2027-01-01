import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Trash2, ImagePlus, X } from "lucide-react"
import {
  Dialog,
  DialogContent,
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
import { useCategories } from "@/features/categories/hooks"
import { useSubCategories } from "@/features/sub-categories/hooks"
import { useCreateProductGroup, useUpdateProductGroup } from "../hooks"
import type { ProductGroup, ProductGroupPayload } from "../types"
import { t } from "@/lib/i18n"

interface ProductGroupFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  editing?: ProductGroup | null
  onSuccess?: () => void
}

type GroupItemForm = {
  _key: string
  name: string
  quantity: string
  image: string
  category: string
  subCategory: string
}

type ProductGroupFormState = {
  name: string
  category: string
  subCategory: string
  image: string
  items: GroupItemForm[]
}

let keyCounter = 0
function nextKey(): string {
  return `row-${++keyCounter}`
}

function createEmptyItem(): GroupItemForm {
  return {
    _key: nextKey(),
    name: "",
    quantity: "1",
    image: "",
    category: "",
    subCategory: "",
  }
}

const initialState: ProductGroupFormState = {
  name: "",
  category: "",
  subCategory: "",
  image: "",
  items: [createEmptyItem()],
}

function getId(value: string | { _id: string } | undefined | null): string {
  if (!value) return ""
  if (typeof value === "string") return value
  return value._id ?? ""
}

function getProductImage(
  product: string | { _id: string; image?: string } | undefined | null
): string {
  if (!product) return ""
  if (typeof product === "string") return ""
  return product.image ?? ""
}

function getInitialState(editing?: ProductGroup | null): ProductGroupFormState {
  if (!editing) {
    return { ...initialState, items: [createEmptyItem()] }
  }

  return {
    name: editing.name ?? "",
    category: getId(editing.category),
    subCategory: getId(editing.subCategory),
    image: editing.image ?? "",
    items: editing.items.length
      ? editing.items.map((i) => ({
          _key: nextKey(),
          name: typeof i.product === "object" ? (i.product.name ?? "") : "",
          quantity: String(i.quantity),
          image: getProductImage(i.product),
          category:
            typeof i.product === "object" ? getId(i.product.category) : "",
          subCategory:
            typeof i.product === "object" ? getId(i.product.subCategory) : "",
        }))
      : [createEmptyItem()],
  }
}

function toPayload(form: ProductGroupFormState): ProductGroupPayload {
  return {
    name: form.name.trim(),
    category: form.category.trim() || undefined,
    subCategory: form.subCategory.trim() || undefined,
    image: form.image.trim() || undefined,
    items: form.items
      .filter((i) => i.name.trim() && Number(i.quantity) > 0)
      .map((i) => ({
        name: i.name.trim(),
        quantity: Number(i.quantity),
        image: i.image.trim() || undefined,
        category: i.category.trim() || undefined,
        subCategory: i.subCategory.trim() || undefined,
      })),
  }
}

export function ProductGroupForm({
  open,
  onOpenChange,
  editing,
  onSuccess,
}: ProductGroupFormProps) {
  const [form, setForm] = useState<ProductGroupFormState>(() =>
    getInitialState(editing)
  )
  const [error, setError] = useState<string | null>(null)
  const { data: categories } = useCategories()
  const { data: allSubCategories } = useSubCategories()
  const create = useCreateProductGroup()
  const update = useUpdateProductGroup()

  const prevEditingRef = useRef<string | null>(null)
  const editingId = editing?._id ?? null
  if (prevEditingRef.current !== editingId) {
    prevEditingRef.current = editingId
    if (open) {
      setForm(getInitialState(editing))
      setError(null)
    }
  }

  function setField<Key extends keyof ProductGroupFormState>(
    key: Key,
    value: ProductGroupFormState[Key]
  ) {
    setForm((prev) => {
      const next = { ...prev, [key]: value }
      if (key === "category") {
        next.subCategory = ""
      }
      return next
    })
  }

  function setItemField(
    rowKey: string,
    key: keyof Omit<GroupItemForm, "_key">,
    value: string
  ) {
    setForm((prev) => {
      const items = prev.items.map((item) => {
        if (item._key !== rowKey) return item
        const next = { ...item, [key]: value }
        if (key === "category") {
          next.subCategory = ""
        }
        return next
      })
      return { ...prev, items }
    })
  }

  function setItemImage(rowKey: string, image: string) {
    setForm((prev) => {
      const items = prev.items.map((item) =>
        item._key === rowKey ? { ...item, image } : item
      )
      return { ...prev, items }
    })
  }

  function addItem() {
    setForm((prev) => ({
      ...prev,
      items: [...prev.items, createEmptyItem()],
    }))
  }

  function removeItem(rowKey: string) {
    setForm((prev) => {
      if (prev.items.length <= 1) return prev
      const items = prev.items.filter((item) => item._key !== rowKey)
      return { ...prev, items }
    })
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!form.name.trim()) {
      setError(t("Group name is required."))
      return
    }

    const validItems = form.items.filter(
      (i) => i.name.trim() && Number(i.quantity) > 0
    )
    if (validItems.length === 0) {
      setError(t("Please add at least one valid product."))
      return
    }

    const payload = toPayload(form)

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
      <DialogContent className="max-h-[90vh] w-full overflow-auto sm:max-w-[600px] md:max-w-[800px]">
        <DialogHeader>
          <DialogTitle>
            {editing ? t("Edit Product Group") : t("Add Product Group")}
          </DialogTitle>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          className="mt-2 flex w-full flex-col gap-5"
        >
          {error ? (
            <p className="text-sm font-medium text-destructive" role="alert">
              {error}
            </p>
          ) : null}

          <div className="grid gap-2">
            <Label htmlFor="group-name">{t("Name")}</Label>
            <Input
              id="group-name"
              placeholder={t("Group name")}
              value={form.name}
              onChange={(e) => setField("name", e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label>{t("Group Image")}</Label>
            <div className="flex items-center gap-3">
              {form.image ? (
                <div className="relative">
                  <img
                    src={form.image}
                    alt="Preview"
                    className="h-20 w-20 rounded-md border object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setField("image", "")}
                    className="text-destructive-foreground absolute -top-2 -right-2 flex h-5 w-5 items-center justify-center rounded-full bg-destructive"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ) : null}
              <label className="flex cursor-pointer items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm hover:bg-accent">
                <ImagePlus className="h-4 w-4" />
                {form.image ? t("Change Image") : t("Upload Image")}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0]
                    if (!file) return
                    if (file.size > 2 * 1024 * 1024) {
                      setError(t("Image must be smaller than 2MB"))
                      return
                    }
                    const reader = new FileReader()
                    reader.onloadend = () => {
                      setField("image", reader.result as string)
                    }
                    reader.readAsDataURL(file)
                  }}
                />
              </label>
            </div>
          </div>

          <div className="space-y-3">
            <Label className="block border-b pb-1.5 text-sm font-medium">
              {t("Products")}
            </Label>

            <div className="flex flex-col gap-3">
              {form.items.map((item) => {
                const itemSubs = (allSubCategories ?? []).filter(
                  (sc) => getId(sc.category) === item.category
                )
                return (
                  <div
                    key={item._key}
                    className="grid grid-cols-1 items-start gap-3 rounded-lg border p-3 sm:grid-cols-[1fr_100px_40px]"
                  >
                    {/* Left column: name row + category row */}
                    <div className="grid gap-2">
                      {/* Name + image on same row */}
                      <div className="grid gap-1">
                        <Label className="text-xs text-muted-foreground">
                          {t("Product Name")}
                        </Label>
                        <div className="flex items-center gap-2">
                          <label className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-input bg-background hover:bg-accent">
                            <ImagePlus className="h-4 w-4" />
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0]
                                if (!file) return
                                if (file.size > 2 * 1024 * 1024) {
                                  setError(t("Image must be smaller than 2MB"))
                                  return
                                }
                                const reader = new FileReader()
                                reader.onloadend = () => {
                                  setItemImage(
                                    item._key,
                                    reader.result as string
                                  )
                                }
                                reader.readAsDataURL(file)
                              }}
                            />
                          </label>
                          {item.image ? (
                            <div className="relative shrink-0">
                              <img
                                src={item.image}
                                alt="Preview"
                                className="h-9 w-9 rounded-md border object-cover"
                              />
                              <button
                                type="button"
                                onClick={() => setItemImage(item._key, "")}
                                className="text-destructive-foreground absolute -top-1.5 -right-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-destructive"
                              >
                                <X className="h-2.5 w-2.5" />
                              </button>
                            </div>
                          ) : null}
                          <Input
                            type="text"
                            placeholder={t("Enter product name")}
                            value={item.name}
                            onChange={(e) =>
                              setItemField(item._key, "name", e.target.value)
                            }
                            className="flex-1"
                          />
                        </div>
                      </div>

                      {/* Category + SubCategory row */}
                      <div className="grid grid-cols-2 gap-2">
                        <div className="grid gap-1">
                          <Label className="text-xs text-muted-foreground">
                            {t("Category")}
                          </Label>
                          <Select
                            value={item.category}
                            onValueChange={(v) =>
                              setItemField(item._key, "category", v)
                            }
                          >
                            <SelectTrigger className="h-9 w-full text-xs">
                              <SelectValue placeholder={t("Select")} />
                            </SelectTrigger>
                            <SelectContent>
                              {categories?.map((c) => (
                                <SelectItem key={c._id} value={c._id}>
                                  {c.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="grid gap-1">
                          <Label className="text-xs text-muted-foreground">
                            {t("Sub Category")}
                          </Label>
                          <Select
                            value={item.subCategory}
                            onValueChange={(v) =>
                              setItemField(item._key, "subCategory", v)
                            }
                            disabled={!item.category}
                          >
                            <SelectTrigger className="h-9 w-full text-xs">
                              <SelectValue
                                placeholder={
                                  item.category
                                    ? t("Select")
                                    : t("Category first")
                                }
                              />
                            </SelectTrigger>
                            <SelectContent>
                              {itemSubs.map((sc) => (
                                <SelectItem key={sc._id} value={sc._id}>
                                  {sc.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>

                    {/* Quantity */}
                    <div className="grid gap-1">
                      <Label className="text-xs text-muted-foreground">
                        {t("Qty")}
                      </Label>
                      <Input
                        type="number"
                        min="1"
                        placeholder="1"
                        value={item.quantity}
                        onChange={(e) =>
                          setItemField(item._key, "quantity", e.target.value)
                        }
                      />
                    </div>

                    {/* Remove */}
                    <div className="flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 text-muted-foreground hover:text-destructive"
                        onClick={() => removeItem(item._key)}
                        disabled={form.items.length <= 1}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )
              })}
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-1"
              onClick={addItem}
            >
              {t("+ Add Product")}
            </Button>
          </div>

          <div className="mt-2 flex justify-end gap-2 border-t pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("Cancel")}
            </Button>
            <Button type="submit" pending={isPending}>
              {editing ? t("Update") : t("Create")}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
