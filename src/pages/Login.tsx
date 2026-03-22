import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Building2 } from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'

export default function Login() {
  const navigate = useNavigate()
  const { signIn, signUp } = useAuth()
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setMessage(null)
    setLoading(true)
    try {
      if (mode === 'signin') {
        const { error } = await signIn(email, password)
        if (error) throw error
        navigate('/dashboard', { replace: true })
      } else {
        const { error } = await signUp(email, password)
        if (error) throw error
        setMessage('Check your email to confirm your account.')
      }
    } catch (err: any) {
      if (err?.message?.includes('Email not confirmed')) {
        setError('Please check your email to confirm your account, or disable email confirmations in your Supabase Auth settings.')
      } else if (err?.message?.includes('Invalid login credentials')) {
        setError('Invalid email or password. Please verify your credentials and try again.')
      } else {
        setError(err instanceof Error ? err.message : 'Authentication failed. Please try again.')
      }
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grain-overlay min-h-[100dvh] surface flex items-center justify-center p-6">
      <div className="w-full max-w-sm fade-up">

        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-12">
          <div className="w-11 h-11 primary-gradient rounded-2xl flex items-center justify-center ambient-shadow">
            <Building2 size={20} strokeWidth={2.5} className="text-[#e2e2e2]" />
          </div>
          <h1
            style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.03em' }}
            className="text-2xl font-bold text-[#131b2e]"
          >
            PE CRM
          </h1>
        </div>

        {/* Panel — tonal surface nesting, no border */}
        <div className="surface-low rounded-3xl p-8">
          <div className="surface-lowest rounded-2xl p-6">
            <h2
              style={{ fontFamily: 'Manrope, sans-serif', letterSpacing: '-0.02em' }}
              className="text-xl font-bold text-[#131b2e] mb-1"
            >
              {mode === 'signin' ? 'Sign in' : 'Create account'}
            </h2>
            <p className="text-sm text-[#474747] mb-6">
              {mode === 'signin'
                ? 'Access your firm intelligence platform.'
                : 'Start managing your PE network today.'}
            </p>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-xs font-semibold text-[#474747] mb-1.5 uppercase tracking-wider">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  className="input-tonal w-full px-4 py-3 text-sm text-[#131b2e] placeholder:text-[rgba(71,71,71,0.5)] rounded-xl"
                  placeholder="you@example.com"
                />
              </div>

              <div>
                <label htmlFor="password" className="block text-xs font-semibold text-[#474747] mb-1.5 uppercase tracking-wider">
                  Password
                </label>
                <input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  className="input-tonal w-full px-4 py-3 text-sm text-[#131b2e] placeholder:text-[rgba(71,71,71,0.5)] rounded-xl"
                  placeholder="••••••••"
                />
              </div>

              {error && (
                <p className="text-sm text-[#131b2e] bg-[#e2e7ff] px-4 py-3 rounded-xl">
                  {error}
                </p>
              )}
              {message && (
                <p className="text-sm text-[#131b2e] bg-[#e2e7ff] px-4 py-3 rounded-xl">
                  {message}
                </p>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 primary-gradient text-[#e2e2e2] font-semibold rounded-full text-sm spring-transition hover:scale-[1.015] hover:opacity-90 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed ambient-shadow mt-2"
              >
                {loading ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Sign up'}
              </button>
            </form>
          </div>

          <button
            type="button"
            onClick={() => {
              setMode(mode === 'signin' ? 'signup' : 'signin')
              setError(null)
              setMessage(null)
            }}
            className="mt-5 w-full text-sm text-[#474747] hover:text-[#131b2e] spring-transition text-center"
          >
            {mode === 'signin'
              ? "Don't have an account? Sign up"
              : 'Already have an account? Sign in'}
          </button>
        </div>

      </div>
    </div>
  )
}
