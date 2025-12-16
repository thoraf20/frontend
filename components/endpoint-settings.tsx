'use client'

import { useState, useEffect } from 'react'
import {
  getEndpointSettings,
  updateEndpointSettings,
  type EndpointSettings,
} from '@/lib/api'
import { useToast } from './ui/toast'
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

      if (rateLimitMin.trim()) {
        updates.rate_limit_per_minute = parseInt(rateLimitMin) || undefined
      }

      if (rateLimitHour.trim()) {
        updates.rate_limit_per_hour = parseInt(rateLimitHour) || undefined
      }

      if (rateLimitDay.trim()) {
        updates.rate_limit_per_day = parseInt(rateLimitDay) || undefined
      }

      const updated = await updateEndpointSettings(slug, updates)
      setSettings(updated)
      toast.success('Settings saved successfully!')
    } catch (error: any) {
      toast.error(`Failed to save settings: ${error.message}`)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-500">Loading settings...</p>
      </div>
    )
  }

  return (
    <div className="p-6">
      <h2 className="text-xl font-semibold mb-6">Endpoint Settings</h2>

      <div className="space-y-6">
        {/* HMAC Signature Verification */}
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="font-semibold mb-4">HMAC Signature Verification</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Secret Key
              </label>
              <input
                type="password"
                value={hmacSecret}
                onChange={(e) => setHmacSecret(e.target.value)}
                placeholder={settings?.hmac_secret === '***' ? 'Secret is set (enter new to change)' : 'Enter secret key'}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
              />
              <p className="text-xs text-gray-500 mt-1">
                Leave empty to disable signature verification
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Algorithm
              </label>
              <select
                value={hmacAlgorithm}
                onChange={(e) => setHmacAlgorithm(e.target.value as 'sha256' | 'sha1' | 'sha512')}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="sha256">SHA-256</option>
                <option value="sha1">SHA-1</option>
                <option value="sha512">SHA-512</option>
              </select>
            </div>
          </div>
        </div>

        {/* Rate Limiting */}
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="font-semibold mb-4">Rate Limiting</h3>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Per Minute
              </label>
              <input
                type="number"
                value={rateLimitMin}
                onChange={(e) => setRateLimitMin(e.target.value)}
                placeholder="Unlimited"
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Per Hour
              </label>
              <input
                type="number"
                value={rateLimitHour}
                onChange={(e) => setRateLimitHour(e.target.value)}
                placeholder="Unlimited"
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Per Day
              </label>
              <input
                type="number"
                value={rateLimitDay}
                onChange={(e) => setRateLimitDay(e.target.value)}
                placeholder="Unlimited"
                min="0"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            Leave empty for unlimited. Requests exceeding limits will return 429 Too Many Requests.
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Settings'}
        </button>
      </div>
    </div>
  )
}

