'use client'

import { useState, useEffect } from 'react'
import {
  getForwardingRules,
  createForwardingRule,
  updateForwardingRule,
  deleteForwardingRule,
  type ForwardingRule,
  type CreateForwardingRuleRequest,
} from '@/lib/api'
import { useToast } from './ui/toast'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, X, Save, Send, Trash2, Edit2, Share2, Globe, RefreshCcw, Activity } from 'lucide-react'
import { GlassCard } from '@/components/ui/glass-card'
import { ModernButton } from '@/components/ui/modern-button'

interface ForwardingRulesProps {
  slug: string
}

export default function ForwardingRules({ slug }: ForwardingRulesProps) {
  const toast = useToast()
  const [rules, setRules] = useState<ForwardingRule[]>([])
  const [loading, setLoading] = useState(false)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [editingRule, setEditingRule] = useState<ForwardingRule | null>(null)

  useEffect(() => {
    loadRules()
  }, [slug])

  // Close dialogs when component unmounts or slug changes
  useEffect(() => {
    return () => {
      setShowCreateDialog(false)
      setEditingRule(null)
    }
  }, [slug])

  async function loadRules() {
    try {
      setLoading(true)
      const data = await getForwardingRules(slug)
      setRules(data)
    } catch (error) {
      console.error('Failed to load forwarding rules:', error)
      toast.error('Failed to load forwarding rules')
    } finally {
      setLoading(false)
    }
  }

  async function handleCreate(ruleData: CreateForwardingRuleRequest) {
    try {
      const newRule = await createForwardingRule(slug, ruleData)
      setRules([newRule, ...rules])
      setShowCreateDialog(false)
      toast.success('Forwarding rule created')
    } catch (error: any) {
      toast.error(`Failed to create rule: ${error.message}`)
    }
  }

  async function handleUpdate(ruleId: string, updates: Partial<CreateForwardingRuleRequest & { enabled?: boolean }>) {
    try {
      const updated = await updateForwardingRule(ruleId, updates)
      setRules(rules?.map(r => r.id === ruleId ? updated : r))
      setEditingRule(null)
      toast.success('Forwarding rule updated')
    } catch (error: any) {
      toast.error(`Failed to update rule: ${error.message}`)
    }
  }

  async function handleDelete(ruleId: string) {
    if (!confirm('Are you sure you want to delete this forwarding rule?')) {
      return
    }
    try {
      await deleteForwardingRule(ruleId)
      setRules(rules?.filter(r => r.id !== ruleId))
      toast.success('Forwarding rule deleted')
    } catch (error: any) {
      toast.error(`Failed to delete rule: ${error.message}`)
    }
  }

  async function handleToggle(rule: ForwardingRule) {
    await handleUpdate(rule.id, { enabled: !rule.enabled })
  }

  if (loading && rules?.length === 0) {
    return (
      <div className="p-8 sm:p-12 text-center h-full flex flex-col items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="rounded-full h-10 w-10 border-4 border-violet-200 border-t-violet-600 mb-4"
        />
        <p className="text-slate-600 font-medium">Loading rules...</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-white/40 relative">
      <div className="p-4 border-b border-slate-200/80 flex items-center justify-between bg-white/50 backdrop-blur-sm relative z-[60] shadow-sm">
        <div className="flex items-center gap-2">
          <Share2 className="w-5 h-5 text-violet-600" />
          <h2 className="text-lg font-semibold bg-clip-text text-transparent bg-gradient-to-r from-violet-900 to-slate-900">
            Forwarding Rules
          </h2>
        </div>
        <ModernButton
          size="sm"
          onClick={() => setShowCreateDialog(true)}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Add Rule
        </ModernButton>
      </div>

      <div className="flex-1 overflow-y-auto relative z-10">
        {rules?.length === 0 ? (
          <div className="p-8 sm:p-12 text-center text-slate-500 h-full flex flex-col items-center justify-center">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="h-20 w-20 bg-gradient-to-br from-violet-50 to-blue-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-violet-100/50 shadow-sm"
            >
              <Globe className="w-10 h-10 text-violet-400" />
            </motion.div>
            <p className="font-semibold text-slate-900 text-lg mb-1">No forwarding rules configured.</p>
            <p className="text-sm mt-1 max-w-xs mx-auto text-slate-600">Automatically forward incoming requests to your production or development APIs.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-1 p-2">
            {rules?.map((rule) => (
              <div
                key={rule.id}
                className="group p-4 hover:bg-violet-50/60 rounded-xl transition-all duration-200 border border-transparent hover:border-violet-200/80 hover:shadow-sm relative overflow-hidden"
              >
                <div className="flex items-start justify-between relative z-10">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`px-2 py-0.5 text-[10px] font-bold tracking-wider rounded-lg uppercase ${rule.enabled
                          ? 'bg-green-100 text-green-700'
                          : 'bg-slate-100 text-slate-600'
                        }`}>
                        {rule.enabled ? 'Enabled' : 'Disabled'}
                      </span>
                      {rule.method && (
                        <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-[10px] font-bold tracking-wider rounded-lg uppercase">
                          {rule.method}
                        </span>
                      )}
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-bold tracking-wider rounded-lg uppercase flex items-center gap-1">
                        <RefreshCcw className="w-2 h-2" />
                        {rule.max_retries} Retries
                      </span>
                    </div>

                    <div className="flex items-center gap-2 text-slate-900 font-mono text-sm mb-2 group-hover:text-violet-700 transition-colors">
                      <Globe className="w-4 h-4 text-slate-400 group-hover:text-violet-500" />
                      <span className="truncate max-w-2xl font-bold">{rule.target_url}</span>
                    </div>

                    <div className="text-[10px] text-slate-400 font-medium">
                      Created: {new Date(rule.created_at).toLocaleDateString()}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity ml-4">
                    <ModernButton
                      variant="glass"
                      size="sm"
                      onClick={() => handleToggle(rule)}
                    >
                      {rule.enabled ? 'Disable' : 'Enable'}
                    </ModernButton>
                    <ModernButton
                      variant="glass"
                      size="sm"
                      onClick={() => setEditingRule(rule)}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </ModernButton>
                    <ModernButton
                      variant="ghost"
                      size="sm"
                      className="text-pink-600 hover:bg-pink-50 hover:text-pink-700"
                      onClick={() => handleDelete(rule.id)}
                    >
                      <Trash2 className="w-4 h-4" />
                    </ModernButton>
                  </div>
                </div>
                <div className="absolute top-0 right-0 h-full w-24 bg-gradient-to-l from-violet-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" />
              </div>
            ))}
          </div>
        )}
      </div>

      <AnimatePresence>
        {showCreateDialog && (
          <ForwardingRuleDialog
            onSave={handleCreate}
            onCancel={() => setShowCreateDialog(false)}
          />
        )}
        {editingRule && (
          <ForwardingRuleDialog
            rule={editingRule}
            onSave={(updates) => handleUpdate(editingRule.id, updates)}
            onCancel={() => setEditingRule(null)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}

interface ForwardingRuleDialogProps {
  rule?: ForwardingRule
  onSave: (rule: CreateForwardingRuleRequest & { enabled?: boolean }) => void
  onCancel: () => void
}

function ForwardingRuleDialog({ rule, onSave, onCancel }: ForwardingRuleDialogProps) {
  const [targetURL, setTargetURL] = useState(rule?.target_url || '')
  const [method, setMethod] = useState(rule?.method || '')
  const [headers, setHeaders] = useState(JSON.stringify(rule?.headers || {}, null, 2))
  const [maxRetries, setMaxRetries] = useState(rule?.max_retries || 3)
  const [enabled, setEnabled] = useState(rule?.enabled ?? true)
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  // Handle Escape key to close dialog
  useEffect(() => {
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onCancel()
      }
    }
    document.addEventListener('keydown', handleEscape)
    // Prevent body scroll when modal is open
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = 'unset'
    }
  }, [onCancel])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!targetURL.trim()) {
      toast.error('Target URL is required')
      return
    }

    let parsedHeaders: Record<string, any> = {}
    if (headers.trim()) {
      try {
        parsedHeaders = JSON.parse(headers)
      } catch (error) {
        toast.error('Invalid JSON in headers field')
        return
      }
    }

    setSaving(true)
    try {
      const ruleData: CreateForwardingRuleRequest & { enabled?: boolean } = {
        target_url: targetURL.trim(),
        method: method || undefined,
        headers: Object.keys(parsedHeaders).length > 0 ? parsedHeaders : undefined,
        max_retries: maxRetries,
        enabled,
      }
      onSave(ruleData)
    } catch (error) {
      console.error('Failed to save rule:', error)
      toast.error('Failed to save forwarding rule')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="absolute inset-0 flex items-center justify-center z-40 p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onCancel}
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-md"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl z-[41]"
      >
        <GlassCard className="p-0 overflow-hidden shadow-2xl border-2 border-slate-200/60 rounded-3xl">
          <div className="p-6 border-b border-slate-200/50 flex items-center justify-between bg-white/50">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 bg-violet-100 rounded-lg flex items-center justify-center text-violet-600">
                <Globe className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">
                {rule ? 'Edit Forwarding Rule' : 'Create Forwarding Rule'}
              </h3>
            </div>
            <button
              onClick={onCancel}
              className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-500"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-6 bg-white/30 backdrop-blur-md max-h-[70vh] overflow-y-auto">
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700 ml-1">
                Target URL <span className="text-pink-500">*</span>
              </label>
              <input
                type="url"
                value={targetURL}
                onChange={(e) => setTargetURL(e.target.value)}
                placeholder="https://your-api.com/webhook"
                className="w-full px-4 py-2.5 bg-white/50 border-2 border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all font-mono text-sm placeholder:text-slate-400"
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 ml-1">
                  HTTP Method
                </label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white/50 border-2 border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all cursor-pointer"
                >
                  <option value="">Use original</option>
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                  <option value="PUT">PUT</option>
                  <option value="PATCH">PATCH</option>
                  <option value="DELETE">DELETE</option>
                </select>
                <p className="text-[10px] text-slate-500 ml-1">Leave as "Use original" to preserve the incoming method.</p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 ml-1">
                  Max Retries
                </label>
                <div className="relative">
                  <input
                    type="number"
                    value={maxRetries}
                    onChange={(e) => setMaxRetries(parseInt(e.target.value) || 1)}
                    min="1"
                    max="10"
                    className="w-full px-4 py-2.5 bg-white/50 border-2 border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all"
                  />
                  <RefreshCcw className="absolute right-4 top-3 w-4 h-4 text-slate-300" />
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700 ml-1">
                Custom Headers (JSON)
              </label>
              <textarea
                value={headers}
                onChange={(e) => setHeaders(e.target.value)}
                placeholder='{"Authorization": "Bearer token"}'
                rows={4}
                className="w-full px-4 py-3 bg-slate-900 text-slate-100 border-2 border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50 transition-all font-mono text-sm placeholder:text-slate-600"
              />
              <p className="text-[10px] text-slate-500 ml-1">Add or override headers for the forwarded request.</p>
            </div>

            <div className="flex items-center gap-3 p-3 bg-violet-50/60 rounded-xl border border-violet-200/80 hover:bg-violet-50/80 transition-colors">
              <input
                type="checkbox"
                id="enabled"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="w-4 h-4 rounded text-violet-600 focus:ring-violet-500"
              />
              <label htmlFor="enabled" className="text-sm font-medium text-slate-700 cursor-pointer">
                Enable this forwarding rule
              </label>
            </div>
          </form>

          <div className="p-6 border-t border-slate-200/50 bg-slate-50/50 flex gap-3">
            <ModernButton
              variant="secondary"
              className="flex-1"
              onClick={onCancel}
              leftIcon={<X className="w-4 h-4" />}
            >
              Cancel
            </ModernButton>
            <ModernButton
              className="flex-1"
              type="submit"
              onClick={(e) => handleSubmit(e as any)}
              isLoading={saving}
              leftIcon={<Save className="w-4 h-4" />}
            >
              {rule ? 'Update Rule' : 'Save Rule'}
            </ModernButton>
          </div>
        </GlassCard>
      </motion.div>
    </div>
  )
}
