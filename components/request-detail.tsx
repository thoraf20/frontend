'use client'

import { useState, useEffect } from 'react'
import { useToast } from '@/components/ui/toast'
import { type RequestDetail, replayRequest, getReplays, getForwardAttempts, type Replay, type ForwardAttempt, type CreateReplayRequest } from '@/lib/api'

interface RequestDetailViewProps {
  request: RequestDetail
  onClose: () => void
  onCompare?: (request: RequestDetail) => void
}

type Tab = 'headers' | 'query' | 'body' | 'raw'

export default function RequestDetailView({
  request,
  onClose,
  onCompare,
}: RequestDetailViewProps) {
  const [activeTab, setActiveTab] = useState<Tab>('headers')
  const toast = useToast()
  function formatJSON(obj: any): string {
    try {
      return JSON.stringify(obj, null, 2)
    } catch {
      return String(obj)
    }
  }

  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text)
    toast.success('Copied to clipboard!')
  }

  function generateCurl(): string {
    const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'
    const url = `${apiBase}/e/${request.endpoint_id}${request.path || ''}`
    let curl = `curl -X ${request.method} "${url}"`

    // Add headers
    Object.entries(request.headers).forEach(([key, value]) => {
      if (Array.isArray(value)) {
        value.forEach((v) => {
          curl += ` \\\n  -H "${key}: ${v}"`
        })
      } else {
        curl += ` \\\n  -H "${key}: ${value}"`
      }
    })

    // Add body
    if (request.body) {
      curl += ` \\\n  -d '${request.body.replace(/'/g, "'\\''")}'`
    }

    return curl
  }

  const [showReplayDialog, setShowReplayDialog] = useState(false)
  const [replayLoading, setReplayLoading] = useState(false)
  const [replayTargetURL, setReplayTargetURL] = useState('')
  const [replayMethod, setReplayMethod] = useState(request.method)
  const [replayHeaders, setReplayHeaders] = useState(JSON.stringify(request.headers, null, 2))
  const [replayBody, setReplayBody] = useState(request.body || '')
  const [replayStatus, setReplayStatus] = useState<string | null>(null)
  const [replays, setReplays] = useState<Replay[]>([])
  const [loadingReplays, setLoadingReplays] = useState(false)
  const [showReplayHistory, setShowReplayHistory] = useState(false)
  const [selectedReplay, setSelectedReplay] = useState<Replay | null>(null)
  const [forwardAttempts, setForwardAttempts] = useState<ForwardAttempt[]>([])
  const [loadingForwardAttempts, setLoadingForwardAttempts] = useState(false)
  const [showForwardHistory, setShowForwardHistory] = useState(false)

  useEffect(() => {
    if (showReplayHistory) {
      loadReplays()
    }
  }, [showReplayHistory, request.id])

  useEffect(() => {
    if (showForwardHistory) {
      loadForwardAttempts()
    }
  }, [showForwardHistory, request.id])

  async function loadReplays() {
    setLoadingReplays(true)
    try {
      const data = await getReplays(request.id)
      setReplays(data)
    } catch (error) {
      toast.error('Failed to load replays')
    } finally {
      setLoadingReplays(false)
    }
  }

  async function handleReplay() {
    if (!replayTargetURL.trim()) {
      toast.error('Please enter a target URL')
      return
    }

    // Validate JSON headers
    let parsedHeaders: Record<string, any> | undefined
    if (replayHeaders.trim()) {
      try {
        parsedHeaders = JSON.parse(replayHeaders)
      } catch (error) {
        toast.error('Invalid JSON in headers field')
        return
      }
    }

    setReplayLoading(true)
    setReplayStatus(null)

    try {
      const replayReq: CreateReplayRequest = {
        target_url: replayTargetURL.trim(),
        method: replayMethod !== request.method ? replayMethod : undefined,
        headers: parsedHeaders,
        body: replayBody !== request.body ? replayBody : undefined,
      }

      const result = await replayRequest(request.id, replayReq)
      setReplayStatus(`Replay initiated! Status: ${result.status}`)
      
      // Refresh replay history
      if (showReplayHistory) {
        setTimeout(() => loadReplays(), 1000)
      }
      
      // Clear form after a delay
      setTimeout(() => {
        setReplayTargetURL('')
        setReplayMethod(request.method)
        setReplayHeaders(JSON.stringify(request.headers, null, 2))
        setReplayBody(request.body || '')
        setReplayStatus(null)
      }, 3000)
    } catch (error: any) {
      setReplayStatus(`Error: ${error.message}`)
    } finally {
      setReplayLoading(false)
    }
  }

  async function loadForwardAttempts() {
    setLoadingForwardAttempts(true)
    try {
      const data = await getForwardAttempts(request.id)
      setForwardAttempts(data)
    } catch (error) {
      toast.error('Failed to load forward attempts')
    } finally {
      setLoadingForwardAttempts(false)
    }
  }

  async function handleRetry(replay: Replay) {
    setReplayTargetURL(replay.target_url)
    setReplayMethod(replay.method)
    setReplayHeaders(JSON.stringify(replay.headers, null, 2))
    setReplayBody(replay.body || '')
    setShowReplayDialog(true)
    setShowReplayHistory(false)
  }

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Request Details</h2>
        <div className="flex gap-2">
          <button
            onClick={() => setShowReplayDialog(true)}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
          >
            Replay
          </button>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            ✕
          </button>
        </div>
      </div>

      {showReplayDialog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
            <h3 className="text-lg font-semibold mb-4">Replay Request</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Target URL *
                </label>
                <input
                  type="url"
                  value={replayTargetURL}
                  onChange={(e) => setReplayTargetURL(e.target.value)}
                  placeholder="https://example.com/webhook"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Method
                </label>
                <select
                  value={replayMethod}
                  onChange={(e) => setReplayMethod(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="GET">GET</option>
                  <option value="POST">POST</option>
                  <option value="PUT">PUT</option>
                  <option value="PATCH">PATCH</option>
                  <option value="DELETE">DELETE</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Headers (JSON)
                </label>
                <textarea
                  value={replayHeaders}
                  onChange={(e) => setReplayHeaders(e.target.value)}
                  placeholder='{"Content-Type": "application/json", "Authorization": "Bearer token"}'
                  rows={4}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                />
                <p className="text-xs text-gray-500 mt-1">Leave empty to use original headers</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Body
                </label>
                <textarea
                  value={replayBody}
                  onChange={(e) => setReplayBody(e.target.value)}
                  placeholder="Request body"
                  rows={6}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono text-sm"
                />
                <p className="text-xs text-gray-500 mt-1">Leave empty to use original body</p>
              </div>

              {replayStatus && (
                <div className={`p-3 rounded-lg text-sm ${
                  replayStatus.includes('Error') 
                    ? 'bg-red-50 text-red-800' 
                    : 'bg-green-50 text-green-800'
                }`}>
                  {replayStatus}
                </div>
              )}

              <div className="flex gap-2">
                <button
                  onClick={handleReplay}
                  disabled={replayLoading || !replayTargetURL.trim()}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {replayLoading ? 'Replaying...' : 'Send Replay'}
                </button>
                <button
                  onClick={() => {
                    setShowReplayDialog(false)
                    setReplayStatus(null)
                  }}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="flex border-b border-gray-200">
        {(['headers', 'query', 'body', 'raw'] as Tab[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 text-sm font-medium capitalize ${
              activeTab === tab
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            {tab}
          </button>
        ))}
        <div className="ml-auto flex gap-2">
          <button
            onClick={() => {
              setShowForwardHistory(!showForwardHistory)
              setShowReplayHistory(false)
              if (!showForwardHistory) {
                loadForwardAttempts()
              }
            }}
            className={`px-4 py-2 text-sm font-medium ${
              showForwardHistory
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Forward History ({forwardAttempts?.length})
          </button>
          <button
            onClick={() => {
              setShowReplayHistory(!showReplayHistory)
              setShowForwardHistory(false)
              if (!showReplayHistory) {
                loadReplays()
              }
            }}
            className={`px-4 py-2 text-sm font-medium ${
              showReplayHistory
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Replay History ({replays?.length})
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {showForwardHistory ? (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold">Forward Attempts</h3>
              <button
                onClick={() => setShowForwardHistory(false)}
                className="text-sm text-gray-600 hover:text-gray-900"
              >
                Close
              </button>
            </div>
            {loadingForwardAttempts ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-2 text-gray-500">Loading forward attempts...</p>
              </div>
            ) : forwardAttempts?.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No forward attempts yet. Configure forwarding rules to automatically forward requests.
              </div>
            ) : (
              <div className="space-y-4">
                {forwardAttempts?.map((attempt) => (
                  <div
                    key={attempt.id}
                    className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-1 text-xs font-semibold rounded ${
                          attempt.status === 'success'
                            ? 'bg-green-100 text-green-800'
                            : attempt.status === 'failed'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {attempt.status}
                        </span>
                        {attempt.response_status && (
                          <span className="px-2 py-1 bg-gray-100 text-gray-800 text-xs font-semibold rounded">
                            {attempt.response_status}
                          </span>
                        )}
                        <span className="text-xs text-gray-500">
                          Attempt #{attempt.attempt_number}
                        </span>
                        {attempt.duration_ms && (
                          <span className="text-xs text-gray-500">
                            {attempt.duration_ms}ms
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-gray-500">
                        {new Date(attempt.attempted_at).toLocaleString()}
                      </span>
                    </div>
                    {attempt.error_message && (
                      <p className="text-xs text-red-600 mt-2">{attempt.error_message}</p>
                    )}
                    {attempt.response_headers && Object.keys(attempt.response_headers).length > 0 && (
                      <details className="mt-2">
                        <summary className="text-xs text-gray-600 cursor-pointer">Response Headers</summary>
                        <pre className="bg-gray-50 p-2 rounded text-xs overflow-x-auto mt-1">
                          {JSON.stringify(attempt.response_headers, null, 2)}
                        </pre>
                      </details>
                    )}
                    {attempt.response_body && (
                      <details className="mt-2">
                        <summary className="text-xs text-gray-600 cursor-pointer">Response Body</summary>
                        <pre className="bg-gray-50 p-2 rounded text-xs overflow-x-auto mt-1 max-h-40">
                          {attempt.response_body}
                        </pre>
                      </details>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : showReplayHistory ? (
          <div>
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold">Replay History</h3>
              <button
                onClick={() => setShowReplayHistory(false)}
                className="text-sm text-gray-600 hover:text-gray-900"
              >
                Close
              </button>
            </div>
            {loadingReplays ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
                <p className="mt-2 text-gray-500">Loading replays...</p>
              </div>
            ) : replays?.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No replays yet. Click "Replay" to send this request to another URL.
              </div>
            ) : (
              <div className="space-y-4">
                {replays?.map((replay) => (
                  <div
                    key={replay.id}
                    className="border border-gray-200 rounded-lg p-4 hover:bg-gray-50 cursor-pointer"
                    onClick={() => setSelectedReplay(selectedReplay?.id === replay.id ? null : replay)}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-1 text-xs font-semibold rounded ${
                          replay.status === 'success'
                            ? 'bg-green-100 text-green-800'
                            : replay.status === 'failed'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {replay.status}
                        </span>
                        <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs font-semibold rounded">
                          {replay.method}
                        </span>
                        {replay.response_status && (
                          <span className="px-2 py-1 bg-gray-100 text-gray-800 text-xs font-semibold rounded">
                            {replay.response_status}
                          </span>
                        )}
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleRetry(replay)
                          }}
                          className="text-xs text-blue-600 hover:text-blue-700 px-2 py-1"
                        >
                          Retry
                        </button>
                        <span className="text-xs text-gray-500">
                          {new Date(replay.created_at).toLocaleString()}
                        </span>
                      </div>
                    </div>
                    <p className="text-sm font-mono text-gray-700 truncate">{replay.target_url}</p>
                    {replay.error_message && (
                      <p className="text-xs text-red-600 mt-2">{replay.error_message}</p>
                    )}
                    
                    {selectedReplay?.id === replay.id && (
                      <div className="mt-4 pt-4 border-t border-gray-200 space-y-3">
                        <div>
                          <p className="text-xs font-semibold text-gray-700 mb-1">Request Headers:</p>
                          <pre className="bg-gray-50 p-2 rounded text-xs overflow-x-auto">
                            {JSON.stringify(replay.headers, null, 2)}
                          </pre>
                        </div>
                        {replay.body && (
                          <div>
                            <p className="text-xs font-semibold text-gray-700 mb-1">Request Body:</p>
                            <pre className="bg-gray-50 p-2 rounded text-xs overflow-x-auto">
                              {replay.body}
                            </pre>
                          </div>
                        )}
                        {replay.response_status && (
                          <div>
                            <p className="text-xs font-semibold text-gray-700 mb-1">Response Status: {replay.response_status}</p>
                          </div>
                        )}
                        {replay.response_headers && Object.keys(replay.response_headers).length > 0 && (
                          <div>
                            <p className="text-xs font-semibold text-gray-700 mb-1">Response Headers:</p>
                            <pre className="bg-gray-50 p-2 rounded text-xs overflow-x-auto">
                              {JSON.stringify(replay.response_headers, null, 2)}
                            </pre>
                          </div>
                        )}
                        {replay.response_body && (
                          <div>
                            <p className="text-xs font-semibold text-gray-700 mb-1">Response Body:</p>
                            <pre className="bg-gray-50 p-2 rounded text-xs overflow-x-auto max-h-40">
                              {replay.response_body}
                            </pre>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : activeTab === 'headers' && (
          <div>
            <div className="flex justify-between items-center mb-2">
              <h3 className="font-semibold">Headers</h3>
              <button
                onClick={() => copyToClipboard(formatJSON(request.headers))}
                className="text-sm text-blue-600 hover:text-blue-700"
              >
                Copy
              </button>
            </div>
            <pre className="bg-gray-50 p-4 rounded-lg text-sm overflow-x-auto">
              {formatJSON(request.headers)}
            </pre>
          </div>
        )}

        {activeTab === 'query' && (
          <div>
            <div className="flex justify-between items-center mb-2">
              <h3 className="font-semibold">Query Parameters</h3>
              <button
                onClick={() => copyToClipboard(formatJSON(request.query_params))}
                className="text-sm text-blue-600 hover:text-blue-700"
              >
                Copy
              </button>
            </div>
            <pre className="bg-gray-50 p-4 rounded-lg text-sm overflow-x-auto">
              {formatJSON(request.query_params)}
            </pre>
          </div>
        )}

        {activeTab === 'body' && (
          <div>
            <div className="flex justify-between items-center mb-2">
              <h3 className="font-semibold">Body</h3>
              <button
                onClick={() => copyToClipboard(request.body || '')}
                className="text-sm text-blue-600 hover:text-blue-700"
              >
                Copy
              </button>
            </div>
            <pre className="bg-gray-50 p-4 rounded-lg text-sm overflow-x-auto">
              {request.body
                ? request.content_type?.includes('json')
                  ? formatJSON(JSON.parse(request.body))
                  : request.body
                : '(empty)'}
            </pre>
          </div>
        )}

        {activeTab === 'raw' && (
          <div>
            <div className="flex justify-between items-center mb-2">
              <h3 className="font-semibold">Raw Request</h3>
              <div className="flex gap-2">
                <select
                  onChange={(e) => {
                    const format = e.target.value
                    if (format === 'curl') {
                      copyToClipboard(generateCurl())
                    } else {
                      const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'
                      window.open(`${apiBase}/api/v1/requests/${request.id}/export?format=${format}`, '_blank')
                    }
                    e.target.value = 'export'
                  }}
                  className="text-sm border border-gray-300 rounded px-2 py-1"
                  defaultValue="export"
                >
                  <option value="export" disabled>Export as...</option>
                  <option value="curl">Copy cURL</option>
                  <option value="json">Download JSON</option>
                  <option value="httpie">Download HTTPie</option>
                  <option value="har">Download HAR</option>
                </select>
              </div>
            </div>
            <div className="space-y-4">
              <div>
                <p className="text-sm font-medium mb-1">Method:</p>
                <p className="font-mono text-sm">{request.method}</p>
              </div>
              <div>
                <p className="text-sm font-medium mb-1">Path:</p>
                <p className="font-mono text-sm">{request.path || '/'}</p>
              </div>
              <div>
                <p className="text-sm font-medium mb-1">cURL Command:</p>
                <pre className="bg-gray-50 p-4 rounded-lg text-sm overflow-x-auto">
                  {generateCurl()}
                </pre>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

