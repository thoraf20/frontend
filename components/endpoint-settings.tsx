'use client'

import { useState, useEffect } from 'react'
import {
  getEndpointSettings,
  updateEndpointSettings,
  type EndpointSettings,
} from '@/lib/api'
import { useToast } from './ui/toast'
import { motion } from 'framer-motion'
import { ShieldCheck, Zap, Lock, Save, AlertCircle, Info, Settings2, ShieldAlert } from 'lucide-react'
import { GlassCard } from '@/components/ui/glass-card'
import { ModernButton } from '@/components/ui/modern-button'

interface EndpointSettingsProps {
  slug: string
}

export default function EndpointSettings({ slug }: EndpointSettingsProps) {
  const [settings, setSettings] = useState<EndpointSettings | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [hmacSecret, setHmacSecret] = useState('')
  const [hmacAlgorithm, setHmacAlgorithm] = useState<'sha256' | 'sha1' | 'sha512'>('sha256')
  const [rateLimitMin, setRateLimitMin] = useState<string>('')
  const [rateLimitHour, setRateLimitHour] = useState<string>('')
  const [rateLimitDay, setRateLimitDay] = useState<string>('')

  const toast = useToast()

  useEffect(() => {
    loadSettings()
  }, [slug])

  async function loadSettings() {
    try {
      setLoading(true)
      const data = await getEndpointSettings(slug)
      setSettings(data)
      setHmacAlgorithm(data.hmac_algorithm || 'sha256')
      setRateLimitMin(data.rate_limit_per_minute?.toString() || '')
      setRateLimitHour(data.rate_limit_per_hour?.toString() || '')
      setRateLimitDay(data.rate_limit_per_day?.toString() || '')
    } catch (error) {
      console.error('Failed to load settings:', error)
      toast.error('Failed to load endpoint configuration')
    } finally {
      setLoading(false)
    }
  }

  async function handleSave() {
    setSaving(true)
    try {
      const updates: Partial<EndpointSettings> = {
        hmac_algorithm: hmacAlgorithm,
      }

      if (hmacSecret.trim()) {
        updates.hmac_secret = hmacSecret.trim()
      }

      updates.rate_limit_per_minute = rateLimitMin.trim() ? parseInt(rateLimitMin) : undefined
      updates.rate_limit_per_hour = rateLimitHour.trim() ? parseInt(rateLimitHour) : undefined
      updates.rate_limit_per_day = rateLimitDay.trim() ? parseInt(rateLimitDay) : undefined

      const updated = await updateEndpointSettings(slug, updates)
      setSettings(updated)
      setHmacSecret('') // Clear the secret field after save
      toast.success('Configuration updated successfully')
    } catch (error: any) {
      toast.error(`Update failed: ${error.message}`)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="p-12 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-600 mx-auto"></div>
        <p className="mt-4 text-slate-500 font-medium">Fetching endpoint configuration...</p>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-8 max-w-4xl mx-auto">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-slate-100 rounded-lg">
          <Settings2 className="w-5 h-5 text-slate-600" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">Advanced Configuration</h2>
          <p className="text-xs text-slate-500 font-medium">Security, validation, and throughput control</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8">
        {/* Security Section */}
        <GlassCard className="p-8">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-amber-50 rounded-xl">
                <ShieldCheck className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">HMAC Integrity Verification</h3>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Incoming Payload Validation</p>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 ml-1">Secret Key</label>
                <div className="relative">
                  <input
                    type="password"
                    value={hmacSecret}
                    onChange={(e) => setHmacSecret(e.target.value)}
                    placeholder={settings?.hmac_secret === '***' ? '••••••••••••••••' : 'Enter signing secret'}
                    className="w-full px-4 py-2.5 bg-white/50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20 transition-all font-mono text-sm placeholder:text-slate-300"
                  />
                  <Lock className="absolute right-4 top-3 w-4 h-4 text-slate-300" />
                </div>
                <p className="text-[10px] text-slate-400 font-medium ml-1">
                  {settings?.hmac_secret === '***' ? 'A secret is currently active. Provide a new one to overwrite.' : 'Leave empty to bypass signature verification.'}
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 ml-1">Hashing Algorithm</label>
                <select
                  value={hmacAlgorithm}
                  onChange={(e) => setHmacAlgorithm(e.target.value as any)}
                  className="w-full px-4 py-2.5 bg-white/50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-amber-500/20 transition-all cursor-pointer font-bold text-slate-700"
                >
                  <option value="sha256">HMAC-SHA256 (Recommended)</option>
                  <option value="sha512">HMAC-SHA512</option>
                  <option value="sha1">HMAC-SHA1 (Legacy)</option>
                </select>
              </div>
            </div>

            <div className="flex items-start gap-3 p-4 bg-amber-50/50 border border-amber-100 rounded-2xl">
              <ShieldAlert className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
              <div className="space-y-1">
                <p className="text-xs font-bold text-amber-900 uppercase tracking-tight">Security Warning</p>
                <p className="text-[11px] text-amber-800 font-medium leading-relaxed">
                  Enabling HMAC verification will reject all requests that do not include a valid signature header. Ensure your client correctly signs the payload.
                </p>
              </div>
            </div>
          </div>
        </GlassCard>

        {/* Rate Limiting Section */}
        <GlassCard className="p-8">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-violet-50 rounded-xl">
                <Zap className="w-5 h-5 text-violet-600" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900">Traffic Shaping</h3>
                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Rate Limit Thresholds</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { label: 'Per Minute', value: rateLimitMin, setter: setRateLimitMin, color: 'blue' },
              { label: 'Per Hour', value: rateLimitHour, setter: setRateLimitHour, color: 'indigo' },
              { label: 'Per Day', value: rateLimitDay, setter: setRateLimitDay, color: 'violet' },
            ].map(limit => (
              <div key={limit.label} className="space-y-2">
                <label className="text-xs font-bold text-slate-500 ml-1 uppercase tracking-wider">{limit.label}</label>
                <div className="relative">
                  <input
                    type="number"
                    value={limit.value}
                    onChange={(e) => limit.setter(e.target.value)}
                    placeholder="∞"
                    className={`w-full px-4 py-3 bg-white/50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-${limit.color}-500/20 transition-all font-black text-slate-900 placeholder:text-slate-300`}
                  />
                  {!limit.value && (
                    <div className="absolute right-4 top-3 text-[10px] font-black text-slate-300 uppercase">UNLIMITED</div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div className="mt-8 flex items-center gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-100">
            <Info className="w-4 h-4 text-slate-400 shrink-0" />
            <p className="text-[10px] text-slate-500 font-medium leading-relaxed">
              Exceeding these limits will trigger a <code className="bg-slate-200 px-1 rounded font-bold">429 Too Many Requests</code> response. Thresholds are managed globally per endpoint.
            </p>
          </div>
        </GlassCard>

        <ModernButton
          onClick={handleSave}
          isLoading={saving}
          className="w-full py-6 text-base font-black shadow-xl shadow-slate-900/10"
          leftIcon={<Save className="w-5 h-5" />}
        >
          Propagate Configuration
        </ModernButton>
      </div>
    </div>
  )
}
