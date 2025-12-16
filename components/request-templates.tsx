'use client'

import { useState, useEffect } from 'react'
import {
  getRequestTemplates,
  createRequestTemplate,
  deleteRequestTemplate,
  sendTemplateRequest,
  type RequestTemplate,
  type CreateRequestTemplateRequest,
} from '@/lib/api'
import { useToast } from './ui/toast'
interface RequestTemplatesProps {
  slug: string
}

export default function RequestTemplates({ slug }: RequestTemplatesProps) {
  const toast = useToast()
  const [templates, setTemplates] = useState<RequestTemplate[]>([])
  const [loading, setLoading] = useState(false)
  const [showCreateDialog, setShowCreateDialog] = useState(false)

  useEffect(() => {
    loadTemplates()
  }, [slug])

  async function loadTemplates() {
    try {
      setLoading(true)
      const data = await getRequestTemplates(slug)
      setTemplates(data)
    } catch (error) {
      toast.error('Failed to load templates')
    } finally {
      setLoading(false)
    }
  }

  async function handleCreate(templateData: CreateRequestTemplateRequest) {
    try {
      const newTemplate = await createRequestTemplate(slug, templateData)
      setTemplates([newTemplate, ...templates])
      setShowCreateDialog(false)
    } catch (error: any) {
      toast.error(`Failed to create template: ${error.message}`)
    }
  }

  async function handleDelete(templateId: string) {
    if (!confirm('Are you sure you want to delete this template?')) {
      return
    }
    try {
      await deleteRequestTemplate(templateId)
      setTemplates(templates?.filter(t => t.id !== templateId))
    } catch (error: any) {
      toast.error(`Failed to delete template: ${error.message}`)
    }
  }

  async function handleSend(template: RequestTemplate) {
    try {
      const result = await sendTemplateRequest(template.id)
      toast.success(`Request sent! Status: ${result.status}`)
    } catch (error: any) {
      toast.error(`Failed to send request: ${error.message}`)
    }
  }

  if (loading && templates?.length === 0) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-500">Loading templates...</p>
      </div>
    )
  }

  return (
    <div>
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Request Templates</h2>
        <button
          onClick={() => setShowCreateDialog(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
        >
          + Add Template
        </button>
      </div>

      {templates?.length === 0 ? (
        <div className="p-8 text-center text-gray-500">
          <p>No request templates configured.</p>
          <p className="text-sm mt-2">Create templates to quickly send test requests.</p>
        </div>
      ) : (
        <div className="divide-y divide-gray-200">
          {templates?.map((template) => (
            <div key={template.id} className="p-4 hover:bg-gray-50">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-semibold rounded">
                      {template.method}
                    </span>
                    <h3 className="font-semibold">{template.name}</h3>
                  </div>
                  <p className="font-mono text-sm text-gray-700 mb-1">{template.url}</p>
                  {template.description && (
                    <p className="text-xs text-gray-500 mb-2">{template.description}</p>
                  )}
                  <div className="text-xs text-gray-500">
                    Created: {new Date(template.created_at).toLocaleDateString()}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => handleSend(template)}
                    className="px-3 py-1 text-xs bg-green-100 text-green-700 rounded hover:bg-green-200"
                  >
                    Send
                  </button>
                  <button
                    onClick={() => handleDelete(template.id)}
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
        <TemplateDialog
          onSave={handleCreate}
          onCancel={() => setShowCreateDialog(false)}
        />
      )}
    </div>
  )
}

interface TemplateDialogProps {
  onSave: (template: CreateRequestTemplateRequest) => void
  onCancel: () => void
}

function TemplateDialog({ onSave, onCancel }: TemplateDialogProps) {
  const toast = useToast()
  const [name, setName] = useState('')
  const [method, setMethod] = useState('POST')
  const [url, setUrl] = useState('')
  const [headers, setHeaders] = useState('{}')
  const [body, setBody] = useState('')
  const [description, setDescription] = useState('')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!name.trim() || !url.trim()) {
      toast.error('Name and URL are required')
      return
    }

    // Validate headers JSON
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
      const templateData: CreateRequestTemplateRequest = {
        name: name.trim(),
        method,
        url: url.trim(),
        headers: Object.keys(parsedHeaders).length > 0 ? parsedHeaders : undefined,
        body: body.trim() || undefined,
        description: description.trim() || undefined,
      }
      onSave(templateData)
    } catch (error) {
      toast.error('Failed to save template')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4 shadow-xl max-h-[90vh] overflow-y-auto">
        <h3 className="text-lg font-semibold mb-4">Create Request Template</h3>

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
                placeholder="Test Webhook"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Method *
              </label>
              <select
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="PATCH">PATCH</option>
                <option value="DELETE">DELETE</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              URL *
            </label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://example.com/webhook"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Headers (JSON, optional)
            </label>
            <textarea
              value={headers}
              onChange={(e) => setHeaders(e.target.value)}
              placeholder='{"Content-Type": "application/json", "Authorization": "Bearer token"}'
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Body (optional)
            </label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder='{"key": "value"}'
              rows={4}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description (optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Template description"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex gap-2">
            <button
              type="submit"
              disabled={saving}
              className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Template'}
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

