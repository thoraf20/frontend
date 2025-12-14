'use client'

import { useState } from 'react'

export default function APIDocsPage() {
  const [activeTab, setActiveTab] = useState<'overview' | 'endpoints' | 'authentication' | 'examples'>('overview')

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">API Documentation</h1>

        <div className="flex border-b border-gray-200 mb-6">
          <button
            onClick={() => setActiveTab('overview')}
            className={`px-4 py-2 font-medium ${
              activeTab === 'overview'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Overview
          </button>
          <button
            onClick={() => setActiveTab('endpoints')}
            className={`px-4 py-2 font-medium ${
              activeTab === 'endpoints'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Endpoints
          </button>
          <button
            onClick={() => setActiveTab('authentication')}
            className={`px-4 py-2 font-medium ${
              activeTab === 'authentication'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Authentication
          </button>
          <button
            onClick={() => setActiveTab('examples')}
            className={`px-4 py-2 font-medium ${
              activeTab === 'examples'
                ? 'border-b-2 border-blue-600 text-blue-600'
                : 'text-gray-600 hover:text-gray-900'
            }`}
          >
            Examples
          </button>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-semibold mb-4">API Overview</h2>
                <p className="text-gray-700 mb-4">
                  The FlowHook API provides a RESTful interface for managing webhook endpoints,
                  inspecting requests, and configuring advanced features like forwarding and transformations.
                </p>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                  <p className="text-sm text-blue-800">
                    <strong>Base URL:</strong> {process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}
                  </p>
                  <p className="text-sm text-blue-800 mt-2">
                    <strong>API Version:</strong> v1
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-xl font-semibold mb-3">Features</h3>
                <ul className="list-disc list-inside space-y-2 text-gray-700">
                  <li>Create and manage webhook endpoints</li>
                  <li>Capture and inspect incoming webhooks in real-time</li>
                  <li>Replay requests to any URL with modifications</li>
                  <li>Configure auto-forwarding with retry logic</li>
                  <li>Transform requests/responses using JSONata, JQ, or JavaScript</li>
                  <li>View analytics and delivery statistics</li>
                  <li>Export requests in multiple formats (cURL, JSON, HTTPie, HAR)</li>
                </ul>
              </div>

              <div>
                <h3 className="text-xl font-semibold mb-3">Response Format</h3>
                <p className="text-gray-700 mb-2">
                  All API responses are in JSON format. Error responses follow this structure:
                </p>
                <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg text-sm overflow-x-auto">
{`{
  "error": "Error message",
  "code": "ERROR_CODE"
}`}
                </pre>
              </div>
            </div>
          )}

          {activeTab === 'endpoints' && (
            <div className="space-y-8">
              <div>
                <h2 className="text-2xl font-semibold mb-4">API Endpoints</h2>

                <div className="space-y-6">
                  <div className="border-l-4 border-blue-500 pl-4">
                    <h3 className="font-semibold text-lg mb-2">POST /api/v1/endpoints</h3>
                    <p className="text-gray-700 mb-2">Create a new webhook endpoint</p>
                    <pre className="bg-gray-900 text-gray-100 p-3 rounded text-sm overflow-x-auto">
{`curl -X POST ${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/api/v1/endpoints \\
  -H "Content-Type: application/json" \\
  -d '{"name": "My Endpoint"}'`}
                    </pre>
                  </div>

                  <div className="border-l-4 border-green-500 pl-4">
                    <h3 className="font-semibold text-lg mb-2">GET /api/v1/endpoints/:slug/requests</h3>
                    <p className="text-gray-700 mb-2">List requests for an endpoint</p>
                    <pre className="bg-gray-900 text-gray-100 p-3 rounded text-sm overflow-x-auto">
{`curl ${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/api/v1/endpoints/{slug}/requests?limit=25&offset=0`}
                    </pre>
                  </div>

                  <div className="border-l-4 border-purple-500 pl-4">
                    <h3 className="font-semibold text-lg mb-2">POST /api/v1/requests/:id/replay</h3>
                    <p className="text-gray-700 mb-2">Replay a request to a new URL</p>
                    <pre className="bg-gray-900 text-gray-100 p-3 rounded text-sm overflow-x-auto">
{`curl -X POST ${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/api/v1/requests/{id}/replay \\
  -H "Content-Type: application/json" \\
  -d '{
    "target_url": "https://example.com/webhook",
    "method": "POST",
    "headers": {"Authorization": "Bearer token"}
  }'`}
                    </pre>
                  </div>

                  <div className="border-l-4 border-orange-500 pl-4">
                    <h3 className="font-semibold text-lg mb-2">POST /api/v1/endpoints/:slug/forwarding-rules</h3>
                    <p className="text-gray-700 mb-2">Create a forwarding rule</p>
                    <pre className="bg-gray-900 text-gray-100 p-3 rounded text-sm overflow-x-auto">
{`curl -X POST ${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/api/v1/endpoints/{slug}/forwarding-rules \\
  -H "Content-Type: application/json" \\
  -d '{
    "target_url": "https://example.com/webhook",
    "max_retries": 3,
    "enabled": true
  }'`}
                    </pre>
                  </div>

                  <div className="border-l-4 border-red-500 pl-4">
                    <h3 className="font-semibold text-lg mb-2">GET /api/v1/endpoints/:slug/analytics</h3>
                    <p className="text-gray-700 mb-2">Get analytics data</p>
                    <pre className="bg-gray-900 text-gray-100 p-3 rounded text-sm overflow-x-auto">
{`curl ${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/api/v1/endpoints/{slug}/analytics?hours=24`}
                    </pre>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'authentication' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-semibold mb-4">Authentication</h2>
                <p className="text-gray-700 mb-4">
                  FlowHook supports user authentication using bearer tokens. Authentication is optional
                  for basic webhook capture, but required for managing endpoints and accessing advanced features.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-semibold mb-3">Register</h3>
                <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg text-sm overflow-x-auto mb-4">
{`curl -X POST ${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/api/v1/auth/register \\
  -H "Content-Type: application/json" \\
  -d '{
    "email": "user@example.com",
    "password": "securepassword",
    "name": "John Doe"
  }'`}
                </pre>
                <p className="text-sm text-gray-600">
                  Returns a token that should be included in subsequent requests.
                </p>
              </div>

              <div>
                <h3 className="text-xl font-semibold mb-3">Login</h3>
                <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg text-sm overflow-x-auto mb-4">
{`curl -X POST ${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/api/v1/auth/login \\
  -H "Content-Type: application/json" \\
  -d '{
    "email": "user@example.com",
    "password": "securepassword"
  }'`}
                </pre>
              </div>

              <div>
                <h3 className="text-xl font-semibold mb-3">Using the Token</h3>
                <p className="text-gray-700 mb-2">
                  Include the token in the Authorization header:
                </p>
                <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg text-sm overflow-x-auto">
{`curl ${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/api/v1/endpoints \\
  -H "Authorization: Bearer YOUR_TOKEN_HERE"`}
                </pre>
              </div>
            </div>
          )}

          {activeTab === 'examples' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-semibold mb-4">Code Examples</h2>

                <div className="space-y-6">
                  <div>
                    <h3 className="text-xl font-semibold mb-3">JavaScript/TypeScript</h3>
                    <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg text-sm overflow-x-auto">
{`const API_BASE = 'http://localhost:8080';

// Create endpoint
const endpoint = await fetch(\`\${API_BASE}/api/v1/endpoints\`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ name: 'My Endpoint' })
}).then(r => r.json());

// Get requests
const requests = await fetch(
  \`\${API_BASE}/api/v1/endpoints/\${endpoint.slug}/requests\`
).then(r => r.json());

// Replay request
await fetch(\`\${API_BASE}/api/v1/requests/\${requestId}/replay\`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    target_url: 'https://example.com/webhook',
    method: 'POST'
  })
});`}
                    </pre>
                  </div>

                  <div>
                    <h3 className="text-xl font-semibold mb-3">Python</h3>
                    <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg text-sm overflow-x-auto">
{`import requests

API_BASE = 'http://localhost:8080'

# Create endpoint
endpoint = requests.post(
    f'{API_BASE}/api/v1/endpoints',
    json={'name': 'My Endpoint'}
).json()

# Get requests
requests_data = requests.get(
    f'{API_BASE}/api/v1/endpoints/{endpoint["slug"]}/requests'
).json()

# Replay request
requests.post(
    f'{API_BASE}/api/v1/requests/{request_id}/replay',
    json={
        'target_url': 'https://example.com/webhook',
        'method': 'POST'
    }
)`}
                    </pre>
                  </div>

                  <div>
                    <h3 className="text-xl font-semibold mb-3">Go</h3>
                    <pre className="bg-gray-900 text-gray-100 p-4 rounded-lg text-sm overflow-x-auto">
{`package main

import (
    "bytes"
    "encoding/json"
    "net/http"
)

func main() {
    apiBase := "http://localhost:8080"
    
    // Create endpoint
    data, _ := json.Marshal(map[string]string{"name": "My Endpoint"})
    resp, _ := http.Post(apiBase+"/api/v1/endpoints", 
        "application/json", bytes.NewBuffer(data))
    
    var endpoint map[string]interface{}
    json.NewDecoder(resp.Body).Decode(&endpoint)
    
    // Get requests
    resp, _ = http.Get(apiBase + "/api/v1/endpoints/" + 
        endpoint["slug"].(string) + "/requests")
}`}
                    </pre>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <p className="text-sm text-blue-800">
            <strong>OpenAPI Specification:</strong> Download the full OpenAPI 3.0 specification{' '}
            <a
              href="/api/openapi.yaml"
              className="underline hover:text-blue-900"
              target="_blank"
              rel="noopener noreferrer"
            >
              here
            </a>
            {' '}or view it in{' '}
            <a
              href={`https://editor.swagger.io/?url=${encodeURIComponent(
                `${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/api/openapi.yaml`
              )}`}
              className="underline hover:text-blue-900"
              target="_blank"
              rel="noopener noreferrer"
            >
              Swagger Editor
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}

