import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { post, api } from '@/api/client'
import { useAction, useNow, useParamSchema, usePresets, useState_ } from '@/api/hooks'
import type { Preset } from '@/api/types'
import { Badge, Button, Card, Empty, ErrorText, Field, Input, Select, Table } from '@/components/ui'
import { ago, num, pnlClass } from '@/lib/utils'

type Overrides = Record<string, Record<string, string>>

function toOverrides(o: Overrides): Record<string, Record<string, number>> {
  const out: Record<string, Record<string, number>> = {}
  for (const [sec, kv] of Object.entries(o))
    for (const [k, v] of Object.entries(kv)) if (v.trim() !== '') (out[sec] ??= {})[k] = Number(v)
  return out
}

function fromPreset(p: Preset['params']): Overrides {
  const out: Overrides = {}
  for (const [sec, kv] of Object.entries(p)) for (const [k, v] of Object.entries(kv)) (out[sec] ??= {})[k] = String(v)
  return out
}

export default function Paper() {
  const qc = useQueryClient()
  const st = useState_(4000)
  const now = useNow()
  const schema = useParamSchema()
  const presets = usePresets()
  const act = useAction()

  const [name, setName] = useState('paper1')
  const [strategy, setStrategy] = useState('glft')
  const [capital, setCapital] = useState('1000')
  const [chunk, setChunk] = useState('600')
  const [presetId, setPresetId] = useState('')
  const [ov, setOv] = useState<Overrides>({})
  const [presetName, setPresetName] = useState('')

  const start = useMutation({
    mutationFn: () =>
      post<{ job: number }>('/paper/start', {
        name,
        strategy,
        capital: Number(capital),
        chunk_s: Number(chunk),
        preset_id: presetId ? Number(presetId) : null,
        overrides: toOverrides(ov),
      }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['jobs'] })
      void qc.invalidateQueries({ queryKey: ['state'] })
    },
  })

  const savePreset = useMutation({
    mutationFn: () => post<Preset>('/presets', { name: presetName, strategy, params: toOverrides(ov) }),
    onSuccess: (p) => {
      setPresetName('')
      setPresetId(String(p.id))
      void qc.invalidateQueries({ queryKey: ['presets'] })
    },
  })
  const delPreset = useMutation({
    mutationFn: (id: number) => api(`/presets/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      setPresetId('')
      void qc.invalidateQueries({ queryKey: ['presets'] })
    },
  })

  const sections = useMemo(() => {
    const m = new Map<string, NonNullable<typeof schema.data>['params']>()
    for (const p of schema.data?.params ?? []) m.set(p.section, [...(m.get(p.section) ?? []), p])
    return [...m.entries()]
  }, [schema.data])

  const pickPreset = (id: string) => {
    setPresetId(id)
    const p = presets.data?.find((x) => String(x.id) === id)
    if (p) {
      setOv(fromPreset(p.params))
      setStrategy(p.strategy)
    }
  }

  const runs = st.data?.paper ?? []
  const strategies = schema.data?.strategies ?? ['glft', 'imbalance']

  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold">Paper runs</h1>

      <Card title="Start a run">
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <Field label="Run name">
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </Field>
            <Field label="Strategy">
              <Select value={strategy} onChange={(e) => setStrategy(e.target.value)}>
                {strategies.map((s) => (
                  <option key={s}>{s}</option>
                ))}
              </Select>
            </Field>
            <Field label="Capital (USDT)">
              <Input type="number" value={capital} onChange={(e) => setCapital(e.target.value)} />
            </Field>
            <Field label="Chunk (s)">
              <Input type="number" value={chunk} onChange={(e) => setChunk(e.target.value)} />
            </Field>
            <Field label="Preset">
              <Select value={presetId} onChange={(e) => pickPreset(e.target.value)}>
                <option value="">— none —</option>
                {presets.data?.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Parameter overrides (new runs only)</h3>
              <Button size="sm" onClick={() => setOv({})}>
                Reset to defaults
              </Button>
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
              {sections.map(([sec, defs]) => (
                <fieldset key={sec} className="rounded-md border border-line p-3">
                  <legend className="px-1 text-xs uppercase text-muted">{sec}</legend>
                  <div className="space-y-2">
                    {defs.map((d) => (
                      <Field key={d.key} label={d.description} hint={`${d.min} – ${d.max}`}>
                        <Input
                          type="number"
                          step={d.type === 'int' ? 1 : 'any'}
                          min={d.min}
                          max={d.max}
                          placeholder={d.default != null ? String(d.default) : ''}
                          value={ov[sec]?.[d.key] ?? ''}
                          onChange={(e) => setOv((o) => ({ ...o, [sec]: { ...o[sec], [d.key]: e.target.value } }))}
                        />
                      </Field>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
          </div>

          <ErrorText error={start.error ?? savePreset.error ?? delPreset.error} />
          {start.data && <Badge tone="good">Started – job #{start.data.job}</Badge>}
          <div className="flex flex-wrap items-end gap-3">
            <Button variant="good" onClick={() => start.mutate()} disabled={start.isPending || !name}>
              {start.isPending ? 'Starting…' : 'Start paper run'}
            </Button>
            <div className="ml-auto flex items-end gap-2">
              <Field label="Save overrides as preset">
                <Input className="w-44" placeholder="preset name" value={presetName} onChange={(e) => setPresetName(e.target.value)} />
              </Field>
              <Button onClick={() => savePreset.mutate()} disabled={!presetName || savePreset.isPending}>
                Save preset
              </Button>
              {presetId && (
                <Button variant="danger" onClick={() => confirm('Delete this preset?') && delPreset.mutate(Number(presetId))}>
                  Delete
                </Button>
              )}
            </div>
          </div>
        </div>
      </Card>

      <Card title="Existing runs">
        {runs.length === 0 ? (
          <Empty>No paper runs.</Empty>
        ) : (
          <Table>
            <thead>
              <tr>
                <th>Name</th>
                <th>State</th>
                <th>Strategy</th>
                <th>Equity</th>
                <th>PnL</th>
                <th>Heartbeat</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {runs.map((r) => {
                const alive = !!r.service?.alive
                const killed = !!r.status?.killed
                return (
                  <tr key={r.name}>
                    <td className="font-medium">{r.name}</td>
                    <td>
                      <Badge tone={killed ? 'bad' : alive ? 'good' : 'muted'}>{killed ? 'killed' : alive ? 'running' : 'stopped'}</Badge>
                    </td>
                    <td>{r.strategy ?? r.spec?.strategy}</td>
                    <td className="font-mono">{num(r.status?.equity)}</td>
                    <td className={`font-mono ${pnlClass(r.status?.pnl)}`}>{num(r.status?.pnl)}</td>
                    <td className="text-muted">{r.service?.heartbeat ? ago(now - r.service.heartbeat) : '–'}</td>
                    <td className="space-x-1.5 text-right">
                      {alive ? (
                        <Button size="sm" variant="danger" onClick={() => act.mutate({ action: 'paper_stop', params: { name: r.name } })}>
                          Stop
                        </Button>
                      ) : (
                        <Button size="sm" onClick={() => act.mutate({ action: 'paper_resume', params: { name: r.name } })}>
                          Resume
                        </Button>
                      )}
                      {killed && (
                        <Button
                          size="sm"
                          onClick={() => {
                            const note = prompt('Why is it safe to clear the kill switch? (min 3 chars)')
                            if (note) act.mutate({ action: 'paper_reset', params: { name: r.name, note } })
                          }}
                        >
                          Clear kill
                        </Button>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </Table>
        )}
        <div className="mt-3">
          <ErrorText error={act.error} />
        </div>
      </Card>
    </div>
  )
}
