import { cva, type VariantProps } from 'class-variance-authority'
import type { ButtonHTMLAttributes, HTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from 'react'
import { cn } from '@/lib/utils'

const button = cva(
  'inline-flex items-center justify-center gap-1.5 rounded-md text-sm font-medium transition-colors disabled:opacity-40 disabled:pointer-events-none cursor-pointer',
  {
    variants: {
      variant: {
        primary: 'bg-accent text-black hover:bg-accent/85',
        ghost: 'bg-panel2 text-fg hover:bg-line border border-line',
        danger: 'bg-bad/90 text-white hover:bg-bad',
        good: 'bg-good/90 text-black hover:bg-good',
      },
      size: { sm: 'h-7 px-2.5', md: 'h-9 px-3.5' },
    },
    defaultVariants: { variant: 'ghost', size: 'md' },
  },
)

export function Button({ className, variant, size, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof button>) {
  return <button className={cn(button({ variant, size }), className)} {...p} />
}

export function Card({ title, actions, children, className }: { title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-lg border border-line bg-panel', className)}>
      {(title || actions) && (
        <header className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">{title}</h2>
          <div className="flex items-center gap-2">{actions}</div>
        </header>
      )}
      <div className="p-4">{children}</div>
    </section>
  )
}

const tones = {
  good: 'bg-good/15 text-good',
  bad: 'bg-bad/15 text-bad',
  warn: 'bg-warn/15 text-warn',
  muted: 'bg-panel2 text-muted',
  accent: 'bg-accent/15 text-accent',
}
export function Badge({ tone = 'muted', children, className }: { tone?: keyof typeof tones; children: ReactNode; className?: string }) {
  return <span className={cn('inline-flex items-center rounded px-1.5 py-0.5 text-xs font-medium', tones[tone], className)}>{children}</span>
}

export function Stat({ label, value, sub, className }: { label: string; value: ReactNode; sub?: ReactNode; className?: string }) {
  return (
    <div>
      <div className="text-[11px] uppercase tracking-wider text-muted">{label}</div>
      <div className={cn('mt-0.5 font-mono text-lg', className)}>{value}</div>
      {sub != null && <div className="text-xs text-muted">{sub}</div>}
    </div>
  )
}

const field = 'h-9 w-full rounded-md border border-line bg-bg px-2.5 text-sm outline-none focus:border-accent'
export const Input = ({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) => <input className={cn(field, className)} {...p} />
export const Select = ({ className, ...p }: SelectHTMLAttributes<HTMLSelectElement>) => <select className={cn(field, className)} {...p} />

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs text-muted">{label}</span>
      {children}
      {hint && <span className="mt-0.5 block text-[11px] text-muted/70">{hint}</span>}
    </label>
  )
}

export function Table({ className, ...p }: HTMLAttributes<HTMLTableElement>) {
  return <table className={cn('w-full text-left text-sm [&_th]:px-2 [&_th]:py-1.5 [&_th]:text-[11px] [&_th]:font-medium [&_th]:uppercase [&_th]:tracking-wider [&_th]:text-muted [&_td]:border-t [&_td]:border-line [&_td]:px-2 [&_td]:py-1.5', className)} {...p} />
}

export const Empty = ({ children }: { children: ReactNode }) => <div className="py-6 text-center text-sm text-muted">{children}</div>

export const ErrorText = ({ error }: { error: unknown }) =>
  error ? <div className="rounded-md bg-bad/10 px-3 py-2 text-sm text-bad">{error instanceof Error ? error.message : String(error)}</div> : null
