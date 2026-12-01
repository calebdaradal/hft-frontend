import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { api, post } from './client'
import type { AppState, BotHealth, DbRun, Job, LogRec, ParamDef, Preset, SeriesPoint } from './types'

/** Current epoch seconds, refreshed on an interval (keeps render pure). */
export function useNow(intervalMs = 5000) {
  const [now, setNow] = useState(() => Date.now() / 1000)
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now() / 1000), intervalMs)
    return () => clearInterval(t)
  }, [intervalMs])
  return now
}

export const useMe = () =>
  useQuery({ queryKey: ['me'], queryFn: () => api<{ username: string }>('/auth/me'), retry: false, staleTime: 60_000 })

export const useState_ = (refetchMs = 5000) =>
  useQuery({ queryKey: ['state'], queryFn: () => api<AppState>('/state'), refetchInterval: refetchMs })

export const useSeries = (name: string | null) =>
  useQuery({
    queryKey: ['series', name],
    queryFn: () => api<{ equity: SeriesPoint[] }>(`/series?name=${encodeURIComponent(name!)}`),
    enabled: !!name,
    refetchInterval: 10_000,
  })

export const useLogs = (stream: string, n: number, q: string, runId: string) =>
  useQuery({
    queryKey: ['logs', stream, n, q, runId],
    queryFn: () =>
      api<{ records: LogRec[] }>(`/logs?stream=${stream}&n=${n}&q=${encodeURIComponent(q)}${runId ? `&run_id=${encodeURIComponent(runId)}` : ''}`),
    refetchInterval: 5000,
  })

export const useDecisions = (name: string | null, n: number, actions: string, q: string) =>
  useQuery({
    queryKey: ['decisions', name, n, actions, q],
    queryFn: () =>
      api<{ records: Record<string, unknown>[] }>(
        `/decisions?name=${encodeURIComponent(name!)}&n=${n}&actions=${encodeURIComponent(actions)}&q=${encodeURIComponent(q)}`,
      ),
    enabled: !!name,
  })

export const useJobs = () => useQuery({ queryKey: ['jobs'], queryFn: () => api<Job[]>('/jobs?limit=50'), refetchInterval: 2500 })
export const useJob = (id: number | null) =>
  useQuery({ queryKey: ['job', id], queryFn: () => api<Job>(`/jobs/${id}`), enabled: id != null, refetchInterval: 1500 })

export const useParamSchema = () =>
  useQuery({ queryKey: ['params'], queryFn: () => api<{ params: ParamDef[]; strategies: string[] }>('/params/schema'), staleTime: Infinity })

export const usePresets = () => useQuery({ queryKey: ['presets'], queryFn: () => api<Preset[]>('/presets') })
export const useDbRuns = () => useQuery({ queryKey: ['db-runs'], queryFn: () => api<DbRun[]>('/runs?limit=200'), refetchInterval: 15_000 })

export const useBotHealth = () =>
  useQuery({ queryKey: ['bot-health'], queryFn: () => api<BotHealth>('/bot/health'), refetchInterval: 3000, retry: 1 })

export function useAction() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { action: string; params?: Record<string, unknown> }) =>
      post<{ job: number | null; message?: string }>('/actions', v),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ['jobs'] })
      void qc.invalidateQueries({ queryKey: ['state'] })
      void qc.invalidateQueries({ queryKey: ['bot-health'] })
    },
  })
}

/** Start / stop / restart the recorder or a paper run through the supervised control endpoints. */
export function useBotControl() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: (v: { kind: 'recorder' | 'paper'; op: 'start' | 'stop' | 'restart'; name?: string }) =>
      post<{ message: string }>(v.kind === 'recorder' ? `/bot/recorder/${v.op}` : `/bot/paper/${encodeURIComponent(v.name ?? '')}/${v.op}`),
    onSettled: () => {
      void qc.invalidateQueries({ queryKey: ['bot-health'] })
      void qc.invalidateQueries({ queryKey: ['state'] })
    },
  })
}
