import { useState, useEffect } from 'react'
import { Key, Plus, Copy, Trash2, Loader2 } from 'lucide-react'
import { generateApiKey, revokeApiKey, listApiKeys } from '../api'
import type { ApiKeyInfo, GenerateApiKeyResult } from '../api'
import { toast } from 'sonner'
import clsx from 'clsx'

export default function ApiKeys({ inline }: { inline?: boolean }) {
  const [keys, setKeys] = useState<ApiKeyInfo[]>([])
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [newName, setNewName] = useState('')
  const [revealedKey, setRevealedKey] = useState<GenerateApiKeyResult | null>(null)

  useEffect(() => { fetchKeys() }, [])

  const fetchKeys = async () => {
    try {
      const data = await listApiKeys()
      setKeys(data)
    } catch (err) {
      console.error(err)
      toast.error('Failed to load API keys')
    } finally {
      setLoading(false)
    }
  }

  const handleGenerate = async () => {
    if (!newName.trim()) { toast.error('Enter a name for the key'); return }
    setGenerating(true)
    try {
      const result = await generateApiKey(newName.trim())
      setRevealedKey(result)
      setNewName('')
      fetchKeys()
    } catch (err) {
      console.error(err)
      toast.error('Failed to generate API key')
    } finally {
      setGenerating(false)
    }
  }

  const handleRevoke = async (id: string) => {
    if (!confirm('Revoke this API key? It will stop working immediately.')) return
    try {
      await revokeApiKey(id)
      setKeys(k => k.filter(x => x.id !== id))
      toast.success('API key revoked')
    } catch (err) {
      console.error(err)
      toast.error('Failed to revoke key')
    }
  }

  const copyKey = (key: string) => {
    navigator.clipboard.writeText(key)
    toast.success('Copied to clipboard')
  }

  return (
    <div className={clsx("flex flex-col gap-8 fade-up", !inline && "pb-16 max-w-5xl mx-auto w-full")}>
      {!inline && (
        <div>
          <p className="text-xs font-semibold text-[#474747] uppercase tracking-widest mb-2">Developer</p>
          <h1
            style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.03em' }}
            className="text-4xl font-bold text-[#131b2e]"
          >
            API keys
          </h1>
          <p className="text-[#474747] mt-2 text-sm">Generate keys for programmatic access to the PE Firms API.</p>
        </div>
      )}

      {/* Generate panel */}
      <div className="surface-low rounded-3xl p-6">
        <h3
          style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em' }}
          className="text-base font-bold text-[#131b2e] mb-4"
        >
          Generate new key
        </h3>
        <div className="flex gap-3">
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleGenerate()}
            placeholder="Key name (e.g. n8n, CLI, Zapier)"
            className="input-tonal flex-1 px-4 py-3 text-sm rounded-2xl"
          />
          <button
            onClick={handleGenerate}
            disabled={generating}
            className="flex items-center gap-2 primary-gradient text-[#e2e2e2] px-5 py-3 rounded-full text-sm font-semibold spring-transition hover:opacity-90 active:scale-95 disabled:opacity-40"
          >
            {generating ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}
            Generate
          </button>
        </div>
      </div>

      {/* Revealed key banner */}
      {revealedKey && (
        <div className="surface-high rounded-3xl p-6">
          <p className="text-sm font-semibold text-[#131b2e] mb-3">
            Save your key now — you won't see it again.
          </p>
          <div className="flex items-center gap-3">
            <code className="flex-1 px-4 py-3 surface-lowest rounded-2xl text-sm font-mono break-all text-[#131b2e]">
              {revealedKey.key}
            </code>
            <button
              onClick={() => copyKey(revealedKey.key)}
              className="p-3 surface-lowest rounded-2xl hover:surface-low spring-transition"
            >
              <Copy size={16} className="text-[#131b2e]" />
            </button>
          </div>
          <button
            onClick={() => setRevealedKey(null)}
            className="mt-4 text-sm font-medium text-[#474747] hover:text-[#131b2e] spring-transition"
          >
            I've saved it
          </button>
        </div>
      )}

      {/* Keys list */}
      <div className="surface-lowest rounded-3xl overflow-hidden flex-1" style={{ backgroundColor: '#ffffff' }}>
        <div className="px-6 pt-6 pb-4">
          <h3
            style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em' }}
            className="text-base font-bold text-[#131b2e]"
          >
            Your API keys
          </h3>
        </div>
        {loading ? (
          <div className="p-12 flex justify-center">
            <Loader2 size={22} className="animate-spin text-[#474747]" />
          </div>
        ) : keys.length === 0 ? (
          <div className="p-12 text-center text-[#474747]">
            <Key size={28} className="mx-auto mb-3 opacity-25" />
            <p className="text-sm">No API keys yet. Generate one above.</p>
          </div>
        ) : (
          <div className="flex flex-col">
            {keys.map((k, i) => (
              <div
                key={k.id}
                className={clsx(
                  'flex items-center justify-between px-6 py-4 spring-transition hover:surface-low',
                  i % 2 !== 0 && 'surface-low'
                )}
              >
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl surface-high flex items-center justify-center">
                    <Key size={15} className="text-[#131b2e]" />
                  </div>
                  <div>
                    <p className="font-semibold text-[#131b2e] text-sm">{k.name}</p>
                    <p className="text-xs text-[#474747] font-mono">{k.key_prefix}…</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-xs text-[#474747]">
                    {k.created_at ? new Date(k.created_at).toLocaleDateString() : '—'}
                  </span>
                  <button
                    onClick={() => handleRevoke(k.id)}
                    className="p-2 text-[#474747] hover:text-[#131b2e] spring-transition active:scale-90"
                    title="Revoke"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
