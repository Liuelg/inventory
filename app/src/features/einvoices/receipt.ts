import QRCode from "qrcode"
import type { EInvoice } from "./types"
import { t } from "@/lib/i18n"

// 80 mm thermal paper at 203 dpi, so the picture can also be printed as is
const WIDTH = 576
const MARGIN = 28
const FONT = '"Figtree Variable", "Noto Sans Ethiopic", system-ui, sans-serif'

const money = (value: number) =>
  value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number) {
  const lines: string[] = []
  let line = ""
  const flush = () => {
    if (line) lines.push(line)
    line = ""
  }
  for (const word of text.split(/\s+/)) {
    if (ctx.measureText(line ? `${line} ${word}` : word).width <= width) {
      line = line ? `${line} ${word}` : word
      continue
    }
    flush()
    // Registration numbers are longer than a line and have no spaces
    for (const char of word) {
      if (ctx.measureText(line + char).width > width) flush()
      line += char
    }
  }
  flush()
  return lines
}

/** Draws a registered invoice as a receipt. A canvas also handles Amharic. */
export async function renderReceipt(invoice: EInvoice) {
  const { document: doc, irn, qr } = invoice
  if (!doc?.lines || !irn || !qr)
    throw new Error(t("Invoice is not registered"))
  await document.fonts.ready

  const qrCanvas = document.createElement("canvas")
  await QRCode.toCanvas(qrCanvas, qr, {
    width: 280,
    margin: 2,
    errorCorrectionLevel: "M",
  })

  const canvas = document.createElement("canvas")
  canvas.width = WIDTH
  const ctx = canvas.getContext("2d")!
  const inner = WIDTH - MARGIN * 2

  // Runs twice: once to measure the height, once to draw
  const layout = (paint: boolean) => {
    let y = MARGIN
    const font = (size: number, bold: boolean) => {
      ctx.font = `${bold ? 600 : 400} ${size}px ${FONT}`
    }
    const text = (
      value: string,
      { size = 22, bold = false, center = false } = {}
    ) => {
      font(size, bold)
      for (const line of wrap(ctx, value, inner)) {
        y += size * 1.35
        const x = center ? (WIDTH - ctx.measureText(line).width) / 2 : MARGIN
        if (paint) ctx.fillText(line, x, y - size * 0.35)
      }
    }
    const row = (left: string, right: string, size = 22, bold = false) => {
      font(size, bold)
      const rightWidth = ctx.measureText(right).width
      wrap(ctx, left, inner - rightWidth - 20).forEach((line, index) => {
        y += size * 1.35
        if (!paint) return
        ctx.fillText(line, MARGIN, y - size * 0.35)
        if (index === 0) {
          ctx.fillText(right, WIDTH - MARGIN - rightWidth, y - size * 0.35)
        }
      })
    }
    const rule = () => {
      y += 12
      if (paint) ctx.fillRect(MARGIN, y, inner, 1.5)
      y += 8
    }

    if (invoice.isTest) {
      text("TEST ONLY: NOT A VALID TAX RECEIPT", { bold: true, center: true })
      rule()
    }
    text(doc.seller.legalName, { size: 30, bold: true, center: true })
    text(doc.seller.address, { center: true })
    if (doc.seller.phone) text(`Tel ${doc.seller.phone}`, { center: true })
    text(`TIN ${doc.seller.tin}`, { center: true })
    if (doc.seller.vatNumber) {
      text(`VAT Reg. No. ${doc.seller.vatNumber}`, { center: true })
    }
    rule()
    row("Invoice", doc.invoiceNumber)
    row(
      "Date",
      new Date(doc.issuedAt).toLocaleString("en-GB", {
        timeZone: "Africa/Addis_Ababa",
        dateStyle: "medium",
        timeStyle: "short",
      })
    )
    row("Branch", doc.seller.branchName)
    if (doc.cashier) row("Served by", doc.cashier)
    row("Customer", doc.buyer.name)
    if (doc.buyer.tin) row("Customer TIN", doc.buyer.tin)
    rule()
    for (const line of doc.lines!) {
      row(`${line.quantity} × ${line.description}`, money(line.totalAmount))
    }
    rule()
    row("Before VAT", money(doc.totals.net))
    row("VAT", money(doc.totals.vat))
    row(`Total ${doc.currency}`, money(doc.totals.gross), 30, true)
    rule()
    if (paint) ctx.drawImage(qrCanvas, (WIDTH - qrCanvas.width) / 2, y)
    y += qrCanvas.height
    text(`IRN ${irn}`, { size: 18, center: true })
    if (invoice.rrn) text(`RRN ${invoice.rrn}`, { size: 18, center: true })
    return y + MARGIN
  }

  canvas.height = Math.ceil(layout(false))
  ctx.fillStyle = "#fff"
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = "#000"
  layout(true)

  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (blob) =>
        blob
          ? resolve(blob)
          : reject(new Error(t("Could not draw the receipt"))),
      "image/png"
    )
  )
}
