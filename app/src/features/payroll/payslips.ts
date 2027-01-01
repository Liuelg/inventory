import { formatPeriod, money } from "@/lib/erp-format"
import { isNative, saveFile } from "@/lib/native"
import type { PayLine, PayrollRun } from "./types"

const escape = (text: unknown) =>
  String(text ?? "").replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)

const rows = (items: [string, number][]) =>
  items
    .filter(([, amount], index) => index === 0 || amount !== 0)
    .map(
      ([label, amount]) =>
        `<tr><td>${label}</td><td class="n">${money(amount)}</td></tr>`
    )
    .join("")

function payslip(line: PayLine, run: PayrollRun, company: string) {
  const details: [string, string | undefined][] = [
    ["Employee", `${line.name} (${line.employeeNo})`],
    ["Department", line.department],
    ["Position", line.position],
    ["TIN", line.tin],
    ["Pension no.", line.pensionNo],
    ["Bank", [line.bankName, line.bankAccount].filter(Boolean).join(" ")],
    [
      "Days",
      [
        line.daysEmployed < line.daysInMonth &&
          `${line.daysEmployed} of ${line.daysInMonth} employed`,
        line.unpaidDays > 0 && `${line.unpaidDays} unpaid`,
      ]
        .filter(Boolean)
        .join(", "),
    ],
    ["Note", line.note],
  ]
  const deductions =
    line.tax + line.employeePension + line.advance + line.otherDeduction
  return `<article>
    <header><h1>${escape(company)}</h1><p>Payslip, ${formatPeriod(run.period, "en")}${
      run.status === "draft" ? " (draft)" : ""
    }</p></header>
    <dl>${details
      .filter(([, value]) => value)
      .map(([label, value]) => `<dt>${label}</dt><dd>${escape(value)}</dd>`)
      .join("")}</dl>
    <div class="columns">
      <table><caption>Pay</caption>${rows([
        ["Basic salary", line.basic],
        ["Taxed allowances", line.taxableAllowances],
        ["Untaxed allowances", line.otherAllowances],
        ["Overtime", line.overtime],
        ["Bonus", line.bonus],
      ])}<tr class="t"><td>Gross pay</td><td class="n">${money(line.gross)}</td></tr></table>
      <table><caption>Deductions</caption>${rows([
        ["Income tax", line.tax],
        [`Pension (${run.settings.employeePension}%)`, line.employeePension],
        ["Advance repaid", line.advance],
        ["Other", line.otherDeduction],
      ])}<tr class="t"><td>Total deductions</td><td class="n">${money(deductions)}</td></tr></table>
    </div>
    <p class="net"><span>Net pay</span><span>${money(line.net)} birr</span></p>
    <p class="sign"><span>Employee signature</span><span>Date</span></p>
  </article>`
}

const STYLE = `
  @page { size: A4; margin: 16mm }
  body { font: 12px system-ui, "Noto Sans Ethiopic", sans-serif; color: #000; margin: 0 }
  article { break-inside: avoid; padding-bottom: 14mm; margin-bottom: 10mm; border-bottom: 1px dashed #999 }
  article:last-child { border: 0 }
  h1 { font-size: 18px; margin: 0 } header p { margin: 2px 0 12px }
  dl { display: grid; grid-template-columns: 90px 1fr; gap: 3px 8px; margin: 0 0 12px } dd { margin: 0 } dt { color: #555 }
  .columns { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; align-items: start }
  table { width: 100%; border-collapse: collapse } caption { text-align: left; font-weight: 600; padding-bottom: 4px }
  td { padding: 3px 0 } .n { text-align: right; font-variant-numeric: tabular-nums } .t td { border-top: 1px solid #000; font-weight: 600 }
  .net { display: flex; justify-content: space-between; font-size: 15px; font-weight: 600; margin: 14px 0 }
  .sign { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-top: 34px } .sign span { border-top: 1px solid #000; padding-top: 3px }
`

/**
 * Opens the browser's print window, where they can also be saved as a PDF.
 * Printing a page, unlike jsPDF, also handles Amharic names.
 */
export async function printPayslips(
  run: PayrollRun,
  lines: PayLine[],
  company: string
) {
  const html = `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Payslips ${run.period}</title><style>${STYLE}</style>${lines
    .map((line) => payslip(line, run, company))
    .join("")}`
  // A phone's web view can't print, so there the page itself is shared
  if (isNative) {
    return saveFile(
      new Blob([html], { type: "text/html" }),
      lines.length === 1
        ? `Payslip ${run.period} ${lines[0].name}.html`
        : `Payslips ${run.period}.html`
    )
  }
  const frame = document.createElement("iframe")
  frame.style.cssText = "position:fixed;width:0;height:0;border:0"
  frame.onload = () => {
    const view = frame.contentWindow
    if (!view) return
    view.onafterprint = () => frame.remove()
    view.focus()
    view.print()
  }
  frame.srcdoc = html
  document.body.append(frame)
}
