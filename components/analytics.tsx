'use client'

import { useState, useEffect } from 'react'
import { getAnalytics, type Analytics } from '@/lib/api'

interface AnalyticsProps {
  slug: string
}

export default function Analytics({ slug }: AnalyticsProps) {
  const [analytics, setAnalytics] = useState<Analytics | null>(null)
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState(24)

  useEffect(() => {
    loadAnalytics()
  }, [slug, timeRange])

  async function loadAnalytics() {
    try {
      setLoading(true)
      const data = await getAnalytics(slug, timeRange)
      setAnalytics(data)
    } catch (error) {
      console.error('Failed to load analytics:', error)
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-500">Loading analytics...</p>
      </div>
    )
  }

  if (!analytics) {
    return <div className="p-8 text-center text-gray-500">No analytics data available</div>
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold">Analytics</h2>
        <select
          value={timeRange}
          onChange={(e) => setTimeRange(parseInt(e.target.value))}
          className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
        >
          <option value={1}>Last Hour</option>
          <option value={24}>Last 24 Hours</option>
          <option value={168}>Last 7 Days</option>
          <option value={720}>Last 30 Days</option>
        </select>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-blue-50 rounded-lg p-4">
          <div className="text-sm text-gray-600">Total Requests</div>
          <div className="text-2xl font-bold text-blue-600">{analytics.total_requests}</div>
        </div>
        <div className="bg-green-50 rounded-lg p-4">
          <div className="text-sm text-gray-600">Recent ({timeRange}h)</div>
          <div className="text-2xl font-bold text-green-600">{analytics.recent_requests}</div>
        </div>
        <div className="bg-purple-50 rounded-lg p-4">
          <div className="text-sm text-gray-600">Avg Size</div>
          <div className="text-2xl font-bold text-purple-600">
            {analytics.average_size_bytes
              ? formatBytes(Math.round(analytics.average_size_bytes))
              : '0 B'}
          </div>
        </div>
        <div className="bg-orange-50 rounded-lg p-4">
          <div className="text-sm text-gray-600">Methods</div>
          <div className="text-2xl font-bold text-orange-600">
            {analytics.method_distribution.length}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="font-semibold mb-4">Method Distribution</h3>
          <div className="space-y-2">
            {analytics.method_distribution.map((item) => (
              <div key={item.method} className="flex items-center justify-between">
                <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-semibold rounded">
                  {item.method}
                </span>
                <span className="text-sm font-medium">{item.count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h3 className="font-semibold mb-4">Requests Over Time</h3>
          <div className="space-y-1">
            {analytics.hourly_requests.slice(-12).map((item) => (
              <div key={item.hour} className="flex items-center gap-2">
                <div className="text-xs text-gray-600 w-20">
                  {new Date(item.hour).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
                <div className="flex-1 bg-gray-200 rounded-full h-4 relative">
                  <div
                    className="bg-blue-600 h-4 rounded-full"
                    style={{
                      width: `${
                        analytics.hourly_requests.length > 0
                          ? (item.count / Math.max(...analytics.hourly_requests.map((h) => h.count))) * 100
                          : 0
                      }%`,
                    }}
                  ></div>
                </div>
                <span className="text-xs font-medium w-8 text-right">{item.count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i]
}

