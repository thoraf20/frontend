'use client'

import { useState, useEffect, useMemo, useCallback, lazy, Suspense } from 'react'
import { useParams } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import {
  getEndpointBySlug,
  getRequests,
  getRequestDetail,
  getEndpointURL,
  type Endpoint,
  type Request,
  type RequestDetail,
} from '@/lib/api'
import RequestList from '@/components/request-list'
import RequestDetailView from '@/components/request-detail'
import { GlassCard } from '@/components/ui/glass-card'
import { ModernButton } from '@/components/ui/modern-button'
import { useToast } from '@/components/ui/toast'
import { cn } from '@/lib/utils'
import {
  ArrowLeft,
  Copy,
  Settings,
  Activity,
  Send,
  FileJson,
  Clock,
  ShieldCheck,
  Check,
  RefreshCw,
  BarChart3,
  Database,
  Share2,
  Code2,
  Settings2
} from 'lucide-react'

// Lazy load heavy components
const RequestComparison = lazy(() => import('@/components/request-comparison'))
const ForwardingRules = lazy(() => import('@/components/forwarding-rules'))
const Transformations = lazy(() => import('@/components/transformations'))
const Analytics = lazy(() => import('@/components/analytics'))
const EndpointSettings = lazy(() => import('@/components/endpoint-settings'))
const RetentionPolicy = lazy(() => import('@/components/retention-policy'))
const RequestTemplates = lazy(() => import('@/components/request-templates'))
const DeliveryStats = lazy(() => import('@/components/delivery-stats'))

type Tab = 'requests' | 'analytics' | 'delivery' | 'templates' | 'retention' | 'settings'

