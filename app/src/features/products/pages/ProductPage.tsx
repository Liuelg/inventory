import { useMemo, useState } from "react"
import { PageHeader } from "@/components/PageHeader"
import { ProductTable } from "../components/ProductTable"
import { ProductForm } from "../components/ProductForm"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Search } from "lucide-react"
import { useProducts} from "../hooks"
import { useCategories } from "@/features/categories/hooks"
import { useSubCategories } from "@/features/sub-categories/hooks"
import type { Product } from "../types"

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
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<string>("all")
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>("all")

  const { data: products, isLoading } = useProducts()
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
      const q = searchQuery.trim().toLowerCase()
      result = result.filter((p) => p.name.toLowerCase().includes(q))
    }

    if (selectedCategory && selectedCategory !== "all") {
      result = result.filter((p) => getCategoryId(p) === selectedCategory)
    }

    if (selectedSubCategory && selectedSubCategory !== "all") {
      result = result.filter((p) => getSubCategoryId(p) === selectedSubCategory)
    }

    return result.sort((a, b) => a.name.localeCompare(b.name))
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
    <div className="flex w-full flex-col gap-4">
      <PageHeader
        title="Products"
        count={filteredProducts.length}
        description="Products and their prices"
        action={{ label: "Add product", onClick: openAdd }}
      />

      <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-row sm:items-end sm:gap-3">
        <div className="col-span-2 grid flex-1 gap-1.5">
          <Label className="text-xs text-muted-foreground max-sm:sr-only">Search by name</Label>
          <div className="relative">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search products"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              type="search"
              aria-label="Search products"
              className="pl-9 max-sm:pl-9"
            />
          </div>
        </div>
        <div className="grid w-full min-w-0 gap-1.5 sm:w-[220px]">
          <Label className="text-xs text-muted-foreground max-sm:sr-only">Filter by category</Label>
          <Select
            value={selectedCategory}
            onValueChange={(val) => {
              setSelectedCategory(val)
              setSelectedSubCategory("all")
            }}
          >
            <SelectTrigger aria-label="Category">
              <SelectValue placeholder="All categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All categories</SelectItem>
              {categories?.map((c) => (
                <SelectItem key={c._id} value={c._id}>
                  {c.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="grid w-full min-w-0 gap-1.5 sm:w-[220px]">
          <Label className="text-xs text-muted-foreground max-sm:sr-only">Filter by subcategory</Label>
          <Select
            value={selectedSubCategory}
            onValueChange={setSelectedSubCategory}
          >
            <SelectTrigger aria-label="Subcategory">
              <SelectValue placeholder="All subcategories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All subcategories</SelectItem>
              {visibleSubCategories.map((sc) => (
                <SelectItem key={sc._id} value={sc._id}>
                  {sc.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <ProductTable
        products={filteredProducts}
        isLoading={isLoading}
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
