export type Json = Record<string, unknown>

export interface Recorder {
  pid?: number
  session?: string
  symbol?: string
  uptime_s?: number
  connected?: boolean
  last_msg_age_s?: number
  messages?: Record<string, number>
  rows_written?: number
  gaps?: number
  reconnects?: number
  rtt_ms_p50?: number
  rtt_ms_p95?: number
  rtt_ms_max?: number
  alive?: boolean
  [k: string]: unknown
}

export interface PaperStatus {
  [k: string]: unknown
  equity?: number
  pnl?: number
  position?: number
  mid?: number
  ticks?: number
  fills?: number
  killed?: boolean
  kill_reason?: string
  state?: string
}

export interface PaperRun {
  name: string
  strategy?: string
  spec?: { name: string; strategy: string; queue?: string; capital: number; symbol?: string; chunk_s: number }
  status: PaperStatus | null
  service: { pid?: number; heartbeat?: number; chunk?: number; status?: string; alive?: boolean } | null
}

export interface Dataset {
  dataset_id: number
  name: string
  tag: string
  n_events: number
  quality_score: number | null
  start_ts: number
  end_ts: number
}

export interface RunInfo {
  name: string
  summary: { ticks?: number; fills?: number; decisions?: number; pnl?: number; start_equity?: number; end_equity?: number; position?: number } | null
}

export interface Job {
  id: number
  title: string
  action: string
  cmd: string
  status: string
  started: number
  ended: number | null
  code: number | null
  username: string
  progress: { frac?: number; label?: string } | null
  output?: string | null
}

export interface Gate {
  [k: string]: unknown
}

export interface Verdict {
  eval_id?: string | number
  strategy?: string
  dataset_id?: number
  overall?: string
  gates?: Record<string, unknown>
  [k: string]: unknown
}

export interface AppState {
  now: number
  home: string
  home_source: string
  disk_free_gb: number
  disk_total_gb: number
  recorder: Recorder | null
  raw: { symbol?: string; start?: number; end?: number; segments?: number; mb?: number } | null
  datasets: Dataset[]
  paper: PaperRun[]
  runs: RunInfo[]
  readiness: { ready?: boolean; verdict?: string | null; checks?: Record<string, boolean>; gates?: Record<string, string> | null; actions?: string[] } | null
  verdict: Verdict | null
  files: { dir: string; name: string; size: number; mtime: number }[]
  jobs: Job[]
  streams: string[]
  strategies: string[]
  live: LiveStatus
}

export interface LiveStatus {
  enabled: boolean
  [k: string]: unknown
}

export interface LogRec {
  line: string
  rec: { ts?: string; ts_ns?: number; run_id?: string; stream?: string; component?: string; event?: string; level?: string; [k: string]: unknown }
}

export interface ParamDef {
  section: string
  key: string
  type: 'int' | 'float'
  min: number
  max: number
  description: string
  default: number | null
}

export interface Preset {
  id: number
  name: string
  strategy: string
  params: Record<string, Record<string, number>>
  note: string
  updated: number
}

export interface DbRun {
  run_name: string
  kind: string
  status: string
  strategy: string
  equity: number | null
  pnl: number | null
  fills: number | null
  updated: number
  params: Record<string, Record<string, number>> | null
  capital: number | null
  created_by: string | null
}

export interface SeriesPoint {
  t: number
  equity: number
  pos?: number
  mid?: number
}

export interface LiveTick {
  type: 'tick'
  now: number
  recorder: Recorder | null
  paper: PaperRun[]
  logs: LogRec[]
}

export interface BotIssue {
  level: 'error' | 'warn'
  code: string
  msg: string
}

export interface BotHealth {
  ok: boolean
  now: number
  issues: BotIssue[]
  recorder: {
    desired: boolean
    alive: boolean
    pid: number | null
    connected: boolean | null
    uptime_s: number | null
    last_msg_age_s: number | null
    last_error: string | null
    restarts: number
    retry_error: string | null
  }
  paper: {
    name: string
    desired: boolean
    alive: boolean
    pid: number | null
    status: string | null
    reason: string | null
    heartbeat_age_s: number | null
    restarts: number
    retry_error: string | null
  }[]
  supervisor: { enabled: boolean; running: boolean; last_tick_age_s: number | null }
  events: { ts: number; level: 'info' | 'warn' | 'error'; msg: string }[]
}
