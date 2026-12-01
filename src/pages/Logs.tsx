import { useState } from 'react'
import { useDecisions, useLogs, useState_ } from '@/api/hooks'
import { Badge, Button, Card, Empty, Input, Select, Table } from '@/components/ui'
import { cn } from '@/lib/utils'

const tone = (l?: string) => (l === 'ERROR' || l === 'CRITICAL' ? 'text-bad' : l === 'WARNING' ? 'text-warn' : 'text-fg')

export default function Logs() {
  const st = useState_(30_000)
  const [tab, setTab] = useState<'logs' | 'decisions'>('logs')
  const [stream, setStream] = useState('all')
  const [q, setQ] = useState('')
  const [n, setN] = useState(200)
  const [run, setRun] = useState('')
  const [actions, setActions] = useState('')
  const streams = st.data?.streams ?? ['system', 'recorder', 'decision', 'orders', 'risk', 'errors']
  const runNames = [...new Set([...(st.data?.paper.map((p) => p.name) ?? []), ...(st.data?.runs.map((r) => r.name) ?? [])])]

  const logs = useLogs(stream, n, q, run)
  const dec = useDecisions(tab === 'decisions' ? run || runNames[0] || null : null, n, actions, q)

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold">Logs &amp; decisions</h1>
      <Card
        title={
          <div className="flex gap-1">
            {(['logs', 'decisions'] as const).map((t) => (
              <Button key={t} size="sm" variant={tab === t ? 'primary' : 'ghost'} onClick={() => setTab(t)}>
                {t}
              </Button>
            ))}
          </div>
        }
        actions={
          <>
            <Input className="h-7 w-48" placeholder="search…" value={q} onChange={(e) => setQ(e.target.value)} />
            <Select className="h-7 w-32" value={run} onChange={(e) => setRun(e.target.value)}>
              <option value="">{tab === 'logs' ? 'all runs' : (runNames[0] ?? 'run')}</option>
              {runNames.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </Select>
            {tab === 'logs' ? (
              <Select className="h-7 w-32" value={stream} onChange={(e) => setStream(e.target.value)}>
                <option value="all">all streams</option>
                {streams.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
            ) : (
              <Input className="h-7 w-40" placeholder="actions: place,cancel" value={actions} onChange={(e) => setActions(e.target.value)} />
            )}
            <Select className="h-7 w-20" value={n} onChange={(e) => setN(Number(e.target.value))}>
              {[100, 200, 500, 1000, 2000].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </Select>
          </>
        }
      >
        {tab === 'logs' ? (
          !logs.data?.records.length ? (
            <Empty>No records.</Empty>
          ) : (
            <div className="max-h-[70vh] space-y-0.5 overflow-y-auto font-mono text-xs">
              {[...logs.data.records].reverse().map((r, i) => (
                <div key={i} className={cn('whitespace-pre-wrap break-all', tone(r.rec.level))}>
                  {r.line}
                </div>
              ))}
            </div>
          )
        ) : !dec.data?.records.length ? (
          <Empty>No decisions for this run.</Empty>
        ) : (
          <div className="max-h-[70vh] overflow-auto">
            <Table>
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Strategy</th>
                  <th>Action</th>
                  <th>Code</th>
                  <th>Side</th>
                  <th>Price</th>
                  <th>Qty</th>
                  <th>Order</th>
                </tr>
              </thead>
              <tbody>
                {[...dec.data.records].reverse().map((d, i) => (
                  <tr key={i} className="font-mono text-xs">
                    <td className="text-muted">{String(d.sim_ts ?? '')}</td>
                    <td>{String(d.strategy ?? '')}</td>
                    <td>
                      <Badge tone="accent">{String(d.action ?? '')}</Badge>
                    </td>
                    <td>{String(d.code ?? '')}</td>
                    <td className={d.side === 'BUY' ? 'text-good' : d.side === 'SELL' ? 'text-bad' : ''}>{String(d.side ?? '')}</td>
                    <td>{String(d.px ?? '')}</td>
                    <td>{String(d.qty ?? '')}</td>
                    <td className="text-muted">{String(d.coid ?? '')}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          </div>
        )}
      </Card>
    </div>
  )
}
