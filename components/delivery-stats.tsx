'use client'

import { useState, useEffect } from 'react'
import { getDeliveryStats, getRuleDeliveryTimeline, type DeliveryStats, type TimelineEntry } from '@/lib/api'
import { useToast } from './ui/toast'
interface DeliveryStatsProps {
  slug: string
}

export default function DeliveryStats({ slug }: DeliveryStatsProps) {
  const [stats, setStats] = useState<DeliveryStats | null>(null)
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState(24)
  const [selectedRule, setSelectedRule] = useState<string | null>(null)
  const [timeline, setTimeline] = useState<TimelineEntry[]>([])
  const [loadingTimeline, setLoadingTimeline] = useState(false)

  const toast = useToast()

  useEffect(() => {
    loadStats()
  }, [slug, timeRange])

  useEffect(() => {
    if (selectedRule) {
      loadTimeline(selectedRule)
    }
  }, [selectedRule])

  async function loadStats() {
    try {
      setLoading(true)
      const data = await getDeliveryStats(slug, timeRange)
      setStats(data)
    } catch (error) {
      toast.error('Failed to load delivery stats')
    } finally {
      setLoading(false)
    }
  }

  async function loadTimeline(ruleId: string) {
    try {
      setLoadingTimeline(true)
      const data = await getRuleDeliveryTimeline(ruleId, 50)
      setTimeline(data)
    } catch (error) {
      toast.error('Failed to load timeline')
    } finally {
      setLoadingTimeline(false)
    }
  }

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-500">Loading delivery stats...</p>
      </div>
    )
  }

  if (!stats || stats.rules?.length === 0) {
    return (
      <div className="p-8 text-center text-gray-500">
        <p>No delivery statistics available.</p>
        <p className="text-sm mt-2">Configure forwarding rules to see delivery statistics.</p>
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold">Delivery Statistics</h2>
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        {stats?.rules?.map((rule) => (
          <div
            key={rule.rule_id}
            className={`bg-white border rounded-lg p-4 cursor-pointer transition-all ${
              selectedRule === rule.rule_id
                ? 'border-blue-500 shadow-lg'
                : 'border-gray-200 hover:border-gray-300'
            }`}
            onClick={() => setSelectedRule(rule.rule_id)}
          >
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-semibold text-sm truncate flex-1" title={rule.target_url}>
                {rule.target_url}
              </h3>
              <span className={`px-2 py-1 text-xs font-semibold rounded ${
                rule.success_rate >= 95
                  ? 'bg-green-100 text-green-800'
                  : rule.success_rate >= 80
                  ? 'bg-yellow-100 text-yellow-800'
                  : 'bg-red-100 text-red-800'
              }`}>
                {rule.success_rate.toFixed(1)}%
              </span>
            </div>
            <div className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-gray-600">Total:</span>
                <span className="font-medium">{rule.total}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-green-600">Successful:</span>
                <span className="font-medium text-green-700">{rule.successful}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-red-600">Failed:</span>
                <span className="font-medium text-red-700">{rule.failed}</span>
              </div>
              {rule.avg_duration_ms && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Avg Duration:</span>
                  <span className="font-medium">{Math.round(rule.avg_duration_ms)}ms</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {selectedRule && (
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Delivery Timeline</h3>
            <button
              onClick={() => setSelectedRule(null)}
              className="text-sm text-gray-600 hover:text-gray-900"
            >
              Close
            </button>
          </div>
          {loadingTimeline ? (
            <div className="text-center py-8">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
            </div>
          ) : timeline.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              No timeline data available
            </div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {timeline.map((entry) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <span className={`px-2 py-1 text-xs font-semibold rounded ${
                      entry.status === 'success'
                        ? 'bg-green-100 text-green-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {entry.status}
                    </span>
                    {entry.response_status && (
                      <span className="px-2 py-1 bg-gray-100 text-gray-800 text-xs font-semibold rounded">
                        {entry.response_status}
                      </span>
                    )}
                    <span className="text-xs text-gray-500">
                      Attempt #{entry.attempt_number}
                    </span>
                    {entry.duration_ms && (
                      <span className="text-xs text-gray-500">
                        {entry.duration_ms}ms
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-gray-500">
                    {new Date(entry.attempted_at).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {stats.hourly_breakdown && stats.hourly_breakdown?.length > 0 && (
        <div className="bg-white border border-gray-200 rounded-lg p-4 mt-6">
          <h3 className="font-semibold mb-4">Hourly Breakdown</h3>
          <div className="space-y-1">
            {stats.hourly_breakdown.slice(-12).map((hour, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <div className="text-xs text-gray-600 w-20">
                  {new Date(hour.hour).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
                <div className="flex-1 bg-gray-200 rounded-full h-4 relative">
                  <div
                    className="bg-green-600 h-4 rounded-full"
                    style={{
                      width: `${hour.total > 0 ? (hour.successful / hour.total) * 100 : 0}%`,
                    }}
                  ></div>
                </div>
                <span className="text-xs font-medium w-24 text-right">
                  {hour.successful}/{hour.total}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

