import { useState } from 'react'
import { useAction, useDbRuns, useState_ } from '@/api/hooks'
import { Badge, Button, Card, Empty, ErrorText, Field, Input, Select, Table } from '@/components/ui'
import { int, num, pnlClass, when } from '@/lib/utils'

// Catalog timestamps are ns for recorded data; fixtures may be s or ms. Normalise by magnitude.
const iso = (ts: number) => {
  const ms = ts > 1e16 ? ts / 1e6 : ts > 1e11 ? ts : ts * 1000
  return new Date(ms).toISOString().slice(0, 16).replace('T', ' ')
}

export default function Research() {
  const st = useState_(10_000)
  const runs = useDbRuns()
  const act = useAction()
  const strategies = st.data?.strategies ?? ['glft', 'imbalance']
  const [strategy, setStrategy] = useState('glft')
  const [capital, setCapital] = useState('1000')
  const [bStart, setBStart] = useState('')
  const [bEnd, setBEnd] = useState('')
  const [bName, setBName] = useState('')
  const [sent, setSent] = useState<number | null>(null)

  const run = (action: string, params: Record<string, unknown> = {}) =>
    act.mutate({ action, params }, { onSuccess: (r) => setSent(r.job) })

  const v = st.data?.verdict
  const gates = (v?.gates ?? {}) as Record<string, unknown>

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold">Research</h1>

      <Card title="Build dataset from raw recordings">
        <div className="grid items-end gap-3 sm:grid-cols-4">
          <Field label="Start (UTC)" hint="YYYY-MM-DD or YYYY-MM-DDTHH:MM">
            <Input value={bStart} onChange={(e) => setBStart(e.target.value)} />
          </Field>
          <Field label="End (UTC)">
            <Input value={bEnd} onChange={(e) => setBEnd(e.target.value)} />
          </Field>
          <Field label="Name (optional)">
            <Input value={bName} onChange={(e) => setBName(e.target.value)} />
          </Field>
          <div className="flex gap-2">
            <Button variant="primary" onClick={() => run('data_build', { start: bStart, end: bEnd, name: bName })}>
              Build
            </Button>
            <Button onClick={() => run('filters')}>Check filters</Button>
          </div>
        </div>
        {st.data?.raw && (
          <p className="mt-3 text-xs text-muted">
            Raw: {st.data.raw.symbol} · {st.data.raw.start != null ? iso(st.data.raw.start) : '–'} → {st.data.raw.end != null ? iso(st.data.raw.end) : '–'} · {int(st.data.raw.segments)} segments · {num(st.data.raw.mb, 0)} MB
          </p>
        )}
      </Card>

      <Card
        title="Datasets"
        actions={
          <>
            <Select className="h-7 w-32" value={strategy} onChange={(e) => setStrategy(e.target.value)}>
              {strategies.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </Select>
            <Input className="h-7 w-24" type="number" value={capital} onChange={(e) => setCapital(e.target.value)} title="Replay capital" />
            <Button size="sm" onClick={() => run('controls')}>
              Validation controls
            </Button>
          </>
        }
      >
        {!st.data?.datasets.length ? (
          <Empty>No datasets yet. Build one from the raw recordings.</Empty>
        ) : (
          <Table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Tag</th>
                <th>Events</th>
                <th>Quality</th>
                <th>From</th>
                <th>To</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {st.data.datasets.map((d) => (
                <tr key={d.dataset_id}>
                  <td className="font-mono">{d.dataset_id}</td>
                  <td>{d.name}</td>
                  <td>
                    <Badge>{d.tag}</Badge>
                  </td>
                  <td className="font-mono">{int(d.n_events)}</td>
                  <td className="font-mono">{num(d.quality_score)}</td>
                  <td className="text-muted">{iso(d.start_ts)}</td>
                  <td className="text-muted">{iso(d.end_ts)}</td>
                  <td className="space-x-1.5 text-right">
                    <Button size="sm" onClick={() => run('evaluate', { dataset: d.dataset_id, strategy })}>
                      Evaluate
                    </Button>
                    <Button size="sm" onClick={() => run('replay', { dataset: d.dataset_id, strategy, capital: Number(capital) })}>
                      Replay
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
        <div className="mt-3 space-y-2">
          <ErrorText error={act.error} />
          {sent != null && <Badge tone="good">Job #{sent} started – see the Jobs page</Badge>}
        </div>
      </Card>

      <Card title="Latest verdict" actions={v?.overall && <Badge tone={/pass|ok|go/i.test(String(v.overall)) ? 'good' : 'warn'}>{String(v.overall)}</Badge>}>
        {!v ? (
          <Empty>No evaluation yet.</Empty>
        ) : (
          <div className="space-y-3 text-sm">
            <div className="text-muted">
              eval #{v.eval_id} · {v.strategy} · dataset {v.dataset_id}
            </div>
            <div className="grid gap-2 sm:grid-cols-4">
              {Object.entries(gates).map(([g, val]) => (
                <div key={g} className="rounded-md border border-line p-2">
                  <div className="text-xs text-muted">{g}</div>
                  <div className="font-mono text-xs">{typeof val === 'object' ? JSON.stringify(val) : String(val)}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>

      <Card title="Run comparison (database registry)">
        {!runs.data?.length ? (
          <Empty>No runs mirrored yet.</Empty>
        ) : (
          <Table>
            <thead>
              <tr>
                <th>Run</th>
                <th>Kind</th>
                <th>Strategy</th>
                <th>Status</th>
                <th>Equity</th>
                <th>PnL</th>
                <th>Fills</th>
                <th>Overrides</th>
                <th>Updated</th>
              </tr>
            </thead>
            <tbody>
              {runs.data.map((r) => (
                <tr key={r.run_name}>
                  <td className="font-medium">{r.run_name}</td>
                  <td>{r.kind}</td>
                  <td>{r.strategy}</td>
                  <td>{r.status}</td>
                  <td className="font-mono">{num(r.equity)}</td>
                  <td className={`font-mono ${pnlClass(r.pnl)}`}>{num(r.pnl)}</td>
                  <td className="font-mono">{int(r.fills)}</td>
                  <td className="max-w-56 truncate font-mono text-xs text-muted" title={JSON.stringify(r.params)}>
                    {r.params && Object.keys(r.params).length ? JSON.stringify(r.params) : '–'}
                  </td>
                  <td className="text-muted">{when(r.updated)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  )
}
