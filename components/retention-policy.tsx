'use client'

import { useState, useEffect } from 'react'
import {
  getRetentionPolicy,
  updateRetentionPolicy,
  type RetentionPolicy,
} from '@/lib/api'
import { useToast } from './ui/toast'
import { motion, AnimatePresence } from 'framer-motion'
import { Clock, Archive, Shield, Save, AlertCircle, Info, Database } from 'lucide-react'
import { GlassCard } from '@/components/ui/glass-card'
import { ModernButton } from '@/components/ui/modern-button'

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
      toast.success('Retention policy secured')
    } catch (error: any) {
      toast.error(`Failed to update policy: ${error.message}`)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="p-12 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-600 mx-auto"></div>
        <p className="mt-4 text-slate-500 font-medium">Loading lifecycle policy...</p>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-8 max-w-4xl mx-auto">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-violet-100 rounded-lg">
          <Database className="w-5 h-5 text-violet-600" />
        </div>
        <div>
          <h2 className="text-xl font-bold text-slate-900">Data Retention & Lifecycle</h2>
          <p className="text-xs text-slate-500 font-medium">Manage how long your request data persists</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8">
        <GlassCard className="p-8">
          <div className="flex items-center gap-2 mb-6">
            <Clock className="w-5 h-5 text-violet-600" />
            <h3 className="font-bold text-slate-900">Request Retention</h3>
          </div>

          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 ml-1">
                  Retention Window (Days)
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={retentionDays}
                    onChange={(e) => setRetentionDays(e.target.value)}
                    min="1"
                    className="w-full px-4 py-2.5 bg-white/50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 transition-all font-mono font-bold text-slate-900"
                  />
                  <div className="absolute right-4 top-2.5 text-xs font-bold text-slate-400">DAYS</div>
                </div>
                <p className="text-[10px] text-slate-400 font-medium ml-1">
                  Requests older than this window are eligible for cleanup.
                </p>
              </div>

              <div className="p-4 bg-amber-50 rounded-2xl border border-amber-100 mt-2">
                <div className="flex gap-3">
                  <AlertCircle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                  <p className="text-[11px] text-amber-800 font-medium leading-relaxed">
                    Setting a low retention period will help keep your dashboard fast, but data cannot be recovered once purged.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 p-4 bg-white/40 border border-white/60 rounded-2xl">
              <input
                type="checkbox"
                id="autoDelete"
                checked={autoDelete}
                onChange={(e) => setAutoDelete(e.target.checked)}
                className="w-5 h-5 rounded-lg text-violet-600 focus:ring-violet-500 cursor-pointer"
              />
              <div>
                <label htmlFor="autoDelete" className="text-sm font-bold text-slate-900 cursor-pointer">
                  Activate Auto-Cleanup
                </label>
                <p className="text-[10px] text-slate-500 font-medium">Automatically purge requests outside the retention window.</p>
              </div>
            </div>
          </div>
        </GlassCard>

        <GlassCard className="p-8">
          <div className="flex items-center gap-2 mb-6">
            <Archive className="w-5 h-5 text-blue-600" />
            <h3 className="font-bold text-slate-900">Cold Storage / Archiving</h3>
          </div>

          <div className="space-y-6">
            <div className="flex items-center gap-3 p-4 bg-white/40 border border-white/60 rounded-2xl">
              <input
                type="checkbox"
                id="archiveEnabled"
                checked={archiveEnabled}
                onChange={(e) => setArchiveEnabled(e.target.checked)}
                className="w-5 h-5 rounded-lg text-blue-600 focus:ring-blue-500 cursor-pointer"
              />
              <div>
                <label htmlFor="archiveEnabled" className="text-sm font-bold text-slate-900 cursor-pointer">
                  Enable Archival Storage
                </label>
                <p className="text-[10px] text-slate-500 font-medium">Store purged requests in a specified directory before deletion.</p>
              </div>
            </div>

            <AnimatePresence>
              {archiveEnabled && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="overflow-hidden"
                >
                  <div className="space-y-2 pt-2">
                    <label className="text-sm font-semibold text-slate-700 ml-1">
                      Archive Destination Path
                    </label>
                    <input
                      type="text"
                      value={archivePath}
                      onChange={(e) => setArchivePath(e.target.value)}
                      placeholder="/var/log/flowhook/archive"
                      className="w-full px-4 py-2.5 bg-slate-900 text-slate-100 border border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/50 transition-all font-mono text-xs"
                    />
                    <div className="flex items-center gap-2 p-3 bg-blue-50/50 rounded-xl border border-blue-100">
                      <Info className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                      <p className="text-[10px] text-blue-700 font-bold">Ensure the application process has write permissions to this directory.</p>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </GlassCard>

        <ModernButton
          onClick={handleSave}
          isLoading={saving}
          className="w-full py-6 text-base font-black shadow-xl shadow-violet-500/20"
          leftIcon={<Save className="w-5 h-5" />}
        >
          Commit Policy Updates
        </ModernButton>
      </div>
    </div>
  )
}
