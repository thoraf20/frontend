'use client'

import { useState, useEffect } from 'react'
import { useToast } from '@/components/ui/toast'
import { getAPIKeys, createAPIKey, deleteAPIKey, type APIKey, type CreateAPIKeyResponse } from '@/lib/api'
import Button from '@/components/ui/button'
import Card from '@/components/ui/card'
import Badge from '@/components/ui/badge'

export default function APIKeys() {
  const toast = useToast()
  const [keys, setKeys] = useState<APIKey[]>([])
  const [loading, setLoading] = useState(true)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [newKeyName, setNewKeyName] = useState('')
  const [newKeyResponse, setNewKeyResponse] = useState<CreateAPIKeyResponse | null>(null)

  useEffect(() => {
    loadKeys()
  }, [])

  async function loadKeys() {
    try {
      setLoading(true)
      const data = await getAPIKeys()
      setKeys(data)
    } catch (error: any) {
      toast.error(`Failed to load API keys: ${error.message}`)
    } finally {
      setLoading(false)
    }
  }

  async function handleCreate() {
    if (!newKeyName.trim()) {
      toast.error('Name is required')
      return
    }

    try {
      const response = await createAPIKey({ name: newKeyName.trim() })
      setNewKeyResponse(response)
      setNewKeyName('')
      await loadKeys()
      toast.success('API key created successfully!')
    } catch (error: any) {
      toast.error(`Failed to create API key: ${error.message}`)
    }
  }

  async function handleDelete(keyId: string) {
    if (!confirm('Are you sure you want to delete this API key? This action cannot be undone.')) {
      return
    }

    try {
      await deleteAPIKey(keyId)
      await loadKeys()
      toast.success('API key deleted successfully')
    } catch (error: any) {
      toast.error(`Failed to delete API key: ${error.message}`)
    }
  }

  function copyKey(key: string) {
    navigator.clipboard.writeText(key)
    toast.success('API key copied to clipboard!')
  }

  if (loading) {
    return (
      <div className="p-8 text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
        <p className="mt-4 text-gray-500">Loading API keys...</p>
      </div>
    )
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">API Keys</h2>
          <p className="text-sm text-gray-600 mt-1">
            Manage API keys for programmatic access to FlowHook
          </p>
        </div>
        <Button
          onClick={() => setShowCreateDialog(true)}
          variant="primary"
        >
          <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
          </svg>
          Create API Key
        </Button>
      </div>

      {newKeyResponse && (
        <Card variant="elevated" className="mb-6 bg-gradient-to-r from-green-50 to-emerald-50 border-green-200">
          <div className="p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold text-green-900 mb-2">API Key Created!</h3>
                <p className="text-sm text-green-700 mb-4">
                  <strong>Important:</strong> This is the only time you'll be able to see the full API key.
                  Make sure to copy it now and store it securely.
                </p>
              </div>
              <button
                onClick={() => setNewKeyResponse(null)}
                className="text-green-600 hover:text-green-800"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="bg-white rounded-lg p-4 mb-4 border-2 border-green-300">
              <div className="flex items-center justify-between">
                <code className="text-sm font-mono text-gray-900 break-all">{newKeyResponse.key}</code>
                <Button
                  onClick={() => copyKey(newKeyResponse.key)}
                  variant="outline"
                  size="sm"
                  className="ml-4 shrink-0"
                >
                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                  </svg>
                  Copy
                </Button>
              </div>
            </div>
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <p className="text-xs text-yellow-800">
                <strong>Usage:</strong> Include this key in the <code className="bg-yellow-100 px-1 rounded">Authorization: Bearer {newKeyResponse.key}</code> header
                or use the <code className="bg-yellow-100 px-1 rounded">X-API-Key</code> header.
              </p>
            </div>
          </div>
        </Card>
      )}

      {showCreateDialog && (
        <Card variant="elevated" className="mb-6">
          <div className="p-6">
            <h3 className="text-lg font-semibold mb-4">Create New API Key</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Key Name
                </label>
                <input
                  type="text"
                  value={newKeyName}
                  onChange={(e) => setNewKeyName(e.target.value)}
                  placeholder="e.g., Production API Key"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      handleCreate()
                    }
                  }}
                />
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={handleCreate}
                  variant="primary"
                  disabled={!newKeyName.trim()}
                >
                  Create Key
                </Button>
                <Button
                  onClick={() => {
                    setShowCreateDialog(false)
                    setNewKeyName('')
                  }}
                  variant="ghost"
                >
                  Cancel
                </Button>
              </div>
            </div>
          </div>
        </Card>
      )}

      {keys?.length === 0 ? (
        <Card variant="outlined" className="p-12 text-center">
          <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" />
          </svg>
          <p className="text-gray-600 font-medium mb-2">No API keys yet</p>
          <p className="text-sm text-gray-400 mb-4">Create an API key to enable programmatic access</p>
          <Button
            onClick={() => setShowCreateDialog(true)}
            variant="primary"
          >
            Create Your First API Key
          </Button>
        </Card>
      ) : (
        <div className="space-y-4">
          {keys?.map((key) => (
            <Card key={key.id} variant="elevated" className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-3 mb-2">
                    <h3 className="font-semibold text-gray-900">{key.name}</h3>
                    <Badge variant="info" size="sm">{key.key_prefix}...</Badge>
                    {key.expires_at && new Date(key.expires_at) < new Date() && (
                      <Badge variant="error" size="sm">Expired</Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-4 text-sm text-gray-500">
                    <span>Created: {new Date(key.created_at).toLocaleDateString()}</span>
                    {key.last_used_at && (
                      <span>Last used: {new Date(key.last_used_at).toLocaleDateString()}</span>
                    )}
                    {key.expires_at && (
                      <span>Expires: {new Date(key.expires_at).toLocaleDateString()}</span>
                    )}
                  </div>
                </div>
                <Button
                  onClick={() => handleDelete(key.id)}
                  variant="danger"
                  size="sm"
                >
                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                  </svg>
                  Delete
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

