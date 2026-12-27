import { App } from "@capacitor/app"
import { Capacitor, SystemBars, SystemBarsStyle } from "@capacitor/core"
import { Directory, Filesystem } from "@capacitor/filesystem"
import { Share } from "@capacitor/share"

/** True inside the installed phone app, false in a browser. */
export const isNative = Capacitor.isNativePlatform()

function toBase64(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result).split(",")[1])
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(blob)
  })
}

/**
 * Downloads in a browser. A phone's web view can't download, so the app opens
 * the share sheet instead (print, Telegram, email, save to files).
 */
export async function saveFile(blob: Blob, fileName: string) {
  if (!isNative) {
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = fileName
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    return
  }
  const { uri } = await Filesystem.writeFile({
    path: fileName.replace(/[/\\:]/g, "-"),
    data: await toBase64(blob),
    directory: Directory.Cache,
  })
  try {
    await Share.share({ files: [uri], dialogTitle: fileName })
  } catch (err) {
    // Closing the share sheet is reported as an error
    if (!/cancel/i.test(String(err))) throw err
  }
}

/** Keeps the phone's clock and battery icons readable on the app's own theme. */
export function setSystemBars(theme: "dark" | "light") {
  if (!isNative) return
  SystemBars.setStyle({
    style: theme === "dark" ? SystemBarsStyle.Dark : SystemBarsStyle.Light,
  }).catch(() => {})
}

/** The Android back button closes an open dialog before leaving the page. */
export function setupNative() {
  if (!isNative) return
  App.addListener("backButton", ({ canGoBack }) => {
    const overlay = document.querySelector(
      '[role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"], [role="menu"][data-state="open"], [role="listbox"][data-state="open"]'
    )
    if (overlay) {
      document.dispatchEvent(
        new KeyboardEvent("keydown", { key: "Escape", bubbles: true })
      )
    } else if (canGoBack) {
      window.history.back()
    } else {
      App.exitApp()
    }
  })
}
