'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { useAuth } from '@/contexts/auth-context'
import { useToast } from '@/components/ui/toast'
import {
  createEndpoint,
  getEndpoints,
  getEndpointBySlug,
  getEndpointURL,
  type Endpoint,
} from '@/lib/api'

const STORAGE_KEY = 'flowhook_endpoint_slug'

export default function Home() {
  const router = useRouter()
  const { user, logout, isAuthenticated } = useAuth()
  const toast = useToast()
  const [endpoint, setEndpoint] = useState<Endpoint | null>(null)
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)

  useEffect(() => {
    initializeEndpoint()
  }, [])

  async function initializeEndpoint() {
    setLoading(true)
    try {
      // Check if we have a saved endpoint slug in localStorage
      const savedSlug = localStorage.getItem(STORAGE_KEY)
      
      if (savedSlug) {
        // Try to load the existing endpoint
        try {
          const existingEndpoint = await getEndpointBySlug(savedSlug)
          setEndpoint(existingEndpoint)
          setLoading(false)
          return
        } catch (error) {
          // Endpoint doesn't exist anymore, clear it and create a new one
          localStorage.removeItem(STORAGE_KEY)
        }
      }

      // No saved endpoint, create a new one
      // The createEndpoint function will ensure CSRF token is set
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
    toast.success('Webhook URL copied to clipboard!')
  }

  function handleViewDetails() {
    if (!endpoint) return
    router.push(`/endpoint/${endpoint.slug}`)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Creating your webhook endpoint...</p>
        </div>
      </div>
    )
  }

  if (!endpoint) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <p className="text-gray-600 mb-4">Failed to create endpoint</p>
          <button
            onClick={handleCreateNew}
            disabled={creating}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {creating ? 'Creating...' : 'Try Again'}
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">FlowHook</h1>
            <p className="text-gray-600">
              Capture, inspect, and test webhooks in real-time
            </p>
          </div>
          <div className="flex items-center gap-4">
            <a
              href="/api-docs"
              className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900"
            >
              API Docs
            </a>
            {isAuthenticated && user ? (
              <>
                <a
                  href="/settings"
                  className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900 flex items-center gap-1"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  Settings
                </a>
                <span className="text-sm text-gray-600">{user.email}</span>
                <button
                  onClick={logout}
                  className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <a
                  href="/login"
                  className="px-4 py-2 text-sm text-gray-600 hover:text-gray-900"
                >
                  Login
                </a>
                <a
                  href="/register"
                  className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Sign Up
                </a>
              </>
            )}
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-2xl p-8 mb-8 animate-slide-up border border-gray-100">
          <div className="mb-6">
            <label className="text-sm font-semibold text-gray-700 block mb-3 flex items-center gap-2">
              <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
              </svg>
              Your Unique Webhook URL
            </label>
            <div className="flex gap-3">
              <input
                type="text"
                value={getEndpointURL(endpoint.slug)}
                readOnly
                className="flex-1 px-5 py-3.5 bg-gradient-to-r from-gray-50 to-blue-50 border-2 border-gray-200 rounded-xl font-mono text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
              />
              <button
                onClick={handleCopyURL}
                className="px-6 py-3.5 bg-gradient-to-r from-blue-600 to-indigo-600 text-white rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg hover:shadow-xl font-medium flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                Copy
              </button>
            </div>
          </div>

          <div className="flex gap-4">
            <button
              onClick={handleViewDetails}
              className="flex-1 px-6 py-3.5 bg-gradient-to-r from-gray-100 to-gray-50 text-gray-700 rounded-xl hover:from-gray-200 hover:to-gray-100 transition-all font-semibold shadow-md hover:shadow-lg flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
              </svg>
              View Requests & Details
            </button>
            <button
              onClick={handleCreateNew}
              disabled={creating}
              className="px-6 py-3.5 bg-gray-100 text-gray-700 rounded-xl hover:bg-gray-200 transition-all disabled:opacity-50 font-medium flex items-center gap-2"
            >
              {creating ? (
                <>
                  <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  Creating...
                </>
              ) : (
                <>
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  New URL
                </>
              )}
            </button>
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-6 mb-8">
          <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-200 rounded-2xl p-6 shadow-lg animate-fade-in">
            <h3 className="font-bold text-blue-900 mb-4 flex items-center gap-2 text-lg">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              How to use
            </h3>
            <ol className="space-y-3 text-blue-800 text-sm">
              <li className="flex items-start gap-2">
                <span className="font-bold text-blue-600">1.</span>
                <span>Copy your webhook URL above</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-blue-600">2.</span>
                <span>Use it as the endpoint in your webhook configuration</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-blue-600">3.</span>
                <span>Send a test request using curl, Postman, or your application</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="font-bold text-blue-600">4.</span>
                <span>Click "View Requests & Details" to see incoming requests in real-time</span>
              </li>
            </ol>
          </div>

          <div className="bg-white rounded-2xl shadow-xl p-6 border border-gray-100 animate-slide-up">
            <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2 text-lg">
              <svg className="w-6 h-6 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
              </svg>
              Quick Test
            </h3>
            <p className="text-sm text-gray-600 mb-4">
              Try sending a test webhook with this command:
            </p>
            <div className="bg-gradient-to-br from-gray-900 to-gray-800 text-gray-100 p-4 rounded-xl font-mono text-xs sm:text-sm overflow-x-auto shadow-inner">
              <code className="block whitespace-pre">
{`curl -X POST ${getEndpointURL(endpoint.slug)} \\
  -H "Content-Type: application/json" \\
  -d '{"test": "Hello FlowHook!"}'`}
              </code>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
