'use client'

import { useState, useEffect } from 'react'
import {
  getRetentionPolicy,
  updateRetentionPolicy,
  type RetentionPolicy,
} from '@/lib/api'
import { useToast } from './ui/toast'
interface RetentionPolicyProps {
  slug: string
}

export default function RetentionPolicy({ slug }: RetentionPolicyProps) {
  const toast = useToast()
  const [policy, setPolicy] = useState<RetentionPolicy | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [retentionDays, setRetentionDays] = useState<string>('30')
  const [autoDelete, setAutoDelete] = useState(false)
  const [archiveEnabled, setArchiveEnabled] = useState(false)
  const [archivePath, setArchivePath] = useState('')

  useEffect(() => {
    loadPolicy()
  }, [slug])

  async function loadPolicy() {
    try {
      setLoading(true)
      const data = await getRetentionPolicy(slug)
      setPolicy(data)
      setRetentionDays(data.retention_days.toString())
      setAutoDelete(data.auto_delete)
      setArchiveEnabled(data.archive_enabled)
      setArchivePath(data.archive_path || '')
    } catch (error) {
      toast.error('Failed to load retention policy')
    } finally {
      setLoading(false)
    }
  }

  async function handleSave() {
    setSaving(true)
    try {
      const updates: Partial<RetentionPolicy> = {
        retention_days: parseInt(retentionDays) || 30,
        auto_delete: autoDelete,
        archive_enabled: archiveEnabled,
      }

      if (archiveEnabled && archivePath.trim()) {
        updates.archive_path = archivePath.trim()
      }

      const updated = await updateRetentionPolicy(slug, updates)
      setPolicy(updated)
      toast.success('Retention policy saved successfully!')
    } catch (error: any) {
      toast.error(`Failed to save retention policy: ${error.message}`)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-500">Loading retention policy...</p>
      </div>
    )
  }

  return (
    <div className="p-6">
      <h2 className="text-xl font-semibold mb-6">Retention Policy</h2>

      <div className="space-y-6">
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="font-semibold mb-4">Request Retention</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Retention Period (days)
              </label>
              <input
                type="number"
                value={retentionDays}
                onChange={(e) => setRetentionDays(e.target.value)}
                min="1"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <p className="text-xs text-gray-500 mt-1">
                Requests older than this will be automatically deleted if auto-delete is enabled
              </p>
            </div>

            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="autoDelete"
                checked={autoDelete}
                onChange={(e) => setAutoDelete(e.target.checked)}
                className="w-4 h-4"
              />
              <label htmlFor="autoDelete" className="text-sm text-gray-700">
                Automatically delete old requests
              </label>
            </div>
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="font-semibold mb-4">Archive Settings</h3>
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                id="archiveEnabled"
                checked={archiveEnabled}
                onChange={(e) => setArchiveEnabled(e.target.checked)}
                className="w-4 h-4"
              />
              <label htmlFor="archiveEnabled" className="text-sm text-gray-700">
                Enable archiving
              </label>
            </div>

            {archiveEnabled && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Archive Path
                </label>
                <input
                  type="text"
                  value={archivePath}
                  onChange={(e) => setArchivePath(e.target.value)}
                  placeholder="/path/to/archive"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Path where archived requests will be stored
                </p>
              </div>
            )}
          </div>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Retention Policy'}
        </button>
      </div>
    </div>
  )
}

