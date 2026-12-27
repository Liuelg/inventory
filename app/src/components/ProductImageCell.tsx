import { useState } from "react"
import { Package } from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { getProductImageUrl } from "@/features/products/utils"

interface ProductImageCellProps {
  image?: string
  altName?: string
}

export function ProductImageCell({ image, altName = "Product image" }: ProductImageCellProps) {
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
        aria-label={`Enlarge photo of ${altName}`}
        className="block shrink-0 cursor-zoom-in rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <img
          src={src}
          alt=""
          loading="lazy"
          className="h-10 w-10 rounded-md object-cover border"
        />
      </button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-w-3xl p-0 overflow-hidden">
          <DialogTitle className="sr-only">{altName}</DialogTitle>
          <img
            src={src}
            alt={altName}
            className="w-full h-auto max-h-[80vh] object-contain"
          />
        </DialogContent>
      </Dialog>
    </>
  )
}
