import { useMemo, useState } from "react"
import { ProductTable } from "../components/ProductTable"
import { ProductForm } from "../components/ProductForm"
import { FilterSelect, PageHeader } from "@/components/erp"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Plus, Search } from "lucide-react"
import { useViewState } from "@/lib/view-state"
import { useProducts } from "../hooks"
import { useCategories } from "@/features/categories/hooks"
import { useSubCategories } from "@/features/sub-categories/hooks"
import type { Product } from "../types"
import { matchesProduct } from "../utils"
import { t } from "@/lib/i18n"

function getCategoryId(product: Product): string {
  if (!product.category) return ""
  return typeof product.category === "string"
    ? product.category
    : product.category._id
}

function getSubCategoryId(product: Product): string {
  if (!product.subCategory) return ""
  return typeof product.subCategory === "string"
    ? product.subCategory
    : product.subCategory._id
}

export function ProductPage() {
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Product | null>(null)
  const [searchQuery, setSearchQuery] = useViewState("name", "")
  const [selectedCategory, setSelectedCategory] = useViewState(
    "category",
    "all"
  )
  const [selectedSubCategory, setSelectedSubCategory] = useViewState(
    "subcategory",
    "all"
  )

  const { data: products, isLoading, error, refetch } = useProducts()
  const { data: categories } = useCategories()
  const { data: subCategories } = useSubCategories()

  const visibleSubCategories = useMemo(() => {
    if (!subCategories) return []
    if (selectedCategory === "all") return subCategories
    return subCategories.filter((sc) => sc.categoryId === selectedCategory)
  }, [subCategories, selectedCategory])

  const filteredProducts = useMemo(() => {
    if (!products) return []
    let result = products

    if (searchQuery.trim()) {
      result = result.filter((p) => matchesProduct(p, searchQuery))
    }

    if (selectedCategory && selectedCategory !== "all") {
      result = result.filter((p) => getCategoryId(p) === selectedCategory)
    }

    if (selectedSubCategory && selectedSubCategory !== "all") {
      result = result.filter((p) => getSubCategoryId(p) === selectedSubCategory)
    }

    return [...result].sort((a, b) => a.name.localeCompare(b.name))
  }, [products, searchQuery, selectedCategory, selectedSubCategory])

  const openAdd = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const openEdit = (product: Product) => {
    setEditing(product)
    setFormOpen(true)
  }

  return (
    <div className="page-grid gap-y-5">
      <PageHeader
        title={t("Products")}
        description={
          isLoading
            ? t("Loading")
            : filteredProducts.length === products?.length
              ? t("{0} in the catalog", filteredProducts.length)
              : t(
                  "{0} of {1} shown",
                  filteredProducts.length,
                  products?.length ?? 0
                )
        }
      >
        <Button onClick={openAdd}>
          <Plus data-icon="inline-start" />
          {t("Add product")}
        </Button>
      </PageHeader>

      <div className="page-row gap-y-2">
        <div className="relative @2xl:col-span-6 @5xl:col-span-4">
          <Search
            aria-hidden
            strokeWidth={1.5}
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            type="search"
            aria-label={t("Search products by name or code")}
            placeholder={t("Search name or code")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 text-sm"
          />
        </div>
        <FilterSelect
          label={t("Category")}
          className="col-span-6 w-full @2xl:col-span-3"
          value={selectedCategory}
          onChange={(val) => {
            setSelectedCategory(val)
            setSelectedSubCategory("all")
          }}
          options={[
            { value: "all", label: t("All categories") },
            ...(categories ?? []).map((c) => ({ value: c._id, label: c.name })),
          ]}
        />
        <FilterSelect
          label={t("Subcategory")}
          className="col-span-6 w-full @2xl:col-span-3"
          value={selectedSubCategory}
          onChange={setSelectedSubCategory}
          options={[
            { value: "all", label: t("All subcategories") },
            ...visibleSubCategories.map((sc) => ({
              value: sc._id,
              label: sc.name,
            })),
          ]}
        />
      </div>

      <ProductTable
        products={filteredProducts}
        isLoading={isLoading}
        error={error}
        onRetry={refetch}
        filterKey={[searchQuery, selectedCategory, selectedSubCategory].join()}
        isFiltered={!!products?.length}
        onEdit={openEdit}
      />
      {formOpen ? (
        <ProductForm
          key={editing?._id ?? "new-product"}
          open={formOpen}
          onOpenChange={setFormOpen}
          editing={editing}
          onSuccess={() => {
            setFormOpen(false)
            setEditing(null)
          }}
        />
      ) : null}
    </div>
  )
}
