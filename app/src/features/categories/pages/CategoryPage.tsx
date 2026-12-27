import { useState, useCallback } from "react"
import { PageHeader } from "@/components/PageHeader"
import { CategoryTable } from "@/features/categories/components/CategoryTable"
import { SubCategoryTable } from "@/features/sub-categories/components/SubCategoryTable"
import { CategoryForm } from "@/features/categories/components/CategoryForm"
import { SubCategoryForm } from "@/features/sub-categories/components/SubCategoryForm"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
      className="flex w-full flex-col"
    >
      <PageHeader
        title={t("Categories")}
        description={t("Categories and subcategories for the product catalog")}
        action={
          selectedTab === "categories"
            ? { label: t("Add category"), onClick: openAddCategory }
            : { label: t("Add subcategory"), onClick: openAddSubCategory }
        }
      />
      <TabsList className="shrink-0 md:mt-4">
        <TabsTrigger value="categories">{t("Categories")}</TabsTrigger>
        <TabsTrigger value="sub-categories">{t("Subcategories")}</TabsTrigger>
      </TabsList>
      <TabsContent
        value="categories"
        className="min-h-0 flex-1 md:overflow-hidden"
      >
        <CategoryTable onEdit={openEditCategory} />
      </TabsContent>
      <TabsContent
        value="sub-categories"
        className="min-h-0 flex-1 md:overflow-hidden"
      >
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
