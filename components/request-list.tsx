'use client'

import { useEffect, useState, useMemo, useCallback, memo } from 'react'
import { motion } from 'framer-motion'
import { type Request, getRequests } from '@/lib/api'
import Badge from '@/components/ui/badge'
import Button from '@/components/ui/button'
import { useToast } from './ui/toast'
import { Search, Filter, RefreshCw, Radio, HardDrive, Clock, FileText } from 'lucide-react'
import { cn } from '@/lib/utils'

interface RequestListProps {
  requests: Request[]
  loading: boolean
  onRequestClick: (request: Request) => void
  onRefresh: () => void
  slug: string
  selectedId?: string
}

const RequestList = memo(function RequestList({
  requests: initialRequests,
  loading: initialLoading,
  onRequestClick,
  onRefresh,
  slug,
  selectedId,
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
      <div className="p-8 sm:p-12 text-center h-full flex flex-col items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
          className="rounded-full h-10 w-10 border-4 border-violet-200 border-t-violet-600 mb-4"
        />
        <p className="text-slate-600 font-medium">Loading requests...</p>
        <p className="text-xs text-slate-400 mt-1">Fetching webhook data</p>
      </div>
    )
  }

  if (filteredRequests.length === 0) {
    return (
      <div className="p-8 sm:p-12 text-center h-full flex flex-col items-center justify-center">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="w-20 h-20 bg-gradient-to-br from-violet-50 to-pink-50 rounded-2xl flex items-center justify-center mb-4 border border-violet-100/50 shadow-sm"
        >
          <HardDrive className="w-10 h-10 text-violet-400" />
        </motion.div>
        <p className="text-slate-700 font-semibold text-lg mb-1">No requests yet</p>
        <p className="text-sm text-slate-500 max-w-xs">Send a webhook to the endpoint URL above to see it appear here</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-white/50 overflow-hidden">
      <div className="p-3 border-b border-slate-200/80 bg-white/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-2">
            <div
              className={cn(
                "w-2 h-2 rounded-full",
                isLive ? "bg-green-500 animate-pulse" : "bg-slate-400"
              )}
            />
            <span className="text-xs font-medium text-slate-500">
              {isLive ? 'Live Updates' : 'Disconnected'}
            </span>
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => setShowFilters(!showFilters)}
              variant="ghost"
              size="sm"
              className="h-8 text-xs"
            >
              <Filter className="w-3 h-3 mr-1" />
              {showFilters ? 'Hide' : 'Filter'}
            </Button>
            <Button
              onClick={onRefresh}
              variant="ghost"
              size="sm"
              className="h-8 text-xs"
            >
              <RefreshCw className="w-3 h-3 mr-1" />
              Refresh
            </Button>
          </div>
        </div>

        {showFilters && (
          <div className="space-y-2 animate-accordion-down">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-2 w-4 h-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search..."
                  className="w-full pl-9 pr-3 py-1.5 text-sm bg-white/80 border border-slate-200/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all"
                />
              </div>
              <select
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                className="px-2 py-1.5 text-sm bg-white/80 border border-slate-200/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all cursor-pointer"
              >
                <option value="">Method</option>
                <option value="GET">GET</option>
                <option value="POST">POST</option>
                <option value="PUT">PUT</option>
                <option value="PATCH">PATCH</option>
                <option value="DELETE">DELETE</option>
              </select>
              <select
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="px-2 py-1.5 text-sm bg-white/80 border border-slate-200/80 rounded-lg focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-500 transition-all cursor-pointer"
              >
                <option value="all">Time</option>
                <option value="today">Today</option>
                <option value="week">Weeek</option>
                <option value="month">Month</option>
              </select>
            </div>
            {(searchQuery || methodFilter || dateFilter !== 'all') && (
              <button
                onClick={() => {
                  setSearchQuery('')
                  setMethodFilter('')
                  setDateFilter('all')
                }}
                className="text-xs text-violet-600 hover:text-violet-700 font-medium"
              >
                Clear all filters
              </button>
            )}
          </div>
        )}
      </div>

      <div className="divide-y divide-slate-200/50 overflow-y-auto flex-1 overflow-smooth scrollbar-thin scrollbar-thumb-slate-300 scrollbar-track-transparent">
        {filteredRequests.map((request) => (
          <RequestItem
            key={request.id}
            request={request}
            onClick={() => onRequestClick(request)}
            isSelected={selectedId === request.id}
          />
        ))}
      </div>
    </div>
  )
})

const RequestItem = memo(function RequestItem({
  request,
  onClick,
  isSelected
}: {
  request: Request
  onClick: () => void
  isSelected?: boolean
}) {
  return (
    <div
      onClick={onClick}
      className={cn(
        "p-4 cursor-pointer transition-all duration-200 border-l-4 group",
        isSelected
          ? "bg-violet-50/80 border-violet-500 shadow-sm"
          : "border-transparent hover:bg-slate-50/80 hover:border-slate-300/80 hover:shadow-sm"
      )}
    >
      <div className="flex items-center justify-between mb-2">
        <Badge
          variant={request.method === 'GET' ? 'success' : request.method === 'DELETE' ? 'error' : 'default'}
          size="sm"
          className="shadow-sm"
        >
          {request.method}
        </Badge>
        <span className="text-xs text-slate-400 font-medium flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {new Date(request.received_at).toLocaleTimeString()}
        </span>
      </div>

      {request?.path && (
        <p className={cn(
          "text-sm font-mono mb-2 transition-colors truncate",
          isSelected ? "text-violet-900 font-medium" : "text-slate-600 group-hover:text-slate-900"
        )}>
          {request.path}
        </p>
      )}

      <div className="flex items-center gap-3 text-xs text-slate-500">
        <span className="flex items-center gap-1 bg-slate-100 px-1.5 py-0.5 rounded">
          <HardDrive className="w-3 h-3" />
          {formatBytes(request.body_size)}
        </span>
        {request.content_type && (
          <span className="flex items-center gap-1 bg-slate-100 px-1.5 py-0.5 rounded truncate max-w-[150px]">
            <FileText className="w-3 h-3" />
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


