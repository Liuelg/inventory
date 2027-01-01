import { useState, useCallback } from "react"
import { CategoryTable } from "@/features/categories/components/CategoryTable"
import { SubCategoryTable } from "@/features/sub-categories/components/SubCategoryTable"
import { CategoryForm } from "@/features/categories/components/CategoryForm"
import { SubCategoryForm } from "@/features/sub-categories/components/SubCategoryForm"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PageHeader } from "@/components/erp"
import { Button } from "@/components/ui/button"
import { Plus } from "lucide-react"
import type { Category } from "@/features/categories/types"
import type { SubCategory } from "@/features/sub-categories/types"
import { t } from "@/lib/i18n"

type CategoryTabType = "categories" | "sub-categories"

export function CategoryPage() {
  const [selectedTab, setSelectedTab] = useState<CategoryTabType>("categories")

  const [categoryFormOpen, setCategoryFormOpen] = useState(false)
  const [categoryEditing, setCategoryEditing] = useState<Category | null>(null)

  const [subCategoryFormOpen, setSubCategoryFormOpen] = useState(false)
  const [subCategoryEditing, setSubCategoryEditing] =
    useState<SubCategory | null>(null)

  const onTabChange = useCallback((tab: string) => {
    setSelectedTab(tab as CategoryTabType)
  }, [])

  const openAddCategory = () => {
    setCategoryEditing(null)
    setCategoryFormOpen(true)
  }

  const openEditCategory = (category: Category) => {
    setCategoryEditing(category)
    setCategoryFormOpen(true)
  }

  const openAddSubCategory = () => {
    setSubCategoryEditing(null)
    setSubCategoryFormOpen(true)
  }

  const openEditSubCategory = (subCategory: SubCategory) => {
    setSubCategoryEditing(subCategory)
    setSubCategoryFormOpen(true)
  }

  return (
    <Tabs
      defaultValue="categories"
      value={selectedTab}
      onValueChange={onTabChange}
      className="page-grid grid gap-x-(--page-gap) gap-y-5"
    >
      <PageHeader
        title={t("Categories")}
        description={t("How the product catalog is grouped")}
      >
        {selectedTab === "categories" ? (
          <Button onClick={openAddCategory}>
            <Plus data-icon="inline-start" />
            {t("Add category")}
          </Button>
        ) : (
          <Button onClick={openAddSubCategory}>
            <Plus data-icon="inline-start" />
            {t("Add subcategory")}
          </Button>
        )}
      </PageHeader>
      <TabsList className="group-data-horizontal/tabs:h-10">
        <TabsTrigger value="categories" className="px-3">
          {t("Categories")}
        </TabsTrigger>
        <TabsTrigger value="sub-categories" className="px-3">
          {t("Subcategories")}
        </TabsTrigger>
      </TabsList>
      <TabsContent value="categories">
        <CategoryTable onEdit={openEditCategory} />
      </TabsContent>
      <TabsContent value="sub-categories">
        <SubCategoryTable onEdit={openEditSubCategory} />
      </TabsContent>

      <CategoryForm
        open={categoryFormOpen}
        onOpenChange={setCategoryFormOpen}
        editing={categoryEditing}
        onSuccess={() => {
          setCategoryFormOpen(false)
          setCategoryEditing(null)
        }}
      />

      <SubCategoryForm
        open={subCategoryFormOpen}
        onOpenChange={setSubCategoryFormOpen}
        editing={subCategoryEditing}
        onSuccess={() => {
          setSubCategoryFormOpen(false)
          setSubCategoryEditing(null)
        }}
      />
    </Tabs>
  )
}
