import { useBotHealth } from '@/api/hooks'
import { Badge, Card, ErrorText } from '@/components/ui'
import { ago } from '@/lib/utils'

const time = (ts: number) => new Date(ts * 1000).toLocaleTimeString()
const evTone = (l: string) => (l === 'error' ? 'text-bad' : l === 'warn' ? 'text-warn' : 'text-muted')

/** One place that answers "is the bot OK, and if not, why", plus the supervisor's recent actions. */
export function BotHealthBanner() {
  const h = useBotHealth()

  if (h.isError)
    return (
      <Card title="Bot health" actions={<Badge tone="bad">unknown</Badge>}>
        <ErrorText error={h.error} />
      </Card>
    )
  if (!h.data) return null
  const d = h.data
  const errors = d.issues.filter((i) => i.level === 'error')
  const tone = errors.length ? 'bad' : d.issues.length ? 'warn' : 'good'
  const sup = d.supervisor

  return (
    <Card
      title="Bot health"
      actions={
        <>
          <Badge tone={sup.running ? 'good' : 'warn'}>
            auto-restart {sup.running ? 'on' : 'off'}
            {sup.running && sup.last_tick_age_s != null ? ` · ${ago(sup.last_tick_age_s)} ago` : ''}
          </Badge>
          <Badge tone={tone}>{errors.length ? 'needs attention' : d.issues.length ? 'warnings' : 'healthy'}</Badge>
        </>
      }
    >
      {d.issues.length === 0 ? (
        <p className="text-sm text-good">Everything the bot should be doing is running.</p>
      ) : (
        <ul className="space-y-1.5 text-sm">
          {d.issues.map((i) => (
            <li key={i.code + i.msg} className={i.level === 'error' ? 'text-bad' : 'text-warn'}>
              {i.level === 'error' ? '✖' : '▲'} {i.msg}
            </li>
          ))}
        </ul>
      )}
      {d.events.length > 0 && (
        <details className="mt-3">
          <summary className="cursor-pointer text-xs text-muted">Supervisor activity ({d.events.length})</summary>
          <ul className="mt-2 max-h-40 space-y-0.5 overflow-y-auto font-mono text-xs">
            {[...d.events].reverse().map((e, i) => (
              <li key={i} className={evTone(e.level)}>
                {time(e.ts)} {e.msg}
              </li>
            ))}
          </ul>
        </details>
      )}
    </Card>
  )
}
