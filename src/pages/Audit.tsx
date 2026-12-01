import { useQuery } from '@tanstack/react-query'
import { api } from '@/api/client'
import { Badge, Card, Empty, Table } from '@/components/ui'
import { when } from '@/lib/utils'

interface Row {
  id: number
  ts: number
  username: string
  action: string
  detail: string
  ip: string
  ok: boolean
}

export default function Audit() {
  const q = useQuery({ queryKey: ['audit'], queryFn: () => api<Row[]>('/audit?limit=200'), refetchInterval: 10_000 })
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold">Audit log</h1>
      <Card>
        {!q.data?.length ? (
          <Empty>No entries.</Empty>
        ) : (
          <Table>
            <thead>
              <tr>
                <th>Time</th>
                <th>User</th>
                <th>Action</th>
                <th>Result</th>
                <th>IP</th>
                <th>Detail</th>
              </tr>
            </thead>
            <tbody>
              {q.data.map((r) => (
                <tr key={r.id}>
                  <td className="whitespace-nowrap text-muted">{when(r.ts)}</td>
                  <td>{r.username}</td>
                  <td>{r.action}</td>
                  <td>
                    <Badge tone={r.ok ? 'good' : 'bad'}>{r.ok ? 'ok' : 'failed'}</Badge>
                  </td>
                  <td className="text-muted">{r.ip}</td>
                  <td className="max-w-md truncate font-mono text-xs text-muted" title={r.detail}>
                    {r.detail}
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
