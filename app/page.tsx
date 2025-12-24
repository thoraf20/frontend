'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion, AnimatePresence } from 'framer-motion'
import { useAuth } from '@/contexts/auth-context'
import { useToast } from '@/components/ui/toast'
import {
  createEndpoint,
  getEndpointBySlug,
  getEndpointURL,
  type Endpoint,
} from '@/lib/api'
import { GlassCard } from '@/components/ui/glass-card'
import { ModernButton } from '@/components/ui/modern-button'
import { ArrowRight, Copy, Terminal, Zap, Activity, Shield, Check } from 'lucide-react'

const STORAGE_KEY = 'flowhook_endpoint_slug'

export default function Home() {
  const router = useRouter()
  const { user, logout, isAuthenticated } = useAuth()
  const toast = useToast()
  const [endpoint, setEndpoint] = useState<Endpoint | null>(null)
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    initializeEndpoint()
  }, [])

  async function initializeEndpoint() {
    setLoading(true)
    try {
      const savedSlug = localStorage.getItem(STORAGE_KEY)

      if (savedSlug) {
        try {
          const existingEndpoint = await getEndpointBySlug(savedSlug)
          setEndpoint(existingEndpoint)
          setLoading(false)
          return
        } catch (error) {
          localStorage.removeItem(STORAGE_KEY)
        }
      }

      await createNewEndpoint()
    } catch (error) {
      console.error('Failed to initialize endpoint:', error)
      toast.error('Failed to create webhook endpoint')
    } finally {
      setLoading(false)
    }
  }

  async function createNewEndpoint() {
    setCreating(true)
    try {
      const newEndpoint = await createEndpoint()
      localStorage.setItem(STORAGE_KEY, newEndpoint.slug)
      setEndpoint(newEndpoint)
    } catch (error) {
      console.error('Failed to create endpoint:', error)
      throw error
    } finally {
      setCreating(false)
    }
  }

  async function handleCreateNew() {
    setCreating(true)
    try {
      const newEndpoint = await createEndpoint()
      localStorage.setItem(STORAGE_KEY, newEndpoint.slug)
      setEndpoint(newEndpoint)
    } catch (error) {
      console.error('Failed to create endpoint:', error)
      toast.error('Failed to create endpoint')
    } finally {
      setCreating(false)
    }
  }

  function handleCopyURL() {
    if (!endpoint) return
    navigator.clipboard.writeText(getEndpointURL(endpoint.slug))
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
    toast.success('Webhook URL copied to clipboard!')
  }

  function handleViewDetails() {
    if (!endpoint) return
    router.push(`/endpoint/${endpoint.slug}`)
  }

  // Loading State
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <motion.div
          animate={{
            scale: [1, 1.2, 1],
            rotate: [0, 180, 360],
          }}
          transition={{
            duration: 2,
            ease: "easeInOut",
            times: [0, 0.5, 1],
            repeat: Infinity,
          }}
          className="relative h-16 w-16"
        >
          <div className="absolute inset-0 rounded-full border-4 border-violet-200 opacity-25"></div>
          <div className="absolute inset-0 rounded-full border-4 border-t-violet-600 border-r-transparent border-b-transparent border-l-transparent"></div>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="min-h-screen relative overflow-hidden">
      {/* Background blobs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden -z-10">
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-violet-500/10 rounded-full blur-3xl animate-float" />
        <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-pink-500/10 rounded-full blur-3xl animate-float" style={{ animationDelay: '2s' }} />
      </div>

      <nav className="p-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 bg-gradient-to-tr from-violet-600 to-pink-600 rounded-lg flex items-center justify-center text-white font-bold">
              F
            </div>
            <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-violet-900 to-slate-900">
              FlowHook
            </span>
          </div>

          <div className="flex items-center gap-4">
            <a href="/docs" className="text-sm font-medium text-slate-600 hover:text-violet-600 transition-colors">
              Docs
            </a>
            {isAuthenticated && user ? (
              <div className="flex items-center gap-4">
                <span className="text-sm text-slate-600">{user.email}</span>
                <ModernButton variant="ghost" size="sm" onClick={logout}>Logout</ModernButton>
              </div>
            ) : (
              <ModernButton variant="ghost" size="sm" onClick={() => router.push('/login')}>Login</ModernButton>
            )}
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-16 sm:pb-24">
        <div className="text-center mb-16 relative">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight text-slate-900 mb-4 sm:mb-6">
              Webhooks made <br />
              <span className="bg-clip-text text-transparent bg-gradient-to-r from-violet-600 via-pink-600 to-violet-600 animate-aurora bg-[length:200%_auto]">
                beautifully simple
              </span>
            </h1>
            <p className="text-lg sm:text-xl text-slate-600 max-w-2xl mx-auto mb-8 sm:mb-10 px-4">
              Capture, inspect, and debug webhooks in real-time with our modern,
              developer-friendly tools. No login required to get started.
            </p>
          </motion.div>

          <AnimatePresence mode="wait">
            {endpoint ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                key="endpoint-card"
                className="max-w-3xl mx-auto"
              >
                <GlassCard gradient className="p-2 md:p-3">
                  <div className="flex flex-col md:flex-row items-center gap-4 bg-white/50 rounded-xl p-2 border border-white/50">
                    <div className="flex-1 w-full md:w-auto overflow-hidden px-4 py-2 font-mono text-sm text-slate-600 truncate bg-slate-50/50 rounded-lg">
                      {getEndpointURL(endpoint.slug)}
                    </div>
                    <div className="flex items-center gap-2 w-full md:w-auto">
                      <ModernButton
                        variant="secondary"
                        onClick={handleCopyURL}
                        className="flex-1 md:flex-none"
                        leftIcon={copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                      >
                        {copied ? 'Copied' : 'Copy'}
                      </ModernButton>
                      <ModernButton
                        onClick={handleViewDetails}
                        className="flex-1 md:flex-none"
                        rightIcon={<ArrowRight className="w-4 h-4" />}
                      >
                        Inspect
                      </ModernButton>
                    </div>
                  </div>
                </GlassCard>

                <div className="flex justify-center gap-4 mt-6">
                  <button
                    onClick={handleCreateNew}
                    disabled={creating}
                    className="text-sm text-slate-500 hover:text-violet-600 transition-colors flex items-center gap-2"
                  >
                    <Zap className="w-4 h-4" />
                    Generate new URL
                  </button>
                </div>
              </motion.div>
            ) : (
              <div className="h-32 flex items-center justify-center">
                <ModernButton onClick={handleCreateNew} isLoading={creating}>
                  Create Your First Hook
                </ModernButton>
              </div>
            )}
          </AnimatePresence>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8 mt-16 sm:mt-24">
          {[
            { title: 'Real-time Capture', icon: Activity, desc: 'Watch webhooks arrive instantly with zero latency using Supabase Realtime.' },
            { title: 'Secure by Default', icon: Shield, desc: 'Every endpoint is generated with unique tokens. Your data is private and secure.' },
            { title: 'Developer Friendly', icon: Terminal, desc: 'Copy as cURL, generate types, and export to Postman with one click.' },
          ].map((item, i) => (
            <GlassCard
              key={i}
              className="hover:-translate-y-1 transition-transform duration-300"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
            >
              <div className="h-12 w-12 bg-violet-100 rounded-xl flex items-center justify-center text-violet-600 mb-4">
                <item.icon className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-bold text-slate-900 mb-2">{item.title}</h3>
              <p className="text-slate-600 leading-relaxed">{item.desc}</p>
            </GlassCard>
          ))}
        </div>
      </main>
    </div>
  )
}
