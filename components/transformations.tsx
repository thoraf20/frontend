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
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, X, Save, Send, Trash2, Edit2, Code2, Layers, CheckCircle2, AlertCircle } from 'lucide-react'
import { GlassCard } from '@/components/ui/glass-card'
import { ModernButton } from '@/components/ui/modern-button'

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

  // Close dialogs when component unmounts or slug changes
  useEffect(() => {
    return () => {
      setShowCreateDialog(false)
      setEditingTransform(null)
    }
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
      toast.success('Transformation created successfully')
    } catch (error: any) {
      toast.error(`Failed to create transformation: ${error.message}`)
    }
  }

  async function handleUpdate(transformId: string, updates: Partial<CreateTransformationRequest & { enabled?: boolean }>) {
    try {
      const updated = await updateTransformation(transformId, updates)
      setTransformations(transformations?.map(t => t.id === transformId ? updated : t))
      setEditingTransform(null)
      toast.success('Transformation updated')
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
      toast.success('Transformation deleted')
    } catch (error: any) {
      toast.error(`Failed to delete transformation: ${error.message}`)
    }
  }

  async function handleToggle(transform: Transformation) {
    await handleUpdate(transform.id, { enabled: !transform.enabled })
  }

  if (loading && transformations?.length === 0) {
    return (
      <div className="p-8 sm:p-12 text-center h-full flex flex-col items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="rounded-full h-10 w-10 border-4 border-violet-200 border-t-violet-600 mb-4"
        />
        <p className="text-slate-600 font-medium">Loading transformations...</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-white/40">
      <div className="p-4 border-b border-slate-200/80 flex items-center justify-between bg-white/50 backdrop-blur-sm shadow-sm">
        <div className="flex items-center gap-2">
          <Code2 className="w-5 h-5 text-violet-600" />
          <h2 className="text-lg font-semibold bg-clip-text text-transparent bg-gradient-to-r from-violet-900 to-slate-900">
            Transformations
          </h2>
        </div>
        <ModernButton
          size="sm"
          onClick={() => setShowCreateDialog(true)}
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Add Transformation
        </ModernButton>
      </div>

      <div className="flex-1 overflow-y-auto overflow-smooth scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent">
        {transformations?.length === 0 ? (
          <div className="p-8 sm:p-12 text-center text-slate-500 h-full flex flex-col items-center justify-center">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.3 }}
              className="h-20 w-20 bg-gradient-to-br from-violet-50 to-indigo-50 rounded-full flex items-center justify-center mx-auto mb-4 border border-violet-100/50 shadow-sm"
            >
              <Layers className="w-10 h-10 text-violet-400" />
            </motion.div>
            <p className="font-semibold text-slate-900 text-lg mb-1">No transformations configured.</p>
            <p className="text-sm mt-1 max-w-xs mx-auto text-slate-600">Modify request/response data using JSONata, JQ, or JavaScript.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-1 p-2">
            {transformations?.map((transform) => (
              <div
                key={transform.id}
                className="group p-4 hover:bg-violet-50/60 rounded-xl transition-all duration-200 border border-transparent hover:border-violet-200/80 hover:shadow-sm relative overflow-hidden"
              >
                <div className="flex items-start justify-between relative z-10">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <span className={`px-2 py-0.5 text-[10px] font-bold tracking-wider rounded-lg uppercase ${transform.enabled
                          ? 'bg-green-100 text-green-700'
                          : 'bg-slate-100 text-slate-600'
                        }`}>
                        {transform.enabled ? 'Enabled' : 'Disabled'}
                      </span>
                      <span className="px-2 py-0.5 bg-violet-100 text-violet-700 text-[10px] font-bold tracking-wider rounded-lg uppercase">
                        {transform.language}
                      </span>
                      <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-[10px] font-bold tracking-wider rounded-lg uppercase">
                        {transform.apply_to}
                      </span>
                    </div>

                    <h3 className="font-bold text-slate-900 mb-2 group-hover:text-violet-700 transition-colors">
                      {transform.name}
                    </h3>

                    <div className="relative group/script">
                      <pre className="text-[11px] text-slate-300 bg-slate-900 p-3 rounded-xl mb-2 overflow-x-auto max-h-32 font-mono scrollbar-hide border border-slate-800">
                        <code>{transform.script}</code>
                      </pre>
                      <div className="absolute top-2 right-2 text-slate-700 opacity-0 group-hover/script:opacity-100 transition-opacity">
                        <Code2 className="w-3 h-3" />
                      </div>
                    </div>

                    <div className="text-[10px] text-slate-400 font-medium">
                      Created: {new Date(transform.created_at).toLocaleDateString()}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity ml-4">
                    <ModernButton
                      variant="glass"
                      size="sm"
                      onClick={() => handleToggle(transform)}
                    >
                      {transform.enabled ? 'Disable' : 'Enable'}
                    </ModernButton>
                    <ModernButton
                      variant="glass"
                      size="sm"
                      onClick={() => setEditingTransform(transform)}
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </ModernButton>
                    <ModernButton
                      variant="ghost"
                      size="sm"
                      className="text-pink-600 hover:bg-pink-50 hover:text-pink-700"
                      onClick={() => handleDelete(transform.id)}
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
      </AnimatePresence>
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

  async function handleTest() {
    if (!transform) {
      toast.warning('Save the transformation first before testing')
      return
    }
    setTesting(true)
    try {
      const result = await testTransformation(transform.id, testInput)
      setTestOutput(result.output || result.note || 'No output')
    } catch (error: any) {
      toast.error(`Test failed: ${error.message}`)
    } finally {
      setTesting(false)
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()

    if (!name.trim()) {
      toast.error('Name is required')
      return
    }
    if (!script.trim()) {
      toast.error('Script is required')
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
        className="relative w-full max-w-4xl z-[101]"
      >
        <GlassCard className="p-0 overflow-hidden shadow-2xl border-2 border-slate-200/60 rounded-3xl">
          <div className="p-6 border-b border-slate-200/50 flex items-center justify-between bg-white/50">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 bg-violet-100 rounded-lg flex items-center justify-center text-violet-600">
                <Code2 className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">
                {transform ? 'Edit Transformation' : 'Create Transformation'}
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
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 ml-1">
                  Name <span className="text-pink-500">*</span>
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Filter Sensitive Data"
                  className="w-full px-4 py-2.5 bg-white/50 border-2 border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all placeholder:text-slate-400"
                  required
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 ml-1">
                  Language <span className="text-pink-500">*</span>
                </label>
                <select
                  value={language}
                  onChange={(e) => setLanguage(e.target.value as Transformation['language'])}
                  className="w-full px-4 py-2.5 bg-white/50 border-2 border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all cursor-pointer"
                  required
                >
                  <option value="jsonata">JSONata</option>
                  <option value="jq">JQ</option>
                  <option value="javascript">JavaScript</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700 ml-1">
                Apply To <span className="text-pink-500">*</span>
              </label>
              <select
                value={applyTo}
                onChange={(e) => setApplyTo(e.target.value as Transformation['apply_to'])}
                className="w-full px-4 py-2.5 bg-white/50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all cursor-pointer"
                required
              >
                <option value="request">Request</option>
                <option value="response">Response</option>
                <option value="both">Both</option>
              </select>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-700 ml-1">
                Script <span className="text-pink-500">*</span>
              </label>
              <textarea
                value={script}
                onChange={(e) => setScript(e.target.value)}
                placeholder={language === 'jsonata' ? '$' : language === 'jq' ? '.' : 'return data;'}
                rows={8}
                className="w-full px-4 py-3 bg-slate-900 text-slate-100 border-2 border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50 transition-all font-mono text-sm placeholder:text-slate-600"
                required
              />
              <p className="text-xs text-slate-500 ml-1">
                {language === 'jsonata' && 'JSONata expression (e.g., $ to return all, $.field to extract field)'}
                {language === 'jq' && 'JQ expression (e.g., . to return all, .field to extract field)'}
                {language === 'javascript' && 'JavaScript function that receives data and returns transformed result'}
              </p>
            </div>

            {transform && (
              <div className="pt-6 border-t border-slate-200/50 space-y-4">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="w-4 h-4 text-violet-600" />
                  <h4 className="font-bold text-slate-900">Test Transformation</h4>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ml-1">
                      Test Input (JSON)
                    </label>
                    <textarea
                      value={testInput}
                      onChange={(e) => setTestInput(e.target.value)}
                      rows={6}
                      className="w-full px-4 py-3 bg-white/50 border-2 border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all font-mono text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase tracking-wider ml-1">
                      Output
                    </label>
                    <textarea
                      value={testOutput || ''}
                      readOnly
                      rows={6}
                      className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl font-mono text-sm text-slate-600"
                    />
                  </div>
                </div>
                <ModernButton
                  type="button"
                  size="sm"
                  variant="secondary"
                  onClick={handleTest}
                  isLoading={testing}
                  leftIcon={<Send className="w-4 h-4" />}
                >
                  Run Test
                </ModernButton>
              </div>
            )}

            <div className="flex items-center gap-3 p-3 bg-violet-50/60 rounded-xl border border-violet-200/80 hover:bg-violet-50/80 transition-colors">
              <input
                type="checkbox"
                id="enabled"
                checked={enabled}
                onChange={(e) => setEnabled(e.target.checked)}
                className="w-4 h-4 rounded text-violet-600 focus:ring-violet-500"
              />
              <label htmlFor="enabled" className="text-sm font-medium text-slate-700 cursor-pointer">
                Enable this transformation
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
              {transform ? 'Update Transformation' : 'Save Transformation'}
            </ModernButton>
          </div>
        </GlassCard>
      </motion.div>
    </div>
  )
}
