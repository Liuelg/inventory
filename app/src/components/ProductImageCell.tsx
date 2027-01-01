import { useState } from "react"
import { Package } from "lucide-react"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { getProductImageUrl } from "@/features/products/utils"
import { cn } from "@/lib/utils"
import { t } from "@/lib/i18n"

interface ProductImageCellProps {
  image?: string
  altName?: string
}

/** A product's picture, or a quiet stand-in when it has none. */
export function ProductThumb({
  image,
  className,
}: {
  image?: string
  className?: string
}) {
  const src = getProductImageUrl(image)
  const shape = cn(
    "size-10 shrink-0 rounded-md border border-border",
    className
  )
  return src ? (
    <img src={src} alt="" className={cn(shape, "object-cover")} />
  ) : (
    <span
      aria-hidden
      className={cn(
        shape,
        "flex items-center justify-center bg-muted/50 text-muted-foreground"
      )}
    >
      <Package className="size-1/2 opacity-60" strokeWidth={1.25} />
    </span>
  )
}

/** The picture in a table row. Pressing it shows it large. */
export function ProductImageCell({
  image,
  altName = t("Product image"),
}: ProductImageCellProps) {
  const [isOpen, setIsOpen] = useState(false)
  const src = getProductImageUrl(image)

  if (!src) return <ProductThumb />

  return (
    <>
      <button
        type="button"
        aria-label={t("Show {0} large", altName)}
        onClick={(e) => {
          e.stopPropagation()
          setIsOpen(true)
        }}
        className="block shrink-0 cursor-zoom-in rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring active:opacity-80"
      >
        <ProductThumb image={image} />
      </button>

      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent
          aria-describedby={undefined}
          onClick={(e) => e.stopPropagation()}
          className="overflow-hidden p-0 sm:max-w-3xl"
        >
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

/** The company's own code of a product, small, beside or under its name. */
export function ProductCode({ code }: { code?: string }) {
  return code ? (
    <span className="text-xs font-normal text-muted-foreground">{code}</span>
  ) : null
}
