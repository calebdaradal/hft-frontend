import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { api, post } from '@/api/client'
import { Badge, Button, Card, Empty, ErrorText, Table } from '@/components/ui'
import { int, when } from '@/lib/utils'

interface Src {
  src: string
  rows: number
  last_sync: number | null
  error: string | null
}

export default function DbMirror() {
  const qc = useQueryClient()
  const status = useQuery({ queryKey: ['mirror'], queryFn: () => api<Src[]>('/mirror'), refetchInterval: 15_000 })
  const [src, setSrc] = useState<string | null>(null)
  const rows = useQuery({
    queryKey: ['mirror', src],
    queryFn: () => api<{ rows: { pk: number; ref: string; label: string; data: unknown }[] }>(`/mirror/${src}?limit=200`),
    enabled: !!src,
  })
  const sync = useMutation({
    mutationFn: () => post('/mirror/sync'),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['mirror'] }),
  })
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold">Database mirror</h1>
      <p className="max-w-2xl text-sm text-muted">
        The bot stays file-based. Its SQLite catalog (datasets, runs, experiments, controls…) is mirrored read-only into the platform database so it can be
        browsed and queried here.
      </p>
      <Card
        title="Sources"
        actions={
          <Button size="sm" variant="primary" onClick={() => sync.mutate()} disabled={sync.isPending}>
            {sync.isPending ? 'Syncing…' : 'Sync now'}
          </Button>
        }
      >
        <ErrorText error={sync.error} />
        {!status.data?.length ? (
          <Empty>Nothing synced yet.</Empty>
        ) : (
          <Table>
            <thead>
              <tr>
                <th>Source</th>
                <th>Rows</th>
                <th>Last sync</th>
                <th>State</th>
              </tr>
            </thead>
            <tbody>
              {status.data.map((s) => (
                <tr key={s.src} onClick={() => setSrc(s.src)} className="cursor-pointer hover:bg-panel2">
                  <td className="font-medium">{s.src}</td>
                  <td className="font-mono">{int(s.rows)}</td>
                  <td className="text-muted">{when(s.last_sync)}</td>
                  <td>{s.error ? <Badge tone="bad">{s.error}</Badge> : <Badge tone="good">ok</Badge>}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}
      </Card>
      {src && (
        <Card title={`Rows – ${src}`}>
          {!rows.data?.rows.length ? (
            <Empty>No rows.</Empty>
          ) : (
            <div className="max-h-[60vh] overflow-auto">
              <Table>
                <thead>
                  <tr>
                    <th>Ref</th>
                    <th>Label</th>
                    <th>Data</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.data.rows.map((r) => (
                    <tr key={r.pk}>
                      <td className="font-mono text-xs">{r.ref}</td>
                      <td>{r.label}</td>
                      <td className="max-w-xl truncate font-mono text-xs text-muted" title={JSON.stringify(r.data)}>
                        {JSON.stringify(r.data)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            </div>
          )}
        </Card>
      )}
    </div>
  )
}
