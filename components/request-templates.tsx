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
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Send, Trash2, X, Save, FileCode } from 'lucide-react'
import { GlassCard } from '@/components/ui/glass-card'
import { ModernButton } from '@/components/ui/modern-button'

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

  // Close dialog when component unmounts or slug changes
  useEffect(() => {
    return () => {
      setShowCreateDialog(false)
    }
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
      <div className="p-4 border-b border-slate-200/80 flex items-center justify-between bg-white/50 backdrop-blur-sm shadow-sm">
        <div className="flex items-center gap-2">
          <FileCode className="w-5 h-5 text-violet-600" />
          <h2 className="text-lg font-semibold bg-clip-text text-transparent bg-gradient-to-r from-violet-900 to-slate-900">
            Request Templates
          </h2>
        </div>
        <ModernButton
          size="sm"
          onClick={() => setShowCreateDialog(true)}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Add Template
        </ModernButton>
      </div>

      {templates?.length === 0 ? (
        <div className="p-8 sm:p-12 text-center text-slate-500 h-full flex flex-col items-center justify-center">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="h-20 w-20 bg-gradient-to-br from-violet-50 to-pink-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-violet-100/50 shadow-sm"
          >
            <FileCode className="w-10 h-10 text-violet-400" />
          </motion.div>
          <p className="font-semibold text-slate-900 text-lg mb-1">No request templates configured.</p>
          <p className="text-sm mt-1 max-w-xs mx-auto text-slate-600">Create templates to quickly send test requests for debugging.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-1 p-2 overflow-y-auto overflow-smooth scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent">
          {templates?.map((template) => (
            <div
              key={template.id}
              className="group p-4 hover:bg-violet-50/60 rounded-xl transition-all duration-200 border border-transparent hover:border-violet-200/80 hover:shadow-sm relative overflow-hidden"
            >
              <div className="flex items-start justify-between relative z-10">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-3 mb-2">
                    <span className="px-2.5 py-1 bg-violet-600 text-white text-[10px] font-bold tracking-wider rounded-lg uppercase">
                      {template.method}
                    </span>
                    <h3 className="font-bold text-slate-900 truncate group-hover:text-violet-700 transition-colors">
                      {template.name}
                    </h3>
                  </div>
                  <div className="flex items-center gap-2 text-slate-500 font-mono text-xs mb-2">
                    <Send className="w-3.5 h-3.5" />
                    <span className="truncate max-w-md">{template.url}</span>
                  </div>
                  {template.description && (
                    <p className="text-sm text-slate-600 mb-3 line-clamp-2 max-w-xl">
                      {template.description}
                    </p>
                  )}
                  <div className="flex items-center gap-4 text-[10px] text-slate-400 font-medium">
                    <span className="flex items-center gap-1">
                      Created: {new Date(template.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <ModernButton
                    variant="glass"
                    size="sm"
                    onClick={() => handleSend(template)}
                    leftIcon={<Send className="w-3.5 h-3.5" />}
                  >
                    Test
                  </ModernButton>
                  <ModernButton
                    variant="ghost"
                    size="sm"
                    className="text-pink-600 hover:bg-pink-50 hover:text-pink-700"
                    onClick={() => handleDelete(template.id)}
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

      <AnimatePresence>
        {showCreateDialog && (
          <TemplateDialog
            onSave={handleCreate}
            onCancel={() => setShowCreateDialog(false)}
          />
        )}
      </AnimatePresence>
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
    <div className="fixed inset-0 flex items-center justify-center z-[100] p-4">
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
        className="relative w-full max-w-2xl z-[101]"
      >
        <GlassCard className="p-0 overflow-hidden shadow-2xl border-2 border-slate-200/60 rounded-3xl">
          <div className="p-6 border-b border-slate-200/50 flex items-center justify-between bg-white/50">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 bg-violet-100 rounded-lg flex items-center justify-center text-violet-600">
                <Plus className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Create Request Template</h3>
            </div>
            <button
              onClick={onCancel}
              className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-500"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="p-6 space-y-6 bg-white/30 backdrop-blur-md max-h-[70vh] overflow-y-auto">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 ml-1">
                  Template Name <span className="text-pink-500">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Test Production Sync"
                  className="w-full px-4 py-2.5 bg-white/50 border-2 border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all placeholder:text-slate-400"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 ml-1">
                  HTTP Method <span className="text-pink-500">*</span>
                </label>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                  className="w-full px-4 py-2.5 bg-white/50 border-2 border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all cursor-pointer"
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

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700 ml-1">
                Target URL <span className="text-pink-500">*</span>
              </label>
              <input
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://your-api.com/webhook"
                className="w-full px-4 py-2.5 bg-white/50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all placeholder:text-slate-400 font-mono text-sm"
                required
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700 ml-1">
                Headers (JSON)
              </label>
              <div className="relative group">
                <textarea
                  value={headers}
                  onChange={(e) => setHeaders(e.target.value)}
                  placeholder='{"Content-Type": "application/json"}'
                  rows={3}
                  className="w-full px-4 py-3 bg-slate-900 text-slate-100 border-2 border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50 transition-all font-mono text-sm placeholder:text-slate-600"
                />
                <div className="absolute top-3 right-3 text-slate-600 group-hover:text-slate-400 transition-colors pointer-events-none">
                  {'{ }'}
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700 ml-1">
                Request Body
              </label>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder='{"event": "test.ping", "data": {}}'
                rows={5}
                className="w-full px-4 py-3 bg-slate-900 text-slate-100 border border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/50 font-mono text-sm placeholder:text-slate-600"
              />
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700 ml-1">
                Description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Briefly describe what this template tests..."
                className="w-full px-4 py-2.5 bg-white/50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all placeholder:text-slate-400"
              />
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
              Save Template
            </ModernButton>
          </div>
        </GlassCard>
      </motion.div>
    </div>
  )
}

