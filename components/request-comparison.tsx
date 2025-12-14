'use client'

import { useState } from 'react'
import { type RequestDetail } from '@/lib/api'

interface RequestComparisonProps {
  request1: RequestDetail
  request2: RequestDetail
  onClose: () => void
}

export default function RequestComparison({ request1, request2, onClose }: RequestComparisonProps) {
  const [activeTab, setActiveTab] = useState<'headers' | 'body' | 'query'>('headers')

  function compareHeaders() {
    const headers1 = request1.headers || {}
    const headers2 = request2.headers || {}
    const allKeys = new Set([...Object.keys(headers1), ...Object.keys(headers2)])

    const differences: Array<{
      key: string
      value1: any
      value2: any
      status: 'same' | 'different' | 'only1' | 'only2'
    }> = []

    for (const key of allKeys) {
      const val1 = headers1[key]
      const val2 = headers2[key]

      if (val1 === undefined) {
        differences.push({ key, value1: null, value2: val2, status: 'only2' })
      } else if (val2 === undefined) {
        differences.push({ key, value1: val1, value2: null, status: 'only1' })
      } else if (JSON.stringify(val1) === JSON.stringify(val2)) {
        differences.push({ key, value1: val1, value2: val2, status: 'same' })
      } else {
        differences.push({ key, value1: val1, value2: val2, status: 'different' })
      }
    }

    return differences
  }

  function compareQuery() {
    const query1 = request1.query_params || {}
    const query2 = request2.query_params || {}
    const allKeys = new Set([...Object.keys(query1), ...Object.keys(query2)])

    const differences: Array<{
      key: string
      value1: any
      value2: any
      status: 'same' | 'different' | 'only1' | 'only2'
    }> = []

    for (const key of allKeys) {
      const val1 = query1[key]
      const val2 = query2[key]

      if (val1 === undefined) {
        differences.push({ key, value1: null, value2: val2, status: 'only2' })
      } else if (val2 === undefined) {
        differences.push({ key, value1: val1, value2: null, status: 'only1' })
      } else if (JSON.stringify(val1) === JSON.stringify(val2)) {
        differences.push({ key, value1: val1, value2: val2, status: 'same' })
      } else {
        differences.push({ key, value1: val1, value2: val2, status: 'different' })
      }
    }

    return differences
  }

  function compareBody() {
    const body1 = request1.body || ''
    const body2 = request2.body || ''

    if (body1 === body2) {
      return { same: true, diff: null }
    }

    // Simple diff - highlight different lines
    const lines1 = body1.split('\n')
    const lines2 = body2.split('\n')
    const maxLines = Math.max(lines1.length, lines2.length)

    const diff: Array<{ line1: string; line2: string; status: 'same' | 'different' | 'only1' | 'only2' }> = []

    for (let i = 0; i < maxLines; i++) {
      const line1 = lines1[i] || ''
      const line2 = lines2[i] || ''

      if (line1 === line2) {
        diff.push({ line1, line2, status: 'same' })
      } else if (!line1) {
        diff.push({ line1: '', line2, status: 'only2' })
      } else if (!line2) {
        diff.push({ line1, line2: '', status: 'only1' })
      } else {
        diff.push({ line1, line2, status: 'different' })
      }
    }

    return { same: false, diff }
  }

  const headerDiffs = compareHeaders()
  const queryDiffs = compareQuery()
  const bodyComparison = compareBody()

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-7xl w-full max-h-[90vh] overflow-hidden flex flex-col">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Compare Requests</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700"
          >
            ✕
          </button>
        </div>

        <div className="flex border-b border-gray-200">
          <button
            onClick={() => setActiveTab('headers')}
            className={`px-4 py-2 font-medium ${
              activeTab === 'headers'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Headers
          </button>
          <button
            onClick={() => setActiveTab('query')}
            className={`px-4 py-2 font-medium ${
              activeTab === 'query'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Query Params
          </button>
          <button
            onClick={() => setActiveTab('body')}
            className={`px-4 py-2 font-medium ${
              activeTab === 'body'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Body
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {activeTab === 'headers' && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h3 className="font-semibold mb-2">Request 1</h3>
                <div className="space-y-2">
                  {headerDiffs.map((diff) => (
                    <div
                      key={diff.key}
                      className={`p-2 rounded ${
                        diff.status === 'different' || diff.status === 'only1'
                          ? 'bg-yellow-50 border border-yellow-200'
                          : 'bg-gray-50'
                      }`}
                    >
                      <div className="font-mono text-sm">
                        <span className="font-semibold">{diff.key}:</span>{' '}
                        {JSON.stringify(diff.value1)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="font-semibold mb-2">Request 2</h3>
                <div className="space-y-2">
                  {headerDiffs.map((diff) => (
                    <div
                      key={diff.key}
                      className={`p-2 rounded ${
                        diff.status === 'different' || diff.status === 'only2'
                          ? 'bg-yellow-50 border border-yellow-200'
                          : 'bg-gray-50'
                      }`}
                    >
                      <div className="font-mono text-sm">
                        <span className="font-semibold">{diff.key}:</span>{' '}
                        {JSON.stringify(diff.value2)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'query' && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h3 className="font-semibold mb-2">Request 1</h3>
                <div className="space-y-2">
                  {queryDiffs.map((diff) => (
                    <div
                      key={diff.key}
                      className={`p-2 rounded ${
                        diff.status === 'different' || diff.status === 'only1'
                          ? 'bg-yellow-50 border border-yellow-200'
                          : 'bg-gray-50'
                      }`}
                    >
                      <div className="font-mono text-sm">
                        <span className="font-semibold">{diff.key}:</span>{' '}
                        {JSON.stringify(diff.value1)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="font-semibold mb-2">Request 2</h3>
                <div className="space-y-2">
                  {queryDiffs.map((diff) => (
                    <div
                      key={diff.key}
                      className={`p-2 rounded ${
                        diff.status === 'different' || diff.status === 'only2'
                          ? 'bg-yellow-50 border border-yellow-200'
                          : 'bg-gray-50'
                      }`}
                    >
                      <div className="font-mono text-sm">
                        <span className="font-semibold">{diff.key}:</span>{' '}
                        {JSON.stringify(diff.value2)}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'body' && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <h3 className="font-semibold mb-2">Request 1</h3>
                <pre className="bg-gray-50 p-4 rounded text-xs overflow-x-auto">
                  {bodyComparison.same ? (
                    <span className="text-green-600">✓ Bodies are identical</span>
                  ) : (
                    bodyComparison.diff?.map((line, idx) => (
                      <div
                        key={idx}
                        className={
                          line.status === 'different' || line.status === 'only1'
                            ? 'bg-yellow-100'
                            : ''
                        }
                      >
                        {line.line1}
                      </div>
                    ))
                  )}
                </pre>
              </div>
              <div>
                <h3 className="font-semibold mb-2">Request 2</h3>
                <pre className="bg-gray-50 p-4 rounded text-xs overflow-x-auto">
                  {bodyComparison.same ? (
                    <span className="text-green-600">✓ Bodies are identical</span>
                  ) : (
                    bodyComparison.diff?.map((line, idx) => (
                      <div
                        key={idx}
                        className={
                          line.status === 'different' || line.status === 'only2'
                            ? 'bg-yellow-100'
                            : ''
                        }
                      >
                        {line.line2}
                      </div>
                    ))
                  )}
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

