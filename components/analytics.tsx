'use client'

import { useState, useEffect } from 'react'
import { getAnalytics, type Analytics } from '@/lib/api'
import { motion } from 'framer-motion'
import { BarChart3, Clock, Database, ArrowUpRight, ArrowDownRight, Activity, Calendar } from 'lucide-react'
import { GlassCard } from '@/components/ui/glass-card'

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
      <div className="p-12 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-600 mx-auto"></div>
        <p className="mt-4 text-slate-500 font-medium">Crunching diagnostics...</p>
      </div>
    )
  }

  if (!analytics) {
    return (
      <div className="p-12 text-center text-slate-500">
        <BarChart3 className="w-12 h-12 text-slate-200 mx-auto mb-3" />
        <p>No diagnostics available for this period.</p>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-violet-100 rounded-lg">
            <BarChart3 className="w-5 h-5 text-violet-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Endpoint Analytics</h2>
            <p className="text-xs text-slate-500 font-medium">Real-time traffic & performance monitoring</p>
          </div>
        </div>

        <div className="flex items-center gap-2 px-3 py-1.5 bg-white/50 border border-slate-200 rounded-xl">
          <Calendar className="w-4 h-4 text-slate-400" />
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(parseInt(e.target.value))}
            className="bg-transparent text-sm font-semibold text-slate-700 focus:outline-none cursor-pointer"
          >
            <option value={1}>Last Hour</option>
            <option value={24}>Last 24 Hours</option>
            <option value={168}>Last 7 Days</option>
            <option value={720}>Last 30 Days</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          {
            label: 'Total Volume',
            value: analytics.total_requests,
            icon: Activity,
            color: 'violet',
            sub: 'Lifetime requests'
          },
          {
            label: 'Recent Traffic',
            value: analytics.recent_requests,
            icon: Clock,
            color: 'blue',
            sub: `Last ${timeRange} hours`
          },
          {
            label: 'Avg Payload',
            value: analytics.average_size_bytes ? formatBytes(Math.round(analytics.average_size_bytes)) : '0 B',
            icon: Database,
            color: 'emerald',
            sub: 'Per request average'
          },
          {
            label: 'Unique Methods',
            value: analytics.method_distribution.length,
            icon: BarChart3,
            color: 'orange',
            sub: 'Active HTTP methods'
          },
        ].map((stat, i) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
          >
            <div className="group relative bg-white border border-slate-200 p-5 rounded-2xl hover:shadow-xl hover:shadow-slate-200/50 transition-all duration-300 overflow-hidden">
              <div className="flex items-start justify-between relative z-10">
                <div className="space-y-1">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">{stat.label}</p>
                  <p className="text-2xl font-black text-slate-900">{stat.value}</p>
                  <p className="text-[10px] font-semibold text-slate-400">{stat.sub}</p>
                </div>
                <div className={`p-2 rounded-xl bg-${stat.color}-50 text-${stat.color}-600`}>
                  <stat.icon className="w-5 h-5" />
                </div>
              </div>
              <div className={`absolute -bottom-6 -right-6 w-24 h-24 bg-${stat.color}-50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity blur-2xl`} />
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-6">
            <Activity className="w-5 h-5 text-violet-600" />
            <h3 className="font-bold text-slate-900">Method Distribution</h3>
          </div>
          <div className="space-y-4">
            {analytics.method_distribution.map((item) => {
              const totalCount = analytics.method_distribution.reduce((acc, curr) => acc + curr.count, 0)
              const percentage = totalCount > 0 ? (item.count / totalCount) * 100 : 0
              return (
                <div key={item.method} className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="px-2 py-0.5 bg-slate-900 text-white text-[10px] font-bold rounded-lg uppercase tracking-wider">
                      {item.method}
                    </span>
                    <span className="text-xs font-bold text-slate-700">{item.count}</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${percentage}%` }}
                      className="h-full bg-gradient-to-r from-violet-600 to-indigo-600 rounded-full shadow-[0_0_10px_rgba(139,92,246,0.3)]"
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </GlassCard>

        <GlassCard className="p-6">
          <div className="flex items-center gap-2 mb-6">
            <Clock className="w-5 h-5 text-blue-600" />
            <h3 className="font-bold text-slate-900">Traffic Timeline</h3>
          </div>
          <div className="flex flex-col gap-3">
            {analytics.hourly_requests.slice(-12).map((item, i) => {
              const maxCount = Math.max(...analytics.hourly_requests.map((h) => h.count), 1)
              const percentage = (item.count / maxCount) * 100
              return (
                <div key={item.hour} className="flex items-center gap-4 group">
                  <div className="text-[10px] font-bold text-slate-500 w-16 uppercase tabular-nums">
                    {new Date(item.hour).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
                  </div>
                  <div className="flex-1 bg-slate-50 h-5 rounded-lg relative overflow-hidden group-hover:bg-slate-100 transition-colors">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${percentage}%` }}
                      className="bg-gradient-to-r from-blue-500 to-violet-500 h-full rounded-lg"
                      transition={{ delay: i * 0.05 }}
                    />
                    {item.count > 0 && (
                      <div className="absolute inset-y-0 right-2 flex items-center">
                        <span className="text-[9px] font-black text-slate-400 group-hover:text-slate-900 transition-colors">
                          {item.count}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </GlassCard>
      </div>
    </div>
  )
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}
