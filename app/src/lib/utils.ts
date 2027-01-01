import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** A date as a number to sort by. Undefined without a (valid) date. */
export function time(date?: string | Date | null) {
  return date ? new Date(date).getTime() || undefined : undefined
}
