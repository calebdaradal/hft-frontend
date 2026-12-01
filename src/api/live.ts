import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { createElement } from 'react'
import type { LiveTick, LogRec, PaperRun, Recorder } from './types'

interface LiveCtx {
  connected: boolean
  now: number | null
  recorder: Recorder | null
  paper: PaperRun[]
  logs: LogRec[]
  clearLogs: () => void
}

const Ctx = createContext<LiveCtx>({ connected: false, now: null, recorder: null, paper: [], logs: [], clearLogs: () => {} })
const MAX_LOGS = 600

export function LiveProvider({ children }: { children: ReactNode }) {
  const [connected, setConnected] = useState(false)
  const [snap, setSnap] = useState<{ now: number | null; recorder: Recorder | null; paper: PaperRun[] }>({ now: null, recorder: null, paper: [] })
  const [logs, setLogs] = useState<LogRec[]>([])
  const wsRef = useRef<WebSocket | null>(null)

  useEffect(() => {
    let stop = false
    let retry = 0
    let timer: number | undefined

    const open = () => {
      const proto = location.protocol === 'https:' ? 'wss' : 'ws'
      const ws = new WebSocket(`${proto}://${location.host}/ws/live`)
      wsRef.current = ws
      ws.onopen = () => {
        retry = 0
        setConnected(true)
      }
      ws.onmessage = (ev) => {
        const m = JSON.parse(ev.data) as LiveTick
        if (m.type !== 'tick') return
        setSnap({ now: m.now, recorder: m.recorder, paper: m.paper })
        if (m.logs.length) setLogs((p) => [...p, ...m.logs].slice(-MAX_LOGS))
      }
      ws.onclose = () => {
        setConnected(false)
        if (stop) return
        retry = Math.min(retry + 1, 6)
        timer = window.setTimeout(open, 500 * 2 ** retry)
      }
    }
    open()
    return () => {
      stop = true
      window.clearTimeout(timer)
      wsRef.current?.close()
    }
  }, [])

  return createElement(Ctx.Provider, { value: { connected, ...snap, logs, clearLogs: () => setLogs([]) } }, children)
}

export const useLive = () => useContext(Ctx)
