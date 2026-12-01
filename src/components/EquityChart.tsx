import { AreaSeries, ColorType, createChart, type IChartApi, type ISeriesApi, type UTCTimestamp } from 'lightweight-charts'
import { useEffect, useRef } from 'react'
import type { SeriesPoint } from '@/api/types'

export function EquityChart({ data, height = 280 }: { data: SeriesPoint[]; height?: number }) {
  const el = useRef<HTMLDivElement>(null)
  const chart = useRef<IChartApi | null>(null)
  const series = useRef<ISeriesApi<'Area'> | null>(null)

  useEffect(() => {
    if (!el.current) return
    const c = createChart(el.current, {
      height,
      layout: { background: { type: ColorType.Solid, color: 'transparent' }, textColor: '#7d8aa5' },
      grid: { vertLines: { color: '#1a2130' }, horzLines: { color: '#1a2130' } },
      rightPriceScale: { borderColor: '#263044' },
      timeScale: { borderColor: '#263044', timeVisible: true, secondsVisible: false },
      autoSize: true,
    })
    series.current = c.addSeries(AreaSeries, {
      lineColor: '#4c9aff',
      topColor: 'rgba(76,154,255,0.30)',
      bottomColor: 'rgba(76,154,255,0.02)',
      lineWidth: 2,
    })
    chart.current = c
    return () => {
      c.remove()
      chart.current = null
      series.current = null
    }
  }, [height])

  useEffect(() => {
    if (!series.current) return
    const seen = new Set<number>()
    const pts = data
      .map((p) => ({ time: Math.floor(p.t / 1e9) as UTCTimestamp, value: p.equity }))
      .filter((p) => Number.isFinite(p.value) && !seen.has(p.time) && seen.add(p.time))
      .sort((a, b) => a.time - b.time)
    series.current.setData(pts)
    chart.current?.timeScale().fitContent()
  }, [data])

  return <div ref={el} style={{ height }} className="w-full" />
}
