'use client'

import { useState, useEffect } from 'react'
import {
  getTransformations,
  createTransformation,
  updateTransformation,
  deleteTransformation,
  testTransformation,
  type Transformation,
  type CreateTransformationRequest,
} from '@/lib/api'
import { useToast } from './ui/toast'

interface TransformationsProps {
  slug: string
}

export default function Transformations({ slug }: TransformationsProps) {
  const [transformations, setTransformations] = useState<Transformation[]>([])
  const toast = useToast()
  const [loading, setLoading] = useState(false)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [editingTransform, setEditingTransform] = useState<Transformation | null>(null)


  useEffect(() => {
    loadTransformations()
  }, [slug])

  async function loadTransformations() {
    try {
      setLoading(true)
      const data = await getTransformations(slug)
      setTransformations(data)
    } catch (error) {
      toast.error('Failed to load transformations')
    } finally {
      setLoading(false)
    }
  }

  async function handleCreate(transformData: CreateTransformationRequest) {
    try {
      const newTransform = await createTransformation(slug, transformData)
      setTransformations([newTransform, ...transformations])
      setShowCreateDialog(false)
    } catch (error: any) {
      toast.error(`Failed to create transformation: ${error.message}`)
    }
  }

  async function handleUpdate(transformId: string, updates: Partial<CreateTransformationRequest & { enabled?: boolean }>) {
    try {
      const updated = await updateTransformation(transformId, updates)
      setTransformations(transformations?.map(t => t.id === transformId ? updated : t))
      setEditingTransform(null)
    } catch (error: any) {
      toast.error(`Failed to update transformation: ${error.message}`)
    }
  }

  async function handleDelete(transformId: string) {
    if (!confirm('Are you sure you want to delete this transformation?')) {
      return
    }
    try {
      await deleteTransformation(transformId)
      setTransformations(transformations?.filter(t => t.id !== transformId))
    } catch (error: any) {
      toast.error(`Failed to delete transformation: ${error.message}`)
    }
  }

  async function handleToggle(transform: Transformation) {
    await handleUpdate(transform.id, { enabled: !transform.enabled })
  }

  if (loading && transformations?.length === 0) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-500">Loading transformations...</p>
      </div>
    )
  }

  return (
    <div>
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Transformations</h2>
        <button
          onClick={() => setShowCreateDialog(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
        >
          + Add Transformation
        </button>
      </div>

      {transformations?.length === 0 ? (
        <div className="p-8 text-center text-gray-500">
          <p>No transformations configured.</p>
          <p className="text-sm mt-2">Add a transformation to modify request/response data using JSONata, JQ, or JavaScript.</p>
        </div>
      ) : (
        <div className="divide-y divide-gray-200">
          {transformations?.map((transform) => (
            <div key={transform.id} className="p-4 hover:bg-gray-50">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className={`px-2 py-1 text-xs font-semibold rounded ${
                      transform.enabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                    }`}>
                      {transform.enabled ? 'Enabled' : 'Disabled'}
                    </span>
                    <span className="px-2 py-1 bg-purple-100 text-purple-800 text-xs font-semibold rounded">
                      {transform.language}
                    </span>
                    <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-semibold rounded">
                      {transform.apply_to}
                    </span>
                  </div>
                  <h3 className="font-semibold mb-1">{transform.name}</h3>
                  <pre className="text-xs text-gray-600 bg-gray-50 p-2 rounded mb-2 overflow-x-auto">
                    {transform.script}
                  </pre>
                  <div className="text-xs text-gray-500">
                    Created: {new Date(transform.created_at).toLocaleDateString()}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleToggle(transform)}
                    className={`px-3 py-1 text-xs rounded ${
                      transform.enabled
                        ? 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                        : 'bg-green-200 text-green-700 hover:bg-green-300'
                    }`}
                  >
                    {transform.enabled ? 'Disable' : 'Enable'}
                  </button>
                  <button
                    onClick={() => setEditingTransform(transform)}
                    className="px-3 py-1 text-xs bg-blue-100 text-blue-700 rounded hover:bg-blue-200"
                  >
                    Edit
                  </button>
                  <button
                    onClick={() => handleDelete(transform.id)}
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
        <TransformationDialog
          onSave={handleCreate}
          onCancel={() => setShowCreateDialog(false)}
        />
      )}

      {editingTransform && (
        <TransformationDialog
          transform={editingTransform}
          onSave={(updates) => handleUpdate(editingTransform.id, updates)}
          onCancel={() => setEditingTransform(null)}
        />
      )}
    </div>
  )
}

interface TransformationDialogProps {
  transform?: Transformation
  onSave: (transform: CreateTransformationRequest & { enabled?: boolean }) => void
  onCancel: () => void
}

function TransformationDialog({ transform, onSave, onCancel }: TransformationDialogProps) {
  const toast = useToast()
  const [name, setName] = useState(transform?.name || '')
  const [language, setLanguage] = useState<Transformation['language']>(transform?.language || 'jsonata')
  const [script, setScript] = useState(transform?.script || '')
  const [applyTo, setApplyTo] = useState<Transformation['apply_to']>(transform?.apply_to || 'request')
  const [enabled, setEnabled] = useState(transform?.enabled ?? true)
  const [saving, setSaving] = useState(false)
  const [testInput, setTestInput] = useState('{"example": "data"}')
  const [testOutput, setTestOutput] = useState<string | null>(null)
  const [testing, setTesting] = useState(false)

  async function handleTest() {
    if (!transform) {
      toast.warning('Save the transformation first before testing', { duration: 5000 })
      return
    }
    setTesting(true)
    try {
      const result = await testTransformation(transform.id, testInput)
      setTestOutput(result.output || result.note || 'No output')
    } catch (error: any) {
      toast.error(`Test failed: ${error.message}`, { duration: 5000 })
    } finally {
      setTesting(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    
    if (!name.trim()) {
      toast.error('Name is required', { duration: 5000 })
      return
    }
    if (!script.trim()) {
      toast.error('Script is required', { duration: 5000 })
      return
    }

    setSaving(true)
    try {
      const transformData: CreateTransformationRequest & { enabled?: boolean } = {
        name: name.trim(),
        language,
        script: script.trim(),
        apply_to: applyTo,
        enabled,
      }
      onSave(transformData)
    } catch (error) {
      toast.error('Failed to save transformation')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-4xl w-full mx-4 shadow-xl max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-semibold mb-4">
          {transform ? 'Edit Transformation' : 'Create Transformation'}
        </h3>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Name *
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="My Transformation"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Language *
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as Transformation['language'])}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="jsonata">JSONata</option>
                <option value="jq">JQ</option>
                <option value="javascript">JavaScript</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Apply To *
            </label>
            <select
              value={applyTo}
              onChange={(e) => setApplyTo(e.target.value as Transformation['apply_to'])}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            >
              <option value="request">Request</option>
              <option value="response">Response</option>
              <option value="both">Both</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Script *
            </label>
            <textarea
              value={script}
              onChange={(e) => setScript(e.target.value)}
              placeholder={language === 'jsonata' ? '$' : language === 'jq' ? '.' : 'return data;'}
              rows={8}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
              required
            />
            <p className="text-xs text-gray-500 mt-1">
              {language === 'jsonata' && 'JSONata expression (e.g., $ to return all, $.field to extract field)'}
              {language === 'jq' && 'JQ expression (e.g., . to return all, .field to extract field)'}
              {language === 'javascript' && 'JavaScript function that receives data and returns transformed result'}
            </p>
          </div>

          {transform && (
            <div className="border-t border-gray-200 pt-4">
              <h4 className="font-semibold mb-2">Test Transformation</h4>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Test Input (JSON)
                  </label>
                  <textarea
                    value={testInput}
                    onChange={(e) => setTestInput(e.target.value)}
                    rows={6}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Output
                  </label>
                  <textarea
                    value={testOutput || ''}
                    readOnly
                    rows={6}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 font-mono text-sm"
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={handleTest}
                disabled={testing}
                className="mt-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
              >
                {testing ? 'Testing...' : 'Test'}
              </button>
            </div>
          )}

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="enabled"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="w-4 h-4"
            />
            <label htmlFor="enabled" className="text-sm text-gray-700">
              Enable this transformation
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

