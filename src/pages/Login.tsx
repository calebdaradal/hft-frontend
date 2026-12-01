import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { post } from '@/api/client'
import { Button, ErrorText, Field, Input } from '@/components/ui'

export default function Login() {
  const nav = useNavigate()
  const qc = useQueryClient()
  const [username, setU] = useState('admin')
  const [password, setP] = useState('')
  const m = useMutation({
    mutationFn: () => post<{ username: string }>('/auth/login', { username, password }),
    onSuccess: (me) => {
      qc.setQueryData(['me'], me)
      nav('/', { replace: true })
    },
  })
  const submit = (e: FormEvent) => {
    e.preventDefault()
    m.mutate()
  }
  return (
    <div className="flex h-full items-center justify-center">
      <form onSubmit={submit} className="w-80 space-y-4 rounded-lg border border-line bg-panel p-6">
        <div>
          <h1 className="text-lg font-semibold">HFT Platform</h1>
          <p className="text-xs text-muted">Sign in to monitor and control the bot</p>
        </div>
        <Field label="Username">
          <Input value={username} onChange={(e) => setU(e.target.value)} autoComplete="username" />
        </Field>
        <Field label="Password">
          <Input type="password" value={password} onChange={(e) => setP(e.target.value)} autoComplete="current-password" autoFocus />
        </Field>
        <ErrorText error={m.error} />
        <Button variant="primary" className="w-full" disabled={m.isPending || !password}>
          {m.isPending ? 'Signing in…' : 'Sign in'}
        </Button>
      </form>
    </div>
  )
}
