import { isNative, saveFile } from "@/lib/native"
import { t } from "@/lib/i18n"

export const MAX_FILE_MB = 10

/** Not after waiting for the whole upload */
export function checkFileSize(file: File) {
  if (file.size > MAX_FILE_MB * 1024 * 1024) {
    throw new Error(t("The file is larger than {0} MB", MAX_FILE_MB))
  }
}

/** Shows a PDF or picture in a new tab. Browsers can't show Word: it's saved. */
export async function openFile(
  load: () => Promise<Blob>,
  { name, type }: { name: string; type: string }
) {
  // The phone app has no tabs: there the file goes to the share sheet
  const canShow =
    !isNative && (type === "application/pdf" || type.startsWith("image/"))
  // Opened before waiting: later on, browsers block it as a pop-up
  const tab = canShow ? window.open("", "_blank") : null
  try {
    const file = await load()
    if (!tab) return await saveFile(file, name)
    const url = URL.createObjectURL(file)
    tab.location.href = url
    setTimeout(() => URL.revokeObjectURL(url), 60_000)
  } catch (err) {
    tab?.close()
    throw err
  }
}
