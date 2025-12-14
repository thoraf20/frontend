'use client'

import { useState, useEffect, useMemo, useCallback, lazy, Suspense } from 'react'
import { useParams } from 'next/navigation'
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
import Card from '@/components/ui/card'
import Button from '@/components/ui/button'
import Badge from '@/components/ui/badge'
import { useToast } from '@/components/ui/toast'

// Lazy load heavy components
const RequestComparison = lazy(() => import('@/components/request-comparison'))
const ForwardingRules = lazy(() => import('@/components/forwarding-rules'))
const Transformations = lazy(() => import('@/components/transformations'))
const Analytics = lazy(() => import('@/components/analytics'))
const EndpointSettings = lazy(() => import('@/components/endpoint-settings'))
const RetentionPolicy = lazy(() => import('@/components/retention-policy'))
const RequestTemplates = lazy(() => import('@/components/request-templates'))
const DeliveryStats = lazy(() => import('@/components/delivery-stats'))

export default function EndpointPage() {
  const params = useParams()
  const slug = params.slug as string

  const [endpoint, setEndpoint] = useState<Endpoint | null>(null)
  const [requests, setRequests] = useState<Request[]>([])
  const [selectedRequest, setSelectedRequest] = useState<RequestDetail | null>(
    null
  )
  const [compareRequest, setCompareRequest] = useState<RequestDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [total, setTotal] = useState(0)
  const [activeTab, setActiveTab] = useState<'requests' | 'analytics' | 'delivery' | 'settings' | 'templates' | 'retention'>('requests')
  const toast = useToast()

  // Memoize endpoint URL
  const endpointURL = useMemo(() => slug ? getEndpointURL(slug) : '', [slug])

  // Memoize load functions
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
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center">
        <div className="text-center animate-fade-in">
          <div className="relative">
            <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-200 border-t-blue-600 mx-auto"></div>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="h-8 w-8 bg-blue-600 rounded-full animate-pulse"></div>
            </div>
          </div>
          <p className="mt-6 text-gray-700 font-medium text-lg">Loading endpoint...</p>
          <p className="mt-2 text-gray-500 text-sm">Please wait while we fetch your data</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <div className="mb-6 animate-slide-up">
          <a
            href="/"
            className="inline-flex items-center text-blue-600 hover:text-blue-700 text-sm mb-4 transition-colors group"
          >
            <svg className="w-4 h-4 mr-1 transform group-hover:-translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to endpoints
          </a>
          <div className="flex items-center gap-3 mb-4">
            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900">
              {endpoint.name || endpoint.slug}
            </h1>
            <Badge variant="info" size="md">Active</Badge>
          </div>
          <Card variant="elevated" padding="md" className="mb-4">
            <label className="text-sm font-semibold text-gray-700 block mb-3 flex items-center gap-2">
              <svg className="w-4 h-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
              </svg>
              Webhook URL
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={endpointURL}
                readOnly
                className="flex-1 px-4 py-2.5 bg-gray-50 border-2 border-gray-200 rounded-lg font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
              <Button
                onClick={handleCopyURL}
                variant="primary"
                size="md"
                className="shrink-0"
              >
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                Copy
              </Button>
            </div>
          </Card>
        </div>

        <div className="mb-6">
          <div className="flex border-b-2 border-gray-200 overflow-x-auto scrollbar-hide">
            {(['requests', 'analytics', 'delivery', 'templates', 'retention', 'settings'] as const).map((tab) => {
              const icons: Record<typeof tab, string> = {
                requests: 'M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z',
                analytics: 'M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z',
                delivery: 'M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z',
                templates: 'M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z',
                retention: 'M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z',
                settings: 'M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z',
              }
              const labels: Record<typeof tab, string> = {
                requests: 'Requests',
                analytics: 'Analytics',
                delivery: 'Delivery',
                templates: 'Templates',
                retention: 'Retention',
                settings: 'Settings',
              }
              const isActive = activeTab === tab
              return (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-3 font-medium whitespace-nowrap flex items-center gap-2 transition-all duration-200 relative ${
                    isActive
                      ? 'text-blue-600'
                      : 'text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <svg className={`w-5 h-5 ${isActive ? 'text-blue-600' : 'text-gray-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={icons[tab]} />
                  </svg>
                  <span>{labels[tab]}</span>
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-blue-600 rounded-t-full"></span>
                  )}
                </button>
              )
            })}
          </div>
        </div>

        {activeTab === 'requests' && (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6 animate-fade-in">
              <Suspense fallback={<Card><div className="p-8 text-center">Loading...</div></Card>}>
                <Card variant="elevated">
                  <ForwardingRules slug={slug} />
                </Card>
              </Suspense>
              <Suspense fallback={<Card><div className="p-8 text-center">Loading...</div></Card>}>
                <Card variant="elevated">
                  <Transformations slug={slug} />
                </Card>
              </Suspense>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 animate-slide-up">
              <Card variant="elevated" padding="none">
                <div className="p-4 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
                  <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
                    <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    Requests
                    <Badge variant="info" size="sm">{total}</Badge>
                  </h2>
                </div>
                <RequestList
                  requests={requests}
                  loading={loading}
                  onRequestClick={handleRequestClick}
                  onRefresh={loadRequests}
                  slug={slug}
                />
              </Card>

              <Card variant="elevated" padding="none">
                {selectedRequest ? (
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
                ) : (
                  <div className="p-12 text-center text-gray-500">
                    <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                    <p className="text-gray-600 font-medium">Select a request to view details</p>
                    <p className="text-sm text-gray-400 mt-2">Click on any request from the list</p>
                  </div>
                )}
              </Card>
            </div>

            {compareRequest && (
              <Card variant="outlined" className="mt-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200 animate-scale-in">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-blue-800 flex items-center gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
                    </svg>
                    <strong>Compare mode:</strong> Select another request to compare
                  </p>
                  <Button
                    onClick={() => setCompareRequest(null)}
                    variant="ghost"
                    size="sm"
                  >
                    Cancel
                  </Button>
                </div>
              </Card>
            )}

            {compareRequest && selectedRequest && (
              <Suspense fallback={<Card><div className="p-8 text-center">Loading comparison...</div></Card>}>
                <RequestComparison
                  request1={compareRequest}
                  request2={selectedRequest}
                  onClose={() => {
                    setCompareRequest(null)
                    setSelectedRequest(null)
                  }}
                />
              </Suspense>
            )}
          </>
        )}

        {activeTab === 'analytics' && (
          <Suspense fallback={<Card><div className="p-8 text-center">Loading analytics...</div></Card>}>
            <Card variant="elevated" className="animate-fade-in">
              <Analytics slug={slug} />
            </Card>
          </Suspense>
        )}

        {activeTab === 'delivery' && (
          <Suspense fallback={<Card><div className="p-8 text-center">Loading delivery stats...</div></Card>}>
            <Card variant="elevated" className="animate-fade-in">
              <DeliveryStats slug={slug} />
            </Card>
          </Suspense>
        )}

        {activeTab === 'templates' && (
          <Suspense fallback={<Card><div className="p-8 text-center">Loading templates...</div></Card>}>
            <Card variant="elevated" className="animate-fade-in">
              <RequestTemplates slug={slug} />
            </Card>
          </Suspense>
        )}

        {activeTab === 'retention' && (
          <Suspense fallback={<Card><div className="p-8 text-center">Loading retention policy...</div></Card>}>
            <Card variant="elevated" className="animate-fade-in">
              <RetentionPolicy slug={slug} />
            </Card>
          </Suspense>
        )}

        {activeTab === 'settings' && (
          <Suspense fallback={<Card><div className="p-8 text-center">Loading settings...</div></Card>}>
            <Card variant="elevated" className="animate-fade-in">
              <EndpointSettings slug={slug} />
            </Card>
          </Suspense>
        )}
      </div>
    </div>
  )
}

