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

  async function loadRules() {
    try {
      setLoading(true)
      const data = await getForwardingRules(slug)
      setRules(data)
    } catch (error) {
      console.error('Failed to load forwarding rules:', error)
    } finally {
      setLoading(false)
    }
  }

  async function handleCreate(ruleData: CreateForwardingRuleRequest) {
    try {
      const newRule = await createForwardingRule(slug, ruleData)
      setRules([newRule, ...rules])
      setShowCreateDialog(false)
    } catch (error: any) {
      toast.error(`Failed to create rule: ${error.message}`)
    }
  }

  async function handleUpdate(ruleId: string, updates: Partial<CreateForwardingRuleRequest & { enabled?: boolean }>) {
    try {
      const updated = await updateForwardingRule(ruleId, updates)
      setRules(rules.map(r => r.id === ruleId ? updated : r))
      setEditingRule(null)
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
      setRules(rules.filter(r => r.id !== ruleId))
    } catch (error: any) {
      toast.error(`Failed to delete rule: ${error.message}`)
    }
  }

  async function handleToggle(rule: ForwardingRule) {
    await handleUpdate(rule.id, { enabled: !rule.enabled })
  }

  if (loading && rules?.length === 0) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-500">Loading forwarding rules...</p>
      </div>
    )
  }

  return (
    <div>
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Forwarding Rules</h2>
        <button
          onClick={() => setShowCreateDialog(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
        >
          + Add Rule
        </button>
      </div>

      {rules?.length === 0 ? (
        <div className="p-8 text-center text-gray-500">
          <p>No forwarding rules configured.</p>
          <p className="text-sm mt-2">Add a rule to automatically forward incoming requests to another URL.</p>
        </div>
      ) : (
        <div className="divide-y divide-gray-200">
          {rules?.map((rule) => (
            <div key={rule.id} className="p-4 hover:bg-gray-50">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`px-2 py-1 text-xs font-semibold rounded ${
                      rule.enabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {rule.enabled ? 'Enabled' : 'Disabled'}
                    </span>
                    {rule.method && (
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-semibold rounded">
                        {rule.method}
                      </span>
                    )}
                  </div>
                  <p className="font-mono text-sm text-gray-700 mb-1">{rule.target_url}</p>
                  <div className="text-xs text-gray-500">
                    Max retries: {rule.max_retries} • Created: {new Date(rule.created_at).toLocaleDateString()}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleToggle(rule)}
                    className={`px-3 py-1 text-xs rounded ${
                      rule.enabled
                        ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        : 'bg-green-200 text-green-700 hover:bg-green-300'
                    }`}
                  >
                    {rule.enabled ? 'Disable' : 'Enable'}
                  </button>
                  <button
                    onClick={() => setEditingRule(rule)}
                    className="px-3 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(rule.id)}
                    className="px-3 py-1 text-xs bg-red-100 text-red-700 rounded hover:bg-red-200"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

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

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    
    if (!targetURL.trim()) {
      toast.error('Target URL is required', { duration: 5000 })
      return
    }

    // Validate headers JSON
    let parsedHeaders: Record<string, any> = {}
    if (headers.trim()) {
      try {
        parsedHeaders = JSON.parse(headers)
      } catch (error) {
        toast.error('Invalid JSON in headers field', { duration: 5000 })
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
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 shadow-xl max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-semibold mb-4">
          {rule ? 'Edit Forwarding Rule' : 'Create Forwarding Rule'}
        </h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Target URL *
            </label>
            <input
              type="url"
              value={targetURL}
              onChange={(e) => setTargetURL(e.target.value)}
              placeholder="https://example.com/webhook"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Method (optional)
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Use original</option>
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="PATCH">PATCH</option>
                <option value="DELETE">DELETE</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Max Retries
              </label>
              <input
                type="number"
                value={maxRetries}
                onChange={(e) => setMaxRetries(parseInt(e.target.value) || 3)}
                min="1"
                max="10"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Headers (JSON, optional)
            </label>
            <textarea
              value={headers}
              onChange={(e) => setHeaders(e.target.value)}
              placeholder='{"Authorization": "Bearer token", "X-Custom-Header": "value"}'
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
            />
            <p className="text-xs text-gray-500 mt-1">Leave empty to use original headers</p>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="enabled"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="w-4 h-4"
            />
            <label htmlFor="enabled" className="text-sm text-gray-700">
              Enable this rule
            </label>
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save'}
            </button>
            <button
              type="button"
              onClick={onCancel}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
            >
              Cancel
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

