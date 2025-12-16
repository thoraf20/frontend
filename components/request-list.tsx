'use client'

import { useEffect, useState, useMemo, useCallback, memo } from 'react'
import { type Request, getRequests } from '@/lib/api'
import Badge from '@/components/ui/badge'
import Button from '@/components/ui/button'
import { useToast } from './ui/toast'
interface RequestListProps {
  requests: Request[]
  loading: boolean
  onRequestClick: (request: Request) => void
  onRefresh: () => void
  slug: string
}

const RequestList = memo(function RequestList({
  requests: initialRequests,
  loading: initialLoading,
  onRequestClick,
  onRefresh,
  slug,
}: RequestListProps) {
  const [isLive, setIsLive] = useState(true)
  const [requests, setRequests] = useState(initialRequests)
  const [loading, setLoading] = useState(initialLoading)
  const [searchQuery, setSearchQuery] = useState('')
  const [methodFilter, setMethodFilter] = useState<string>('')
  const [dateFilter, setDateFilter] = useState<string>('all')
  const [showFilters, setShowFilters] = useState(false)

  const toast = useToast()

  useEffect(() => {
    setRequests(initialRequests)
    setLoading(initialLoading)
  }, [initialRequests, initialLoading])

  const applyFilters = useCallback(async () => {
    setLoading(true)
    try {
      let dateFrom = ''
      let dateTo = ''

      if (dateFilter === 'today') {
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        dateFrom = today.toISOString()
      } else if (dateFilter === 'week') {
        const weekAgo = new Date()
        weekAgo.setDate(weekAgo.getDate() - 7)
        dateFrom = weekAgo.toISOString()
      } else if (dateFilter === 'month') {
        const monthAgo = new Date()
        monthAgo.setMonth(monthAgo.getMonth() - 1)
        dateFrom = monthAgo.toISOString()
      }

      const data = await getRequests(
        slug,
        25,
        0,
        methodFilter || undefined,
        searchQuery || undefined,
        dateFrom || undefined,
        dateTo || undefined
      )
      setRequests(data.requests)
    } catch (error) {
      toast.error('Failed to filter requests')
    } finally {
      setLoading(false)
    }
  }, [slug, methodFilter, dateFilter, searchQuery])

  // Memoize filtered requests
  const filteredRequests = useMemo(() => {
    return requests || []
  }, [requests])

  useEffect(() => {
    if (searchQuery || methodFilter || dateFilter !== 'all') {
      applyFilters()
    } else {
      setRequests(initialRequests)
    }
  }, [searchQuery, methodFilter, dateFilter, applyFilters, initialRequests])

  useEffect(() => {
    if (!isLive) return

    const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'
    const eventSource = new EventSource(
      `${apiBase}/api/v1/realtime?endpoint=${slug}`
    )

    eventSource.onmessage = (event) => {
      try {
        const newRequest = JSON.parse(event.data)
        // Trigger refresh to get updated list
        onRefresh()
      } catch (error) {
        console.error('Failed to parse SSE event:', error)
      }
    }

    eventSource.onerror = () => {
      console.error('SSE connection error')
      setIsLive(false)
    }

    return () => {
      eventSource.close()
    }
  }, [slug, isLive, onRefresh])

  if (loading && filteredRequests.length === 0) {
    return (
      <div className="p-12 text-center">
        <div className="relative mx-auto w-12 h-12">
          <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-200 border-t-blue-600"></div>
        </div>
        <p className="mt-4 text-gray-600 font-medium">Loading requests...</p>
      </div>
    )
  }

  if (filteredRequests.length === 0) {
    return (
      <div className="p-12 text-center">
        <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
        </svg>
        <p className="text-gray-600 font-medium">No requests yet</p>
        <p className="text-sm text-gray-400 mt-2">Send a webhook to the endpoint URL above</p>
      </div>
    )
  }

  return (
    <>
    <div className="p-4 border-b border-gray-200">
      <h2 className="text-lg font-semibold">Requests</h2>
    </div>
    <div className="flex flex-col h-full">
      <div className="p-4 bg-gray-50 border-b border-gray-200">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div
              className={`w-2 h-2 rounded-full ${
                isLive ? 'bg-green-500 animate-pulse' : 'bg-gray-400'
              }`}
            ></div>
            <span className="text-sm text-gray-600">
              {isLive ? 'Live' : 'Disconnected'}
            </span>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => setShowFilters(!showFilters)}
              variant="ghost"
              size="sm"
            >
              {showFilters ? 'Hide' : 'Show'} Filters
            </Button>
            <Button
              onClick={onRefresh}
              variant="ghost"
              size="sm"
            >
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
              </svg>
              Refresh
            </Button>
          </div>
        </div>

        {showFilters && (
          <div className="space-y-2">
            <div className="flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search in path, headers..."
                className="flex-1 px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Methods</option>
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="PATCH">PATCH</option>
                <option value="DELETE">DELETE</option>
              </select>
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="px-3 py-1.5 text-sm border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="all">All Time</option>
                <option value="today">Today</option>
                <option value="week">Last 7 Days</option>
                <option value="month">Last 30 Days</option>
              </select>
            </div>
            {(searchQuery || methodFilter || dateFilter !== 'all') && (
              <button
                onClick={() => {
                  setSearchQuery('')
                  setMethodFilter('')
                  setDateFilter('all')
                }}
                className="text-xs text-gray-600 hover:text-gray-800"
              >
                Clear filters
              </button>
            )}
          </div>
        )}
      </div>

      <div className="divide-y divide-gray-100 max-h-[600px] overflow-y-auto flex-1">
      {filteredRequests.map((request) => (
        <RequestItem
          key={request.id}
          request={request}
          onClick={() => onRequestClick(request)}
        />
      ))}
    </div>
    </div>
    </>
  )
})

const RequestItem = memo(function RequestItem({
  request,
  onClick
}: { 
  request: Request
  onClick: () => void 
}) {
  const methodColors: Record<string, string> = {
    GET: 'bg-green-100 text-green-800',
    POST: 'bg-blue-100 text-blue-800',
    PUT: 'bg-yellow-100 text-yellow-800',
    PATCH: 'bg-purple-100 text-purple-800',
    DELETE: 'bg-red-100 text-red-800',
  }

  return (
    <div
      onClick={onClick}
      className="p-4 hover:bg-gradient-to-r hover:from-blue-50 hover:to-indigo-50 cursor-pointer transition-all duration-200 group border-l-4 border-transparent hover:border-blue-500"
    >
      <div className="flex items-center justify-between mb-2">
        <Badge 
          variant={request.method === 'GET' ? 'success' : request.method === 'DELETE' ? 'error' : 'default'}
          size="sm"
        >
          {request.method}
        </Badge>
        <span className="text-xs text-gray-500 font-medium">
          {new Date(request.received_at).toLocaleTimeString()}
        </span>
      </div>
      {request?.path && (
        <p className="text-sm text-gray-700 font-mono mb-2 group-hover:text-gray-900 transition-colors">
          {request.path}
        </p>
      )}
      <div className="flex items-center gap-4 text-xs text-gray-500">
        <span className="flex items-center gap-1">
          <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
          </svg>
          {formatBytes(request.body_size)}
        </span>
        {request.content_type && (
          <span className="px-2 py-0.5 bg-gray-100 rounded text-gray-600">
            {request.content_type.split(';')[0]}
          </span>
        )}
      </div>
    </div>
  )
})

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
}

export default RequestList

