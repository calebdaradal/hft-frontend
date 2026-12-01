import { useMemo, useState } from 'react'
import { useNow, useSeries, useState_ } from '@/api/hooks'
import { useLive } from '@/api/live'
import type { PaperRun } from '@/api/types'
import { EquityChart } from '@/components/EquityChart'
import { Badge, Card, Empty, Select, Stat } from '@/components/ui'
import { ago, int, num, pnlClass } from '@/lib/utils'

function runState(r: PaperRun): { tone: 'good' | 'bad' | 'warn' | 'muted'; label: string } {
  if (r.status?.killed) return { tone: 'bad', label: 'killed' }
  if (r.service?.alive) return { tone: 'good', label: 'running' }
  return { tone: 'muted', label: 'stopped' }
}

const levelTone = (l?: string) => (l === 'ERROR' || l === 'CRITICAL' ? 'text-bad' : l === 'WARNING' ? 'text-warn' : 'text-muted')

export default function Dashboard() {
  const live = useLive()
  const st = useState_(10_000)
  const now = useNow()
  const paper = useMemo(() => (live.paper.length ? live.paper : (st.data?.paper ?? [])), [live.paper, st.data?.paper])
  const rec = live.recorder ?? st.data?.recorder ?? null
  const [picked, setSel] = useState<string>('')
  const sel = picked || (paper.find((p) => p.service?.alive)?.name ?? paper[0]?.name ?? '')
  const series = useSeries(sel || null)
  const logs = useMemo(() => [...live.logs].reverse().slice(0, 120), [live.logs])
  const ready = st.data?.readiness

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold">Live monitoring</h1>

      <div className="grid gap-5 lg:grid-cols-3">
        <Card
          title="Recorder"
          actions={<Badge tone={rec?.alive ? 'good' : 'muted'}>{rec?.alive ? 'running' : 'stopped'}</Badge>}
        >
          {rec ? (
            <div className="grid grid-cols-2 gap-4">
              <Stat label="Symbol" value={rec.symbol ?? '–'} />
              <Stat label="Uptime" value={ago(rec.uptime_s)} />
              <Stat label="Last msg" value={ago(rec.last_msg_age_s)} className={(rec.last_msg_age_s ?? 0) > 5 ? 'text-warn' : ''} />
              <Stat label="Messages" value={int(Object.values(rec.messages ?? {}).reduce((a, b) => a + (Number(b) || 0), 0))} />
              <Stat label="Gaps" value={int(rec.gaps)} className={(rec.gaps ?? 0) > 0 ? 'text-warn' : ''} />
              <Stat label="Reconnects" value={int(rec.reconnects)} />
              <Stat label="RTT p50/p95 ms" value={`${num(rec.rtt_ms_p50, 0)} / ${num(rec.rtt_ms_p95, 0)}`} />
              <Stat label="Connected" value={rec.connected ? 'yes' : 'no'} />
            </div>
          ) : (
            <Empty>Recorder has never run.</Empty>
          )}
        </Card>

        <Card title="Readiness" actions={ready && <Badge tone={ready.ready ? 'good' : 'warn'}>{ready.ready ? 'ready' : 'not ready'}</Badge>} className="lg:col-span-2">
          {ready ? (
            <div className="space-y-2 text-sm">
              {ready.verdict && <p className="text-muted">Verdict: {ready.verdict}</p>}
              <ul className="grid gap-1 sm:grid-cols-2">
                {Object.entries(ready.checks ?? {}).map(([name, ok]) => (
                  <li key={name} className="flex items-center gap-2">
                    <span className={ok ? 'text-good' : 'text-bad'}>{ok ? '●' : '○'}</span>
                    <span>{name.replace(/_/g, ' ')}</span>
                  </li>
                ))}
              </ul>
              {(ready.actions ?? []).length > 0 && (
                <ul className="space-y-1 text-xs text-muted">
                  {ready.actions!.map((a, i) => (
                    <li key={i}>→ {a}</li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <Empty>Loading…</Empty>
          )}
        </Card>
      </div>

      <Card title="Paper runs">
        {paper.length === 0 ? (
          <Empty>No paper runs yet. Start one from the Paper runs page.</Empty>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {paper.map((r) => {
              const s = runState(r)
              const sx = r.status ?? {}
              return (
                <button
                  key={r.name}
                  onClick={() => setSel(r.name)}
                  className={`cursor-pointer rounded-md border p-3 text-left ${sel === r.name ? 'border-accent bg-panel2' : 'border-line hover:bg-panel2'}`}
                >
                  <div className="mb-2 flex items-center justify-between">
                    <span className="font-medium">{r.name}</span>
                    <Badge tone={s.tone}>{s.label}</Badge>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <Stat label="Equity" value={num(sx.equity)} />
                    <Stat label="PnL" value={num(sx.pnl)} className={pnlClass(sx.pnl)} />
                    <Stat label="Position" value={num(sx.position, 4)} />
                  </div>
                  <div className="mt-2 text-xs text-muted">
                    {r.strategy ?? r.spec?.strategy} · hb {ago(r.service?.heartbeat ? now - r.service.heartbeat : null)} ago
                    {sx.kill_reason ? ` · ${sx.kill_reason}` : ''}
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </Card>

      <Card
        title="Equity curve"
        actions={
          <Select className="h-7 w-44" value={sel} onChange={(e) => setSel(e.target.value)}>
            {paper.map((p) => (
              <option key={p.name}>{p.name}</option>
            ))}
          </Select>
        }
      >
        {series.data?.equity?.length ? <EquityChart data={series.data.equity} /> : <Empty>No equity data for this run yet.</Empty>}
      </Card>

      <Card title="Live events" actions={<span className="text-xs text-muted">{live.logs.length} buffered</span>}>
        <div className="max-h-80 space-y-0.5 overflow-y-auto font-mono text-xs">
          {logs.length === 0 && <Empty>Waiting for events…</Empty>}
          {logs.map((l, i) => (
            <div key={i} className={levelTone(l.rec.level)}>
              {l.line}
            </div>
          ))}
        </div>
      </Card>

      {st.data?.live && (
        <p className="text-xs text-muted">
          Live trading: <Badge tone={st.data.live.enabled ? 'warn' : 'muted'}>{st.data.live.enabled ? 'enabled' : 'disabled (paper only)'}</Badge>
        </p>
      )}
    </div>
  )
}
