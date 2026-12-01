import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export const cn = (...a: ClassValue[]) => twMerge(clsx(a))

export const num = (v: unknown, d = 2): string =>
  typeof v === 'number' && Number.isFinite(v) ? v.toLocaleString(undefined, { maximumFractionDigits: d, minimumFractionDigits: d }) : '–'

export const int = (v: unknown): string => (typeof v === 'number' && Number.isFinite(v) ? Math.round(v).toLocaleString() : '–')

export const pnlClass = (v: unknown): string =>
  typeof v !== 'number' ? '' : v > 0 ? 'text-good' : v < 0 ? 'text-bad' : ''

export function ago(sec: number | null | undefined): string {
  if (sec == null || !Number.isFinite(sec)) return '–'
  if (sec < 60) return `${Math.round(sec)}s`
  if (sec < 3600) return `${Math.floor(sec / 60)}m ${Math.round(sec % 60)}s`
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ${Math.floor((sec % 3600) / 60)}m`
  return `${Math.floor(sec / 86400)}d ${Math.floor((sec % 86400) / 3600)}h`
}

export const when = (ts: number | null | undefined): string => (ts ? new Date(ts * 1000).toLocaleString() : '–')
