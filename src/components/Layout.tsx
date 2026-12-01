import { useQueryClient } from '@tanstack/react-query'
import { Activity, FileText, FlaskConical, ListChecks, LogOut, ScrollText, ShieldCheck, SlidersHorizontal, Database } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { post } from '@/api/client'
import { useLive } from '@/api/live'
import { cn } from '@/lib/utils'
import { Badge } from './ui'

const NAV = [
  { to: '/', label: 'Live', icon: Activity, end: true },
  { to: '/paper', label: 'Paper runs', icon: SlidersHorizontal },
  { to: '/research', label: 'Research', icon: FlaskConical },
  { to: '/logs', label: 'Logs & decisions', icon: ScrollText },
  { to: '/jobs', label: 'Jobs', icon: ListChecks },
  { to: '/audit', label: 'Audit', icon: ShieldCheck },
  { to: '/data', label: 'DB mirror', icon: Database },
  { to: '/files', label: 'Files', icon: FileText },
]

export default function Layout({ user }: { user: string }) {
  const { connected } = useLive()
  const qc = useQueryClient()
  const logout = async () => {
    await post('/auth/logout')
    qc.clear()
    location.assign('/login')
  }
  return (
    <div className="flex h-full">
      <aside className="flex w-52 shrink-0 flex-col border-r border-line bg-panel">
        <div className="px-4 py-4 text-sm font-semibold tracking-wide">
          HFT Platform
          <div className="mt-1 text-[11px] font-normal text-muted">paper trading</div>
        </div>
        <nav className="flex-1 space-y-0.5 px-2">
          {NAV.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                cn('flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm text-muted hover:bg-panel2 hover:text-fg', isActive && 'bg-panel2 text-fg')
              }
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ))}
        </nav>
        <div className="space-y-2 border-t border-line p-3 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-muted">Live feed</span>
            <Badge tone={connected ? 'good' : 'bad'}>{connected ? 'connected' : 'offline'}</Badge>
          </div>
          <button onClick={logout} className="flex w-full cursor-pointer items-center gap-2 text-muted hover:text-fg">
            <LogOut size={14} /> {user} · sign out
          </button>
        </div>
      </aside>
      <main className="min-w-0 flex-1 overflow-y-auto p-6">
        <Outlet />
      </main>
    </div>
  )
}
