import { useMemo, useState } from 'react'
import { useBotControl, useBotHealth, useNow, useSeries, useState_ } from '@/api/hooks'
import { useLive } from '@/api/live'
import type { BotHealth, PaperRun } from '@/api/types'
import { BotHealthBanner } from '@/components/BotHealthBanner'
import { EquityChart } from '@/components/EquityChart'
import { Badge, Button, Card, Empty, ErrorText, Select, Stat } from '@/components/ui'
import { ago, int, num, pnlClass } from '@/lib/utils'

function runState(r: PaperRun, hp?: BotHealth['paper'][number]): { tone: 'good' | 'bad' | 'warn' | 'muted'; label: string } {
  if (r.status?.killed) return { tone: 'bad', label: 'killed' }
  if (r.service?.alive) return { tone: 'good', label: 'running' }
  if (hp?.desired) return { tone: 'bad', label: 'down – retrying' }
  return { tone: 'muted', label: 'stopped' }
}

const levelTone = (l?: string) => (l === 'ERROR' || l === 'CRITICAL' ? 'text-bad' : l === 'WARNING' ? 'text-warn' : 'text-muted')

export default function Dashboard() {
  const live = useLive()
  const st = useState_(10_000)
  const now = useNow()
  const ctl = useBotControl()
  const bh = useBotHealth().data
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

      <BotHealthBanner />
      <ErrorText error={ctl.error} />
      {ctl.data?.message && !ctl.isPending && <p className="text-xs text-muted">{ctl.data.message}</p>}

      <div className="grid gap-5 lg:grid-cols-3">
        <Card
          title="Recorder"
          actions={
            <>
              <Badge tone={rec?.alive ? 'good' : bh?.recorder.desired ? 'bad' : 'muted'}>
                {rec?.alive ? 'running' : bh?.recorder.desired ? 'down – retrying' : 'stopped'}
              </Badge>
              {rec?.alive ? (
                <>
                  <Button size="sm" disabled={ctl.isPending} onClick={() => ctl.mutate({ kind: 'recorder', op: 'restart' })}>
                    Restart
                  </Button>
                  <Button size="sm" variant="danger" disabled={ctl.isPending} onClick={() => ctl.mutate({ kind: 'recorder', op: 'stop' })}>
                    Stop
                  </Button>
                </>
              ) : (
                <Button size="sm" variant="good" disabled={ctl.isPending} onClick={() => ctl.mutate({ kind: 'recorder', op: 'start' })}>
                  Start
                </Button>
              )}
            </>
          }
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
              const hp = bh?.paper.find((p) => p.name === r.name)
              const s = runState(r, hp)
              const sx = r.status ?? {}
              return (
                <div
                  key={r.name}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSel(r.name)}
                  onKeyDown={(e) => e.key === 'Enter' && setSel(r.name)}
                  className={`cursor-pointer rounded-md border p-3 text-left ${sel === r.name ? 'border-accent bg-panel2' : 'border-line hover:bg-panel2'}`}
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="font-medium">{r.name}</span>
                    <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                      <Badge tone={s.tone}>{s.label}</Badge>
                      {r.service?.alive ? (
                        <Button size="sm" variant="danger" disabled={ctl.isPending} onClick={() => ctl.mutate({ kind: 'paper', op: 'stop', name: r.name })}>
                          Stop
                        </Button>
                      ) : (
                        <Button size="sm" variant="good" disabled={ctl.isPending || !!r.status?.killed} title={r.status?.killed ? 'Clear the kill switch on the Paper page first' : ''} onClick={() => ctl.mutate({ kind: 'paper', op: 'start', name: r.name })}>
                          Start
                        </Button>
                      )}
                    </div>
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
                </div>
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