export default function EndpointPage() {
  const params = useParams()
  const slug = params.slug as string

  const [endpoint, setEndpoint] = useState<Endpoint | null>(null)
  const [requests, setRequests] = useState<Request[]>([])
  const [selectedRequest, setSelectedRequest] = useState<RequestDetail | null>(null)
  const [compareRequest, setCompareRequest] = useState<RequestDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [activeTab, setActiveTab] = useState<Tab>('requests')
  const [copied, setCopied] = useState(false)

  const toast = useToast()

  const endpointURL = useMemo(() => slug ? getEndpointURL(slug) : '', [slug])

  const loadEndpoint = useCallback(async () => {
    if (!slug) return
    try {
      const data = await getEndpointBySlug(slug)
      setEndpoint(data)
    } catch (error) {
      console.error('Failed to load endpoint:', error)
    }
  }, [slug])

  const loadRequests = useCallback(async () => {
    if (!slug) return
    try {
      setLoading(true)
      const data = await getRequests(slug)
      setRequests(data.requests)
      setTotal(data.total)
    } catch (error) {
      console.error('Failed to load requests:', error)
    } finally {
      setLoading(false)
    }
  }, [slug])

  const handleRequestClick = useCallback(async (request: Request) => {
    try {
      const detail = await getRequestDetail(request.id)
      setSelectedRequest(detail)
    } catch (error) {
      console.error('Failed to load request detail:', error)
    }
  }, [])

  const handleCopyURL = useCallback(() => {
    navigator.clipboard.writeText(endpointURL)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    toast.success('URL copied to clipboard!')
  }, [endpointURL, toast])

  useEffect(() => {
    if (slug) {
      loadEndpoint()
      loadRequests()
    }
  }, [slug, loadEndpoint, loadRequests])

  if (!endpoint) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50/50">
        <div className="flex flex-col items-center">
          <motion.div
            animate={{ scale: [1, 1.1, 1], opacity: [0.5, 1, 0.5] }}
            transition={{ repeat: Infinity, duration: 2 }}
            className="h-16 w-16 bg-violet-600/10 rounded-2xl mb-4 border border-violet-600/20"
          />
          <div className="h-4 w-32 bg-slate-200 rounded animate-pulse"></div>
        </div>
      </div>
    )
  }

  const tabs: { id: Tab; label: string; icon: any }[] = [
    { id: 'requests', label: 'Inspector', icon: Activity },
    { id: 'analytics', label: 'Diagnostics', icon: BarChart3 },
    { id: 'delivery', label: 'Outbound', icon: Share2 },
    { id: 'templates', label: 'Templates', icon: FileJson },
    { id: 'retention', label: 'Lifecycle', icon: Clock },
    { id: 'settings', label: 'Configuration', icon: Settings2 },
  ]

  return (
    <div className="min-h-screen bg-slate-50/30 pb-20">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-white/80 backdrop-blur-xl border-b border-slate-200/80 shadow-sm">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="py-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-5">
              <a href="/" className="p-2.5 bg-white border border-slate-200 hover:border-violet-300 rounded-xl transition-all shadow-sm text-slate-500 hover:text-violet-600">
                <ArrowLeft className="w-5 h-5" />
              </a>
              <div>
                <h1 className="text-2xl font-black text-slate-900 flex items-center gap-3 tracking-tight">
                  {endpoint.name || 'Untitled Endpoint'}
                  <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-600 text-[10px] font-black uppercase tracking-widest border border-emerald-100 flex items-center gap-1">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Operational
                  </span>
                </h1>
                <div className="flex items-center gap-2 text-xs text-slate-400 font-bold uppercase tracking-widest mt-1">
                  {endpoint.slug}
                </div>
              </div>
            </div>

            <div className="flex items-center bg-slate-50/80 border border-slate-200/80 rounded-2xl p-1.5 group hover:border-violet-300 hover:bg-white/80 transition-all duration-200 max-w-xl w-full">
              <div className="flex-1 px-4 py-1.5 font-mono text-[11px] font-bold text-slate-500 truncate min-w-0">
                {endpointURL}
              </div>
              <ModernButton
                size="sm"
                variant="secondary"
                onClick={handleCopyURL}
                className="h-9 px-4 shrink-0 rounded-xl bg-white shadow-sm border border-slate-200"
                leftIcon={copied ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
              >
                {copied ? 'Copied' : 'Copy Endpoint'}
              </ModernButton>
            </div>
          </div>

          {/* Navigation Bar */}
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar -mb-px">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "relative px-6 py-4 text-[11px] font-black uppercase tracking-[0.15em] transition-all whitespace-nowrap flex items-center gap-2.5",
                  activeTab === tab.id
                    ? "text-violet-600"
                    : "text-slate-400 hover:text-slate-600"
                )}
              >
                <tab.icon className={cn("w-4 h-4", activeTab === tab.id ? "text-violet-600" : "text-slate-300")} />
                {tab.label}
                {activeTab === tab.id && (
                  <motion.div
                    layoutId="activeTabUnderline"
                    className="absolute bottom-0 left-0 right-0 h-0.5 bg-violet-600 shadow-[0_-4px_10px_rgba(139,92,246,0.3)]"
                  />
                )}
              </button>
            ))}
          </div>
        </div>
      </div>

      <main className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <AnimatePresence mode="wait">
          {activeTab === 'requests' && (
            <motion.div
              key="requests"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              transition={{ duration: 0.3, ease: 'circOut' }}
            >
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
                <Suspense fallback={<div className="h-64 rounded-3xl bg-slate-100 animate-pulse" />}>
                  <GlassCard className="p-0 flex flex-col overflow-hidden border border-slate-200/60 shadow-xl shadow-slate-200/50 hover:shadow-2xl transition-shadow duration-300">
                    <ForwardingRules slug={slug} />
                  </GlassCard>
                </Suspense>
                <Suspense fallback={<div className="h-64 rounded-3xl bg-slate-100 animate-pulse" />}>
                  <GlassCard className="p-0 flex flex-col overflow-hidden border border-slate-200/60 shadow-xl shadow-slate-200/50 hover:shadow-2xl transition-shadow duration-300">
                    <Transformations slug={slug} />
                  </GlassCard>
                </Suspense>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-[75vh] min-h-[600px]">
                <GlassCard className="flex flex-col p-0 border border-slate-200/60 shadow-2xl shadow-slate-200/40 hover:shadow-3xl transition-shadow duration-300">
                  <div className="p-5 border-b border-slate-200/80 flex items-center justify-between bg-white/50 backdrop-blur-sm">
                    <div className="flex items-center gap-3">
                      <div className="p-2 bg-violet-600 text-white rounded-xl shadow-lg shadow-violet-200">
                        <Activity className="w-4 h-4" />
                      </div>
                      <div>
                        <h3 className="font-black text-slate-900 text-sm flex items-center gap-2">
                          Live Ingestion
                          <span className="bg-slate-900 text-white px-2 py-0.5 rounded-md text-[9px] font-black uppercase tracking-wider">
                            {total} TOTAL
                          </span>
                        </h3>
                      </div>
                    </div>
                    <ModernButton variant="glass" size="sm" onClick={loadRequests} isLoading={loading}>
                      <RefreshCw className="w-4 h-4" />
                    </ModernButton>
                  </div>
                  <div className="flex-1 overflow-hidden">
                    <RequestList
                      requests={requests}
                      loading={loading}
                      onRequestClick={handleRequestClick}
                      onRefresh={loadRequests}
                      slug={slug}
                      selectedId={selectedRequest?.id}
                    />
                  </div>
                </GlassCard>

                <GlassCard className="flex flex-col p-0 overflow-hidden relative border border-slate-200/60 shadow-2xl shadow-slate-200/40 hover:shadow-3xl transition-shadow duration-300">
                  <AnimatePresence mode="wait">
                    {selectedRequest ? (
                      <motion.div
                        key={selectedRequest.id}
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: -20 }}
                        className="h-full"
                      >
                        <RequestDetailView
                          request={selectedRequest}
                          onClose={() => {
                            setSelectedRequest(null)
                            setCompareRequest(null)
                          }}
                          onCompare={(req) => {
                            setCompareRequest(req)
                            setSelectedRequest(null)
                          }}
                        />
                      </motion.div>
                    ) : (
                      <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-8 text-center">
                        <div className="w-20 h-20 bg-slate-50 rounded-3xl flex items-center justify-center mb-6 border border-slate-100 shadow-inner">
                          <Activity className="w-10 h-10 opacity-10" />
                        </div>
                        <h4 className="text-slate-900 font-black uppercase text-xs tracking-widest mb-1">Investigation Required</h4>
                        <p className="text-xs text-slate-400 font-medium">Select an entry from the list to begin payload introspection.</p>
                      </div>
                    )}
                  </AnimatePresence>
                </GlassCard>
              </div>
            </motion.div>
          )}

          {activeTab !== 'requests' && (
            <motion.div
              key={activeTab}
              initial={{ opacity: 0, scale: 0.99, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.99, y: -10 }}
              transition={{ duration: 0.3, ease: 'circOut' }}
            >
              <Suspense fallback={<div className="h-[60vh] rounded-3xl bg-slate-100 animate-pulse" />}>
                <GlassCard className="p-0 overflow-hidden border border-slate-200/60 shadow-2xl shadow-slate-200/30 hover:shadow-3xl transition-shadow duration-300">
                  {activeTab === 'analytics' && <Analytics slug={slug} />}
                  {activeTab === 'delivery' && <DeliveryStats slug={slug} />}
                  {activeTab === 'templates' && <RequestTemplates slug={slug} />}
                  {activeTab === 'retention' && <RetentionPolicy slug={slug} />}
                  {activeTab === 'settings' && <EndpointSettings slug={slug} />}
                </GlassCard>
              </Suspense>
            </motion.div>
          )}
        </AnimatePresence>

        {compareRequest && selectedRequest && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4">
            <Suspense fallback={<div className="h-96 w-full max-w-4xl bg-white rounded-3xl animate-pulse" />}>
              <RequestComparison
                request1={compareRequest}
                request2={selectedRequest}
                onClose={() => {
                  setCompareRequest(null)
                }}
              />
            </Suspense>
          </div>
        )}
      </main>
    </div>
  )
}
