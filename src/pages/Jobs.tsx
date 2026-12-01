import { useState } from 'react'
import { useJob, useJobs } from '@/api/hooks'
import { Badge, Card, Empty, Table } from '@/components/ui'
import { cn, when } from '@/lib/utils'

const tone = (s: string) => (s === 'ok' || s === 'done' ? 'good' : s === 'running' ? 'accent' : s === 'failed' || s === 'error' ? 'bad' : 'muted')

export default function Jobs() {
  const jobs = useJobs()
  const [sel, setSel] = useState<number | null>(null)
  const detail = useJob(sel)
  return (
    <div className="space-y-5">
      <h1 className="text-xl font-semibold">Jobs</h1>
      <div className="grid gap-5 xl:grid-cols-2">
        <Card title="Recent jobs">
          {!jobs.data?.length ? (
            <Empty>No jobs yet.</Empty>
          ) : (
            <Table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Title</th>
                  <th>Status</th>
                  <th>User</th>
                  <th>Started</th>
                </tr>
              </thead>
              <tbody>
                {jobs.data.map((j) => (
                  <tr key={j.id} onClick={() => setSel(j.id)} className={cn('cursor-pointer hover:bg-panel2', sel === j.id && 'bg-panel2')}>
                    <td className="font-mono">{j.id}</td>
                    <td>
                      {j.title}
                      {j.progress?.frac != null && j.progress.frac >= 0 && j.status === 'running' && (
                        <div className="mt-1 h-1 overflow-hidden rounded bg-line">
                          <div className="h-full bg-accent" style={{ width: `${Math.round(j.progress.frac * 100)}%` }} />
                        </div>
                      )}
                    </td>
                    <td>
                      <Badge tone={tone(j.status)}>{j.status}</Badge>
                    </td>
                    <td className="text-muted">{j.username}</td>
                    <td className="text-muted">{when(j.started)}</td>
                  </tr>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
        <Card title={detail.data ? `Job #${detail.data.id} – ${detail.data.title}` : 'Output'}>
          {!detail.data ? (
            <Empty>Select a job.</Empty>
          ) : (
            <div className="space-y-2">
              <div className="font-mono text-xs text-muted">$ {detail.data.cmd}</div>
              {detail.data.progress?.label && <div className="text-xs text-accent">{detail.data.progress.label}</div>}
              <pre className="max-h-[60vh] overflow-auto whitespace-pre-wrap rounded-md bg-bg p-3 font-mono text-xs">{detail.data.output || '(no output yet)'}</pre>
              {detail.data.code != null && <div className="text-xs text-muted">exit code {detail.data.code}</div>}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
