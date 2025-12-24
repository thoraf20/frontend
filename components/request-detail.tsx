'use client'

import { useState, useEffect } from 'react'
import { useToast } from '@/components/ui/toast'
import {
  type RequestDetail,
  replayRequest,
  getReplays,
  getForwardAttempts,
  type Replay,
  type ForwardAttempt,
  type CreateReplayRequest
} from '@/lib/api'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Copy,
  Terminal,
  History,
  X,
  ChevronRight,
  CheckCircle2,
  XCircle,
  Clock,
  Globe,
  Save,
  Activity,
  Zap,
  Download,
  Code,
  Send
} from 'lucide-react'
import { GlassCard } from '@/components/ui/glass-card'
import { ModernButton } from '@/components/ui/modern-button'

interface RequestDetailViewProps {
  request: RequestDetail
  onClose: () => void
  onCompare?: (request: RequestDetail) => void
}

type Tab = 'headers' | 'query' | 'body' | 'raw'

export default function RequestDetailView({
  request,
  onClose,
  onCompare,
}: RequestDetailViewProps) {
  const [activeTab, setActiveTab] = useState<Tab>('headers')
  const toast = useToast()

  function formatJSON(obj: any): string {
    try {
      return JSON.stringify(obj, null, 2)
    } catch {
      return String(obj)
    }
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text)
    toast.success('Copied to clipboard!')
  }

  function generateCurl(): string {
    const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'
    const url = `${apiBase}/e/${request.endpoint_id}${request.path || ''}`
    let curl = `curl -X ${request.method} "${url}"`

    Object.entries(request.headers).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        value.forEach((v) => {
          curl += ` \\\n  -H "${key}: ${v}"`
        })
      } else {
        curl += ` \\\n  -H "${key}: ${value}"`
      }
    })

    if (request.body) {
      curl += ` \\\n  -d '${request.body.replace(/'/g, "'\\''")}'`
    }

    return curl
  }

  const [showReplayDialog, setShowReplayDialog] = useState(false)
  const [replayLoading, setReplayLoading] = useState(false)
  const [replayTargetURL, setReplayTargetURL] = useState('')
  const [replayMethod, setReplayMethod] = useState(request.method)
  const [replayHeaders, setReplayHeaders] = useState(JSON.stringify(request.headers, null, 2))
  const [replayBody, setReplayBody] = useState(request.body || '')
  const [replayStatus, setReplayStatus] = useState<string | null>(null)
  const [replays, setReplays] = useState<Replay[]>([])
  const [loadingReplays, setLoadingReplays] = useState(false)
  const [showReplayHistory, setShowReplayHistory] = useState(false)
  const [selectedReplay, setSelectedReplay] = useState<Replay | null>(null)
  const [forwardAttempts, setForwardAttempts] = useState<ForwardAttempt[]>([])
  const [loadingForwardAttempts, setLoadingForwardAttempts] = useState(false)
  const [showForwardHistory, setShowForwardHistory] = useState(false)

  useEffect(() => {
    if (showReplayHistory) {
      loadReplays()
    }
  }, [showReplayHistory, request.id])

  useEffect(() => {
    if (showForwardHistory) {
      loadForwardAttempts()
    }
  }, [showForwardHistory, request.id])

  // Handle Escape key to close replay dialog
  useEffect(() => {
    if (!showReplayDialog) return
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setShowReplayDialog(false)
      }
    }
    document.addEventListener('keydown', handleEscape)
    // Prevent body scroll when modal is open
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = 'unset'
    }
  }, [showReplayDialog])

  async function loadReplays() {
    setLoadingReplays(true)
    try {
      const data = await getReplays(request.id)
      setReplays(data)
    } catch (error) {
      toast.error('Failed to load replays')
    } finally {
      setLoadingReplays(false)
    }
  }

  async function handleReplay() {
    if (!replayTargetURL.trim()) {
      toast.error('Please enter a target URL')
      return
    }

    let parsedHeaders: Record<string, any> | undefined
    if (replayHeaders.trim()) {
      try {
        parsedHeaders = JSON.parse(replayHeaders)
      } catch (error) {
        toast.error('Invalid JSON in headers field')
        return
      }
    }

    setReplayLoading(true)
    setReplayStatus(null)

    try {
      const replayReq: CreateReplayRequest = {
        target_url: replayTargetURL.trim(),
        method: replayMethod !== request.method ? replayMethod : undefined,
        headers: parsedHeaders,
        body: replayBody !== request.body ? replayBody : undefined,
      }

      const result = await replayRequest(request.id, replayReq)
      setReplayStatus(`Replay initiated! Status: ${result.status}`)

      if (showReplayHistory) {
        setTimeout(() => loadReplays(), 1000)
      }

      setTimeout(() => {
        setReplayTargetURL('')
        setReplayMethod(request.method)
        setReplayHeaders(JSON.stringify(request.headers, null, 2))
        setReplayBody(request.body || '')
        setReplayStatus(null)
      }, 3000)
    } catch (error: any) {
      setReplayStatus(`Error: ${error.message}`)
    } finally {
      setReplayLoading(false)
    }
  }

  async function loadForwardAttempts() {
    setLoadingForwardAttempts(true)
    try {
      const data = await getForwardAttempts(request.id)
      setForwardAttempts(data)
    } catch (error) {
      toast.error('Failed to load forward attempts')
    } finally {
      setLoadingForwardAttempts(false)
    }
  }

  async function handleRetry(replay: Replay) {
    setReplayTargetURL(replay.target_url)
    setReplayMethod(replay.method)
    setReplayHeaders(JSON.stringify(replay.headers, null, 2))
    setReplayBody(replay.body || '')
    setShowReplayDialog(true)
    setShowReplayHistory(false)
  }

  return (
    <div className="h-full flex flex-col bg-white">
      <div className="p-4 border-b border-slate-200/50 flex items-center justify-between bg-slate-50/50 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-violet-100 rounded-lg">
            <Activity className="w-5 h-5 text-violet-600" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">Request Investigation</h2>
            <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest tabular-nums">ID: {request.id.slice(0, 8)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ModernButton
            size="sm"
            variant="glass"
            onClick={() => setShowReplayDialog(true)}
            leftIcon={<Zap className="w-4 h-4" />}
          >
            Replay
          </ModernButton>
          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {showReplayDialog && (
          <div className="fixed inset-0 flex items-center justify-center z-[100] p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowReplayDialog(false)}
              className="absolute inset-0 bg-slate-900/50 backdrop-blur-md"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-xl z-[101]"
            >
              <GlassCard className="p-0 overflow-hidden shadow-2xl border-2 border-slate-200/60 rounded-3xl">
                <div className="p-6 border-b border-slate-200/50 flex items-center justify-between bg-white/50">
                  <div className="flex items-center gap-2">
                    <div className="h-8 w-8 bg-violet-100 rounded-lg flex items-center justify-center text-violet-600">
                      <Zap className="w-5 h-5" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-900">Replay Request</h3>
                  </div>
                  <button
                    onClick={() => setShowReplayDialog(false)}
                    className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-500"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="p-6 space-y-6 bg-white/30 backdrop-blur-md max-h-[70vh] overflow-y-auto">
                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700 ml-1">Target URL</label>
                    <input
                      type="url"
                      value={replayTargetURL}
                      onChange={(e) => setReplayTargetURL(e.target.value)}
                      placeholder="https://debug-target.com/webhook"
                      className="w-full px-4 py-2.5 bg-white/50 border-2 border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all font-mono text-sm"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700 ml-1">Method</label>
                    <select
                      value={replayMethod}
                      onChange={(e) => setReplayMethod(e.target.value)}
                      className="w-full px-4 py-2.5 bg-white/50 border-2 border-slate-200/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all cursor-pointer"
                    >
                      <option value="GET">GET</option>
                      <option value="POST">POST</option>
                      <option value="PUT">PUT</option>
                      <option value="PATCH">PATCH</option>
                      <option value="DELETE">DELETE</option>
                    </select>
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700 ml-1">Override Headers</label>
                    <textarea
                      value={replayHeaders}
                      onChange={(e) => setReplayHeaders(e.target.value)}
                      rows={4}
                      className="w-full px-4 py-3 bg-slate-900 text-slate-100 border-2 border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50 transition-all font-mono text-xs"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-sm font-semibold text-slate-700 ml-1">Override Body</label>
                    <textarea
                      value={replayBody}
                      onChange={(e) => setReplayBody(e.target.value)}
                      rows={6}
                      className="w-full px-4 py-3 bg-slate-900 text-slate-100 border-2 border-slate-700/80 rounded-xl focus:outline-none focus:ring-2 focus:ring-violet-500/50 focus:border-violet-500/50 transition-all font-mono text-xs"
                    />
                  </div>

                  {replayStatus && (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className={`p-4 rounded-xl text-xs font-bold ring-1 ${replayStatus.includes('Error')
                        ? 'bg-rose-50 text-rose-700 ring-rose-200'
                        : 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                        }`}
                    >
                      {replayStatus}
                    </motion.div>
                  )}
                </div>

                <div className="p-6 border-t border-slate-200/50 bg-slate-50/50 flex gap-3">
                  <ModernButton
                    variant="secondary"
                    className="flex-1"
                    onClick={() => setShowReplayDialog(false)}
                  >
                    Cancel
                  </ModernButton>
                  <ModernButton
                    className="flex-1"
                    onClick={handleReplay}
                    isLoading={replayLoading}
                    disabled={!replayTargetURL.trim()}
                    leftIcon={<Send className="w-4 h-4" />}
                  >
                    Send Replay
                  </ModernButton>
                </div>
              </GlassCard>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="flex items-center px-4 bg-slate-50 border-b border-slate-200 overflow-x-auto no-scrollbar">
        {(['headers', 'query', 'body', 'raw'] as Tab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => {
              setActiveTab(tab)
              setShowForwardHistory(false)
              setShowReplayHistory(false)
            }}
            className={`px-4 py-3 text-xs font-black uppercase tracking-widest transition-all relative ${activeTab === tab && !showForwardHistory && !showReplayHistory
              ? 'text-violet-600'
              : 'text-slate-400 hover:text-slate-600'
              }`}
          >
            {tab}
            {activeTab === tab && !showForwardHistory && !showReplayHistory && (
              <motion.div layoutId="tab-underline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-violet-600" />
            )}
          </button>
        ))}

        <div className="h-4 w-px bg-slate-200 mx-2" />

        <button
          onClick={() => {
            setShowForwardHistory(!showForwardHistory)
            setShowReplayHistory(false)
          }}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-black uppercase tracking-widest transition-all relative ${showForwardHistory ? 'text-blue-600' : 'text-slate-400 hover:text-slate-600'
            }`}
        >
          <Globe className="w-3.5 h-3.5" />
          Forward <span className="tabular-nums opacity-50">({forwardAttempts?.length || 0})</span>
          {showForwardHistory && (
            <motion.div layoutId="tab-underline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600" />
          )}
        </button>

        <button
          onClick={() => {
            setShowReplayHistory(!showReplayHistory)
            setShowForwardHistory(false)
          }}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-black uppercase tracking-widest transition-all relative ${showReplayHistory ? 'text-emerald-600' : 'text-slate-400 hover:text-slate-600'
            }`}
        >
          <History className="w-3.5 h-3.5" />
          Replays <span className="tabular-nums opacity-50">({replays?.length || 0})</span>
          {showReplayHistory && (
            <motion.div layoutId="tab-underline" className="absolute bottom-0 left-0 right-0 h-0.5 bg-emerald-600" />
          )}
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6 scrollbar-hide">
        {showForwardHistory ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Globe className="w-4 h-4 text-blue-500" />
                AUTOMATIC FORWARDING HISTORY
              </h3>
              <ModernButton variant="ghost" size="sm" onClick={() => setShowForwardHistory(false)}>
                <X className="w-4 h-4" />
              </ModernButton>
            </div>
            {loadingForwardAttempts ? (
              <div className="py-12 text-center text-slate-400 font-medium">Loading history...</div>
            ) : forwardAttempts?.length === 0 ? (
              <div className="py-12 text-center border-2 border-dashed border-slate-100 rounded-2xl text-slate-400">
                No automatic forwards recorded.
              </div>
            ) : (
              <div className="space-y-3">
                {forwardAttempts?.map((attempt) => (
                  <div key={attempt.id} className="p-4 bg-slate-50 rounded-2xl border border-slate-100 group transition-all hover:bg-white hover:shadow-lg hover:shadow-slate-100">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${attempt.status === 'success' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                          }`}>
                          {attempt.status}
                        </span>
                        {attempt.response_status && (
                          <span className="px-1.5 py-0.5 bg-slate-900 text-white text-[10px] font-black rounded">
                            {attempt.response_status}
                          </span>
                        )}
                        <span className="text-[10px] font-bold text-slate-400">Attempt #{attempt.attempt_number}</span>
                      </div>
                      <span className="text-[10px] font-bold text-slate-400">{new Date(attempt.attempted_at).toLocaleString()}</span>
                    </div>
                    {attempt.duration_ms && (
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 mb-2">
                        <Clock className="w-3 h-3" />
                        {attempt.duration_ms}ms execution time
                      </div>
                    )}
                    {attempt.error_message && (
                      <div className="p-3 bg-rose-50 rounded-lg text-xs font-bold text-rose-600 mb-2 border border-rose-100">
                        {attempt.error_message}
                      </div>
                    )}
                    <details className="mt-3">
                      <summary className="text-[10px] font-black uppercase text-slate-400 cursor-pointer hover:text-slate-600 transition-colors list-none flex items-center gap-1.5">
                        <ChevronRight className="w-3 h-3" /> Payload Details
                      </summary>
                      <div className="mt-3 space-y-3">
                        {attempt.response_headers && (
                          <div className="space-y-1">
                            <p className="text-[10px] font-bold text-slate-500">RES HEADERS</p>
                            <pre className="p-3 bg-slate-900 text-slate-300 rounded-xl text-[10px] font-mono overflow-auto max-h-40">{formatJSON(attempt.response_headers)}</pre>
                          </div>
                        )}
                        {attempt.response_body && (
                          <div className="space-y-1">
                            <p className="text-[10px] font-bold text-slate-500">RES BODY</p>
                            <pre className="p-3 bg-slate-900 text-slate-300 rounded-xl text-[10px] font-mono overflow-auto max-h-40">{attempt.response_body}</pre>
                          </div>
                        )}
                      </div>
                    </details>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : showReplayHistory ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <History className="w-4 h-4 text-emerald-500" />
                MANUAL REPLAY LOGS
              </h3>
              <ModernButton variant="ghost" size="sm" onClick={() => setShowReplayHistory(false)}>
                <X className="w-4 h-4" />
              </ModernButton>
            </div>
            {loadingReplays ? (
              <div className="py-12 text-center text-slate-400 font-medium">Loading history...</div>
            ) : replays?.length === 0 ? (
              <div className="py-12 text-center border-2 border-dashed border-slate-100 rounded-2xl text-slate-400">
                No replays sent yet.
              </div>
            ) : (
              <div className="space-y-3">
                {replays?.map((replay) => (
                  <div
                    key={replay.id}
                    className="p-4 bg-slate-50 rounded-2xl border border-slate-100 transition-all hover:bg-white hover:shadow-lg hover:shadow-slate-100 cursor-pointer"
                    onClick={() => setSelectedReplay(selectedReplay?.id === replay.id ? null : replay)}
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${replay.status === 'success' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                          }`}>
                          {replay.status}
                        </span>
                        <span className="px-1.5 py-0.5 bg-blue-100 text-blue-700 text-[10px] font-black rounded uppercase">
                          {replay.method}
                        </span>
                        {replay.response_status && (
                          <span className="px-1.5 py-0.5 bg-slate-900 text-white text-[10px] font-black rounded">
                            {replay.response_status}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-3">
                        <ModernButton
                          size="sm"
                          variant="glass"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleRetry(replay)
                          }}
                          className="h-7 text-[10px]"
                        >
                          Retry
                        </ModernButton>
                        <span className="text-[10px] font-bold text-slate-400">{new Date(replay.created_at).toLocaleTimeString()}</span>
                      </div>
                    </div>
                    <p className="font-mono text-[11px] text-slate-600 truncate bg-white/50 p-2 rounded-lg border border-slate-100 mb-3">{replay.target_url}</p>
                    {selectedReplay?.id === replay.id && (
                      <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} className="space-y-4 pt-3 border-t border-slate-100">
                        <div>
                          <p className="text-[10px] font-bold text-slate-500 mb-1">REQ HEADERS</p>
                          <pre className="p-3 bg-slate-900 text-slate-300 rounded-xl text-[10px] font-mono overflow-auto max-h-40">{formatJSON(replay.headers)}</pre>
                        </div>
                        {replay.body && (
                          <div>
                            <p className="text-[10px] font-bold text-slate-500 mb-1">REQ BODY</p>
                            <pre className="p-3 bg-slate-900 text-slate-300 rounded-xl text-[10px] font-mono overflow-auto max-h-40">{replay.body}</pre>
                          </div>
                        )}
                        {replay.response_headers && (
                          <div>
                            <p className="text-[10px] font-bold text-slate-500 mb-1">RES HEADERS</p>
                            <pre className="p-3 bg-slate-900 text-emerald-400 rounded-xl text-[10px] font-mono overflow-auto max-h-40">{formatJSON(replay.response_headers)}</pre>
                          </div>
                        )}
                        {replay.response_body && (
                          <div>
                            <p className="text-[10px] font-bold text-slate-500 mb-1">RES BODY</p>
                            <pre className="p-3 bg-slate-900 text-emerald-400 rounded-xl text-[10px] font-mono overflow-auto max-h-40">{replay.response_body}</pre>
                          </div>
                        )}
                      </motion.div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-1.5 bg-slate-100 rounded-lg">
                  <Code className="w-4 h-4 text-slate-600" />
                </div>
                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">{activeTab} INSPECTOR</h3>
              </div>
              <div className="flex items-center gap-2">
                {activeTab === 'raw' && (
                  <div className="relative group">
                    <ModernButton size="sm" variant="glass" leftIcon={<Download className="w-3.5 h-3.5" />}>Export</ModernButton>
                    <div className="absolute top-full right-0 mt-2 w-40 bg-white border border-slate-200 rounded-xl shadow-2xl opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all z-20 overflow-hidden">
                      <button onClick={() => copyToClipboard(generateCurl())} className="w-full text-left px-4 py-2.5 text-[10px] font-bold text-slate-700 hover:bg-violet-50 transition-colors border-b border-slate-50">CURL COMMAND</button>
                      <button onClick={() => window.open(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/api/v1/requests/${request.id}/export?format=json`, '_blank')} className="w-full text-left px-4 py-2.5 text-[10px] font-bold text-slate-700 hover:bg-violet-50 transition-colors border-b border-slate-50">JSON FILE</button>
                      <button onClick={() => window.open(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/api/v1/requests/${request.id}/export?format=har`, '_blank')} className="w-full text-left px-4 py-2.5 text-[10px] font-bold text-slate-700 hover:bg-violet-50 transition-colors">HAR ARCHIVE</button>
                    </div>
                  </div>
                )}
                <ModernButton
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    const content = activeTab === 'headers' ? formatJSON(request.headers) :
                      activeTab === 'query' ? formatJSON(request.query_params) :
                        activeTab === 'body' ? (request.body || '') : generateCurl()
                    copyToClipboard(content)
                  }}
                  leftIcon={<Copy className="w-3.5 h-3.5" />}
                >
                  Copy
                </ModernButton>
              </div>
            </div>

            <motion.div
              key={activeTab}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              className="relative"
            >
              {activeTab === 'raw' ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Method</p>
                      <p className="text-xl font-black text-slate-900">{request.method}</p>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold text-slate-400 uppercase">Path</p>
                      <p className="text-sm font-mono font-bold text-slate-700 truncate">{request.path || '/'}</p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-2">
                      <Terminal className="w-3 h-3" /> CURL Command
                    </p>
                    <pre className="p-4 bg-slate-900 text-emerald-400 rounded-2xl text-[11px] font-mono overflow-auto leading-relaxed border border-slate-800 shadow-inner">
                      {generateCurl()}
                    </pre>
                  </div>
                </div>
              ) : (
                <pre className="p-5 bg-slate-900 text-slate-300 rounded-3xl text-[11px] font-mono overflow-auto max-h-[500px] leading-relaxed border border-slate-800 shadow-inner no-scrollbar">
                  {activeTab === 'headers' ? formatJSON(request.headers) :
                    activeTab === 'query' ? formatJSON(request.query_params) :
                      request.body ? (request.content_type?.includes('json') ? formatJSON(JSON.parse(request.body)) : request.body) : '(empty body)'}
                </pre>
              )}
            </motion.div>
          </div>
        )}
      </div>
    </div>
  )
}
