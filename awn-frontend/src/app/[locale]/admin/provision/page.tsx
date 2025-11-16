'use client'

import * as React from 'react'
import { useRouter } from 'next/navigation'
import { API_BASE_URL } from '@/lib/api'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export default function ProvisionAdminPage({ params }: { params: { locale: string } }) {
  const locale = params.locale
  const [adminToken, setAdminToken] = React.useState('')
  const [password, setPassword] = React.useState('')
  const [onlyMissing, setOnlyMissing] = React.useState(true)
  const [loading, setLoading] = React.useState(false)
  const [results, setResults] = React.useState<any[]>([])
  const [error, setError] = React.useState('')

  async function fetchTherapists() {
    const res = await fetch(`${API_BASE_URL}/therapists`)
    if (!res.ok) throw new Error('Failed to load therapists')
    return res.json()
  }

  async function handleProvisionAll(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    setLoading(true)
    setResults([])
    try {
      const { data } = await fetchTherapists()
      const therapists = data || []
      const items = therapists
        .filter((t: any) => !onlyMissing || !t.auth_user_id)
        .map((t: any) => ({ slug: t.slug, password }))

      if (!items.length) {
        setError('No therapists to provision (check "only missing").')
        setLoading(false)
        return
      }

      const resp = await fetch(`${API_BASE_URL}/auth/specialists/provision-bulk`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(adminToken ? { 'x-admin-token': adminToken } : {})
        },
        body: JSON.stringify({ items })
      })

      const json = await resp.json()
      if (!resp.ok) throw new Error(json?.error || 'Provision failed')
      setResults(json?.results || [])
    } catch (err: any) {
      setError(err?.message || 'Unknown error')
    } finally {
      setLoading(false)
    }
  }

  function downloadCSV() {
    if (!results.length) return
    const rows = [['slug','email','password','userId','success','error']]
    for (const r of results) {
      rows.push([r.slug || '', r.email || '', r.password || '', r.userId || '', String(r.success), r.error || ''])
    }
    const csv = rows.map(r => r.map(c => '"'+String(c).replace(/"/g,'""')+'"').join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'provision-results.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className="px-6 py-8">
      <h1 className="text-2xl font-bold mb-4">Admin: Provision Therapists</h1>

      <form onSubmit={handleProvisionAll} className="space-y-4 max-w-3xl">
        <div>
          <Label>Admin Token</Label>
          <Input value={adminToken} onChange={(e) => setAdminToken(e.target.value)} placeholder="Enter ADMIN_PROVISION_TOKEN" />
          <p className="text-sm text-gray-500 mt-1">The admin token from backend .env - required to call the endpoint (keep secret).</p>
        </div>

        <div>
          <Label>Default Password</Label>
          <Input value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Use a default password for all" />
        </div>

        <div className="flex items-center gap-2">
          <input id="onlyMissing" type="checkbox" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} />
          <Label htmlFor="onlyMissing">Only provision therapists with no linked account</Label>
        </div>

        {error && <div className="text-red-600">{error}</div>}

        <div className="flex gap-4 items-center">
          <Button type="submit" disabled={loading}>{loading ? 'Provisioning...' : 'Provision All'}</Button>
          {results.length > 0 && <Button type="button" onClick={downloadCSV}>Download CSV</Button>}
        </div>
      </form>

      {results.length > 0 && (
        <div className="mt-8">
          <h2 className="text-lg font-semibold mb-2">Results</h2>
          <div className="border rounded p-2">
            <table className="w-full table-auto text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-500"><th>Slug</th><th>Email</th><th>Password</th><th>Result</th></tr>
              </thead>
              <tbody>
                {results.map((r, i) => (
                  <tr key={i} className={r.success ? 'text-green-700' : 'text-red-700'}>
                    <td>{r.slug}</td>
                    <td>{r.email}</td>
                    <td>{r.password}</td>
                    <td>{r.success ? 'OK' : r.error}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  )
}
