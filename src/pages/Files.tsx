import { useState } from 'react'
import { useAction, useState_ } from '@/api/hooks'
import { Button, Card, Empty, ErrorText, Field, Input, Select, Table } from '@/components/ui'
import { num, when } from '@/lib/utils'

const WHAT = ['logs', 'decisions', 'orders', 'risk', 'errors', 'recorder', 'system', 'fills', 'equity', 'trades', 'markouts', 'data']

export default function Files() {
  const st = useState_(15_000)
  const act = useAction()
  const [what, setWhat] = useState('decisions')
  const [format, setFormat] = useState('csv')
  const [name, setName] = useState('')
  const [report, setReport] = useState('')
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold">Exports &amp; reports</h1>
      <Card title="Generate">
        <div className="grid items-end gap-3 sm:grid-cols-5">
          <Field label="Export">
            <Select value={what} onChange={(e) => setWhat(e.target.value)}>
              {WHAT.map((w) => (
                <option key={w}>{w}</option>
              ))}
            </Select>
          </Field>
          <Field label="Format">
            <Select value={format} onChange={(e) => setFormat(e.target.value)}>
              {['csv', 'json', 'jsonl', 'parquet'].map((f) => (
                <option key={f}>{f}</option>
              ))}
            </Select>
          </Field>
          <Field label="Run name (optional)">
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Button onClick={() => act.mutate({ action: 'export', params: { what, format, name } })}>Export</Button>
          <div className="flex gap-2">
            <Input placeholder="report run name" value={report} onChange={(e) => setReport(e.target.value)} />
            <Button disabled={!report} onClick={() => act.mutate({ action: 'report', params: { name: report } })}>
              Report
            </Button>
          </div>
        </div>
        <div className="mt-3">
          <ErrorText error={act.error} />
        </div>
      </Card>
      <Card title="Files">
        {!st.data?.files.length ? (
          <Empty>No exports or reports yet.</Empty>
        ) : (
          <Table>
            <thead>
              <tr>
                <th>Folder</th>
                <th>Name</th>
                <th>Size (KB)</th>
                <th>Modified</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {st.data.files.map((f) => (
                <tr key={`${f.dir}/${f.name}`}>
                  <td className="text-muted">{f.dir}</td>
                  <td>{f.name}</td>
                  <td className="font-mono">{num(f.size / 1024, 1)}</td>
                  <td className="text-muted">{when(f.mtime)}</td>
                  <td className="text-right">
                    <a className="text-accent hover:underline" href={`/api/files/${f.dir}/${encodeURIComponent(f.name)}`} target="_blank" rel="noreferrer">
                      {f.name.endsWith('.html') ? 'Open' : 'Download'}
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
    </div>
  )
}
