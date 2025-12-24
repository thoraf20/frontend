'use client'

import { useState, useEffect } from 'react'
import { getDeliveryStats, getRuleDeliveryTimeline, type DeliveryStats, type TimelineEntry } from '@/lib/api'
import { useToast } from './ui/toast'
import { motion, AnimatePresence } from 'framer-motion'
import { Activity, Clock, Server, CheckCircle2, XCircle, ChevronRight, BarChart3, Calendar, Globe, AlertCircle } from 'lucide-react'
import { GlassCard } from '@/components/ui/glass-card'
import { ModernButton } from '@/components/ui/modern-button'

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
      <div className="p-12 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-600 mx-auto"></div>
        <p className="mt-4 text-slate-500 font-medium">Aggregating delivery metrics...</p>
      </div>
    )
  }

  if (!stats || stats.rules?.length === 0) {
    return (
      <div className="p-12 text-center text-slate-500">
        <Server className="w-12 h-12 text-slate-200 mx-auto mb-3" />
        <p className="font-semibold text-slate-900">No delivery statistics available.</p>
        <p className="text-sm mt-1">Configure forwarding rules to see delivery reports.</p>
      </div>
    )
  }

  return (
    <div className="p-6 space-y-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-violet-100 rounded-lg">
            <Activity className="w-5 h-5 text-violet-600" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-slate-900">Delivery Status</h2>
            <p className="text-xs text-slate-500 font-medium">Monitoring outbound webhook reliability</p>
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {stats?.rules?.map((rule, i) => (
          <motion.div
            key={rule.rule_id}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.05 }}
            onClick={() => setSelectedRule(rule.rule_id)}
            className={`group cursor-pointer rounded-2xl border transition-all duration-300 p-5 ${selectedRule === rule.rule_id
                ? 'bg-violet-600 border-violet-500 shadow-xl shadow-violet-500/20 ring-4 ring-violet-500/10'
                : 'bg-white border-slate-200 hover:border-violet-300 hover:shadow-lg hover:shadow-slate-100'
              }`}
          >
            <div className="flex items-start justify-between gap-4 mb-4">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <Globe className={`w-3.5 h-3.5 ${selectedRule === rule.rule_id ? 'text-violet-200' : 'text-slate-400'}`} />
                  <p className={`text-xs font-bold uppercase tracking-widest ${selectedRule === rule.rule_id ? 'text-violet-200' : 'text-slate-400'}`}>Forwarding Rule</p>
                </div>
                <h3 className={`font-bold text-sm truncate ${selectedRule === rule.rule_id ? 'text-white' : 'text-slate-900'}`} title={rule.target_url}>
                  {rule.target_url}
                </h3>
              </div>
              <div className={`px-2.5 py-1 rounded-lg text-xs font-black ring-1 ${rule.success_rate >= 95
                  ? selectedRule === rule.rule_id ? 'bg-white/20 text-white ring-white/50' : 'bg-emerald-50 text-emerald-700 ring-emerald-200'
                  : rule.success_rate >= 80
                    ? selectedRule === rule.rule_id ? 'bg-white/20 text-white ring-white/50' : 'bg-amber-50 text-amber-700 ring-amber-200'
                    : selectedRule === rule.rule_id ? 'bg-white/20 text-white ring-white/50' : 'bg-rose-50 text-rose-700 ring-rose-200'
                }`}>
                {rule.success_rate.toFixed(1)}%
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { label: 'DELIVERED', val: rule.successful, color: 'emerald' },
                { label: 'FAILED', val: rule.failed, color: 'rose' },
                { label: 'LATENCY', val: rule.avg_duration_ms ? `${Math.round(rule.avg_duration_ms)}ms` : '--', color: 'blue' },
              ].map(item => (
                <div key={item.label} className={`p-2 rounded-xl transition-colors ${selectedRule === rule.rule_id ? 'bg-white/10' : 'bg-slate-50'
                  }`}>
                  <p className={`text-[8px] font-black uppercase tracking-wider mb-0.5 ${selectedRule === rule.rule_id ? 'text-violet-200' : 'text-slate-400'}`}>{item.label}</p>
                  <p className={`text-xs font-black tabular-nums ${selectedRule === rule.rule_id ? 'text-white' : 'text-slate-900'}`}>{item.val}</p>
                </div>
              ))}
            </div>
          </motion.div>
        ))}
      </div>

      <AnimatePresence mode="wait">
        {selectedRule && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 20 }}
          >
            <GlassCard className="p-0 overflow-hidden shadow-2xl border-white/50">
              <div className="p-6 border-b border-slate-200/50 flex items-center justify-between bg-white/50">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 bg-blue-100 rounded-lg flex items-center justify-center text-blue-600">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900">Delivery Timeline</h3>
                    <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest truncate max-w-md">
                      {stats.rules.find(r => r.rule_id === selectedRule)?.target_url}
                    </p>
                  </div>
                </div>
                <ModernButton
                  variant="ghost"
                  size="sm"
                  onClick={() => setSelectedRule(null)}
                >
                  Close
                </ModernButton>
              </div>

              <div className="p-6 bg-white/30 backdrop-blur-md">
                {loadingTimeline ? (
                  <div className="text-center py-12">
                    <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-violet-600 mx-auto"></div>
                  </div>
                ) : timeline?.length === 0 ? (
                  <div className="text-center py-12 text-slate-500">
                    <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-20" />
                    <p className="text-sm font-medium">No recent activity detected.</p>
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[400px] overflow-y-auto pr-2 scrollbar-hide">
                    {timeline?.map((entry, idx) => (
                      <motion.div
                        key={entry.id}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.02 }}
                        className="flex items-center justify-between p-4 bg-white/60 hover:bg-white border border-white/50 rounded-2xl transition-all duration-200 shadow-sm"
                      >
                        <div className="flex items-center gap-4">
                          <div className={`p-2 rounded-full ${entry.status === 'success' ? 'bg-emerald-100 text-emerald-600' : 'bg-rose-100 text-rose-600'
                            }`}>
                            {entry.status === 'success' ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 mb-0.5">
                              <span className="text-sm font-black text-slate-900">
                                {entry.response_status ? `Status ${entry.response_status}` : entry.status.toUpperCase()}
                              </span>
                              <span className="px-1.5 py-0.5 bg-slate-100 text-slate-500 text-[10px] font-black rounded uppercase">
                                Attempt #{entry.attempt_number}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 text-[10px] font-bold text-slate-400">
                              <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {entry.duration_ms ? `${entry.duration_ms}ms` : '--'}</span>
                              <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {new Date(entry.attempted_at).toLocaleString()}</span>
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-300" />
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </GlassCard>
          </motion.div>
        )}
      </AnimatePresence>

      <GlassCard className="p-6">
        <div className="flex items-center gap-2 mb-6">
          <BarChart3 className="w-5 h-5 text-emerald-600" />
          <h3 className="font-bold text-slate-900">Global Success Rate (Hourly)</h3>
        </div>
        <div className="space-y-3">
          {stats.hourly_breakdown?.slice(-12).map((hour, idx) => {
            const percentage = hour.total > 0 ? (hour.successful / hour.total) * 100 : 0
            return (
              <div key={idx} className="flex items-center gap-4 group">
                <div className="text-[10px] font-black text-slate-500 w-16 uppercase tabular-nums">
                  {new Date(hour.hour).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
                </div>
                <div className="flex-1 bg-slate-50 h-5 rounded-lg relative overflow-hidden group-hover:bg-slate-100 transition-colors">
                  <motion.div
                    initial={{ width: 0 }}
                    animate={{ width: `${percentage}%` }}
                    className={`h-full rounded-lg ${percentage >= 95 ? 'bg-gradient-to-r from-emerald-400 to-teal-500' :
                        percentage >= 80 ? 'bg-gradient-to-r from-amber-400 to-orange-500' :
                          'bg-gradient-to-r from-rose-400 to-pink-500'
                      }`}
                  />
                  {hour.total > 0 && (
                    <div className="absolute inset-y-0 right-2 flex items-center">
                      <span className="text-[9px] font-black text-slate-400 group-hover:text-slate-900 transition-colors">
                        {hour.successful}/{hour.total}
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
  )
}
