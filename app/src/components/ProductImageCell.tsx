import { useState } from "react"
import { Package } from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { getProductImageUrl } from "@/features/products/utils"
import { t } from "@/lib/i18n"

interface ProductImageCellProps {
  image?: string
  altName?: string
}

export function ProductImageCell({
  image,
  altName = t("Product image"),
}: ProductImageCellProps) {
  const [isOpen, setIsOpen] = useState(false)
  const src = getProductImageUrl(image)

  if (!src) {
    return (
      <div
        aria-hidden
        className="flex size-10 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground"
      >
        <Package className="size-[18px]" strokeWidth={1.5} />
      </div>
    )
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label={t("Enlarge photo of {0}", altName)}
        className="block shrink-0 cursor-zoom-in rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <img
          src={src}
          alt=""
          loading="lazy"
          className="h-10 w-10 rounded-md border object-cover"
        />
      </button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-3xl overflow-hidden p-0">
          <DialogTitle className="sr-only">{altName}</DialogTitle>
          <img
            src={src}
            alt={altName}
            className="h-auto max-h-[80vh] w-full object-contain"
          />
        </DialogContent>
      </Dialog>
    </>
  )
}
