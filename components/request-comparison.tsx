'use client'

import { useState, useEffect } from 'react'
import { type RequestDetail } from '@/lib/api'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Columns, Rows, CheckCircle2, AlertCircle, ArrowRightLeft, FileCode, Layers } from 'lucide-react'
import { GlassCard } from '@/components/ui/glass-card'
import { ModernButton } from '@/components/ui/modern-button'

interface RequestComparisonProps {
  request1: RequestDetail
  request2: RequestDetail
  onClose: () => void
}

export default function RequestComparison({ request1, request2, onClose }: RequestComparisonProps) {
  const [activeTab, setActiveTab] = useState<'headers' | 'body' | 'query'>('headers')

  // Handle Escape key to close dialog
  useEffect(() => {
    function handleEscape(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose()
      }
    }
    document.addEventListener('keydown', handleEscape)
    // Prevent body scroll when modal is open
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', handleEscape)
      document.body.style.overflow = 'unset'
    }
  }, [onClose])

  function compareHeaders() {
    const headers1 = request1.headers || {}
    const headers2 = request2.headers || {}
    const allKeys = Array.from(new Set([...Object.keys(headers1), ...Object.keys(headers2)])).sort()

    return allKeys.map(key => {
      const val1 = headers1[key]
      const val2 = headers2[key]

      let status: 'same' | 'different' | 'only1' | 'only2' = 'same'
      if (val1 === undefined) status = 'only2'
      else if (val2 === undefined) status = 'only1'
      else if (JSON.stringify(val1) !== JSON.stringify(val2)) status = 'different'

      return { key, val1, val2, status }
    })
  }

  function compareQuery() {
    const query1 = request1.query_params || {}
    const query2 = request2.query_params || {}
    const allKeys = Array.from(new Set([...Object.keys(query1), ...Object.keys(query2)])).sort()

    return allKeys.map(key => {
      const val1 = query1[key]
      const val2 = query2[key]

      let status: 'same' | 'different' | 'only1' | 'only2' = 'same'
      if (val1 === undefined) status = 'only2'
      else if (val2 === undefined) status = 'only1'
      else if (JSON.stringify(val1) !== JSON.stringify(val2)) status = 'different'

      return { key, val1, val2, status }
    })
  }

  function compareBody() {
    const body1 = request1.body || ''
    const body2 = request2.body || ''
    if (body1 === body2) return { same: true, diff: null }

    const lines1 = body1.split('\n')
    const lines2 = body2.split('\n')
    const maxLines = Math.max(lines1.length, lines2.length)
    const diff = []

    for (let i = 0; i < maxLines; i++) {
      const l1 = lines1[i] ?? ''
      const l2 = lines2[i] ?? ''
      let status: 'same' | 'different' | 'only1' | 'only2' = 'same'
      if (l1 === l2) status = 'same'
      else if (lines1[i] === undefined) status = 'only2'
      else if (lines2[i] === undefined) status = 'only1'
      else status = 'different'
      diff.push({ l1, l2, status })
    }
    return { same: false, diff }
  }

  const headerDiffs = compareHeaders()
  const queryDiffs = compareQuery()
  const bodyComparison = compareBody()

  return (
    <div className="fixed inset-0 flex items-center justify-center z-[100] p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-slate-900/50 backdrop-blur-md"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-7xl h-[85vh] flex flex-col z-[101]"
      >
        <GlassCard className="p-0 overflow-hidden shadow-2xl border-2 border-slate-200/60 rounded-3xl flex flex-col h-full uppercase-none">
          {/* Header */}
          <div className="p-6 border-b border-slate-200/50 flex items-center justify-between bg-white/50">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 bg-violet-100 rounded-xl flex items-center justify-center text-violet-600">
                <ArrowRightLeft className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-xl font-black text-slate-900 leading-tight">Request Diff Engine</h3>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Comparing Payload Deltas</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="flex bg-slate-100 p-1 rounded-xl">
                {(['headers', 'query', 'body'] as const).map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-4 py-1.5 text-[10px] font-black uppercase tracking-wider rounded-lg transition-all ${activeTab === tab ? 'bg-white text-violet-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'
                      }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
              <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Subheader Information */}
          <div className="grid grid-cols-2 bg-slate-50/50 border-b border-slate-200/50">
            <div className="p-4 border-r border-slate-200/50 flex items-center gap-3">
              <span className="h-2 w-2 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]" />
              <div className="min-w-0">
                <p className="text-[8px] font-black text-blue-500 uppercase tracking-tighter">SOURCE - REQ 1</p>
                <p className="text-xs font-mono font-bold text-slate-700 truncate">{request1.id}</p>
              </div>
            </div>
            <div className="p-4 flex items-center gap-3">
              <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]" />
              <div className="min-w-0">
                <p className="text-[8px] font-black text-emerald-500 uppercase tracking-tighter">TARGET - REQ 2</p>
                <p className="text-xs font-mono font-bold text-slate-700 truncate">{request2.id}</p>
              </div>
            </div>
          </div>

          {/* Diff Viewer */}
          <div className="flex-1 overflow-y-auto p-6 bg-white/30 backdrop-blur-md">
            <AnimatePresence mode="wait">
              {activeTab === 'headers' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
                  {headerDiffs.map(diff => (
                    <div key={diff.key} className="grid grid-cols-2 gap-4 group">
                      {[1, 2].map(n => {
                        const val = n === 1 ? diff.val1 : diff.val2
                        const isDiff = diff.status === 'different' || (n === 1 && diff.status === 'only1') || (n === 2 && diff.status === 'only2')
                        return (
                          <div key={n} className={`p-3 rounded-xl border transition-all ${isDiff
                              ? 'bg-amber-50/50 border-amber-200 shadow-[inset_0_0_10px_rgba(245,158,11,0.05)]'
                              : 'bg-white/40 border-slate-100'
                            }`}>
                            <div className="flex flex-col gap-1">
                              <span className="text-[9px] font-black text-slate-400 uppercase mb-1">{diff.key}</span>
                              <pre className={`text-[11px] font-mono leading-relaxed truncate ${isDiff ? 'text-amber-700 font-bold' : 'text-slate-600'}`}>
                                {val === undefined ? <span className="text-[10px] italic opacity-40">(MISSING)</span> : JSON.stringify(val)}
                              </pre>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  ))}
                </motion.div>
              )}

              {activeTab === 'query' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-2">
                  {queryDiffs.length === 0 ? (
                    <div className="h-40 flex flex-col items-center justify-center text-slate-400 border-2 border-dashed border-slate-100 rounded-3xl">
                      <Layers className="w-8 h-8 opacity-20 mb-2" />
                      <p className="text-xs font-bold uppercase tracking-widest">No Query Parameters Detected</p>
                    </div>
                  ) : queryDiffs.map(diff => (
                    <div key={diff.key} className="grid grid-cols-2 gap-4">
                      {[1, 2].map(n => {
                        const val = n === 1 ? diff.val1 : diff.val2
                        const isDiff = diff.status === 'different' || (n === 1 && diff.status === 'only1') || (n === 2 && diff.status === 'only2')
                        return (
                          <div key={n} className={`p-3 rounded-xl border transition-all ${isDiff ? 'bg-amber-50/50 border-amber-200' : 'bg-white/40 border-slate-100'
                            }`}>
                            <span className="text-[9px] font-black text-slate-400 uppercase mb-1 block">{diff.key}</span>
                            <pre className={`text-[11px] font-mono truncate ${isDiff ? 'text-amber-700 font-bold' : 'text-slate-600'}`}>
                              {val === undefined ? <span className="opacity-40">(MISSING)</span> : JSON.stringify(val)}
                            </pre>
                          </div>
                        )
                      })}
                    </div>
                  ))}
                </motion.div>
              )}

              {activeTab === 'body' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full">
                  {bodyComparison.same ? (
                    <div className="h-40 flex flex-col items-center justify-center text-emerald-500 bg-emerald-50/30 border border-emerald-100 rounded-3xl">
                      <CheckCircle2 className="w-8 h-8 mb-2" />
                      <p className="text-xs font-black uppercase tracking-widest">Payloads are Identical</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-px bg-slate-200 rounded-2xl overflow-hidden border border-slate-200">
                      <div className="bg-slate-900 p-4 font-mono text-[10px] leading-relaxed overflow-x-auto h-[50vh] scrollbar-hide">
                        {bodyComparison.diff?.map((line, i) => (
                          <div key={i} className={`whitespace-pre px-2 ${line.status === 'different' || line.status === 'only1' ? 'bg-amber-500/20 text-white rounded-sm ring-1 ring-amber-500/30' : 'text-slate-500'}`}>
                            {line.l1 || ' '}
                          </div>
                        ))}
                      </div>
                      <div className="bg-slate-900 p-4 font-mono text-[10px] leading-relaxed overflow-x-auto h-[50vh] scrollbar-hide">
                        {bodyComparison.diff?.map((line, i) => (
                          <div key={i} className={`whitespace-pre px-2 ${line.status === 'different' || line.status === 'only2' ? 'bg-amber-500/20 text-white rounded-sm ring-1 ring-amber-500/30' : 'text-slate-500'}`}>
                            {line.l2 || ' '}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Footer Stats */}
          <div className="p-4 border-t border-slate-200/50 bg-slate-50/50 flex items-center justify-between">
            <div className="flex gap-6">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-amber-500" />
                <span className="text-[10px] font-black text-slate-500 uppercase">Divergent Fields</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-slate-200" />
                <span className="text-[10px] font-black text-slate-500 uppercase">Synchronized Data</span>
              </div>
            </div>

            <ModernButton size="sm" onClick={onClose}>Dismiss Comparison</ModernButton>
          </div>
        </GlassCard>
      </motion.div>
    </div>
  )
}
