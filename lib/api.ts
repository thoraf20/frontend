const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'

// Helper function to get a cookie value by name
function getCookie(name: string): string | null {
  if (typeof window === 'undefined') return null
  const value = `; ${document.cookie}`
  const parts = value.split(`; ${name}=`)
  if (parts.length === 2) {
    return parts.pop()?.split(';').shift() || null
  }
  return null
}

function getAuthHeaders(includeCSRF = true): HeadersInit {
  const token = typeof window !== 'undefined' ? localStorage.getItem('auth_token') : null
  const headers: HeadersInit = { 'Content-Type': 'application/json' }
  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }
  // Include CSRF token for state-changing operations
  if (includeCSRF) {
    const csrfToken = getCookie('csrf_token')
    if (csrfToken) {
      headers['X-CSRF-Token'] = csrfToken
    }
  }
  return headers
}

// Helper to ensure all fetch requests include credentials
function apiFetch(url: string, options: RequestInit = {}): Promise<Response> {
  return fetch(url, {
    ...options,
    credentials: 'include', // Always include cookies for CSRF
  })
}

// Helper to ensure CSRF token is available before making state-changing requests
export async function ensureCSRFToken(): Promise<void> {
  // Check if we already have the CSRF token cookie
  const csrfToken = getCookie('csrf_token')
  if (csrfToken) {
    return // Already have the token
  }

  // Make a GET request to set the CSRF token cookie
  // The CSRF middleware sets the cookie on GET requests
  try {
    await apiFetch(`${API_BASE}/api/v1/endpoints`, {
      method: 'GET',
      headers: getAuthHeaders(false), // Don't include CSRF token in header for GET
    })
  } catch (error) {
    // Ignore errors - we just need the cookie to be set
    // The middleware sets the cookie even if the handler fails
  }
}

export interface Endpoint {
  id: string
  slug: string
  name?: string
  created_at: string
}

export interface Request {
  id: string
  endpoint_id: string
  method: string
  path?: string
  headers: Record<string, any>
  query_params: Record<string, any>
  ip?: string
  body_path?: string
  body_size: number
  content_type?: string
  received_at: string
}

export interface RequestDetail extends Request {
  body?: string
}

export interface RequestListResponse {
  requests: Request[]
  total: number
  limit: number
  offset: number
}

export async function createEndpoint(name?: string): Promise<Endpoint> {
  // Ensure CSRF token is available before making POST request
  await ensureCSRFToken()
  
  const response = await apiFetch(`${API_BASE}/api/v1/endpoints`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ name: name || '' }),
  })
  if (!response.ok) throw new Error('Failed to create endpoint')
  return response.json()
}

export async function getEndpoints(): Promise<Endpoint[]> {
  const response = await apiFetch(`${API_BASE}/api/v1/endpoints`, {
    headers: getAuthHeaders(),
  })
  if (!response.ok) throw new Error('Failed to fetch endpoints')
  return response.json()
}

export async function getEndpointBySlug(slug: string): Promise<Endpoint> {
  const response = await apiFetch(`${API_BASE}/api/v1/endpoints/${slug}`)
  if (!response.ok) throw new Error('Failed to fetch endpoint')
  return response.json()
}

export async function getRequests(
  slug: string,
  limit = 25,
  offset = 0,
  method?: string,
  search?: string,
  dateFrom?: string,
  dateTo?: string
): Promise<RequestListResponse> {
  const params = new URLSearchParams({
    limit: limit.toString(),
    offset: offset.toString(),
  })
  if (method) params.set('method', method)
  if (search) params.set('search', search)
  if (dateFrom) params.set('from', dateFrom)
  if (dateTo) params.set('to', dateTo)
  const response = await apiFetch(
    `${API_BASE}/api/v1/endpoints/${slug}/requests?${params}`
  )
  if (!response.ok) throw new Error('Failed to fetch requests')
  return response.json()
}

export async function getRequestDetail(id: string): Promise<RequestDetail> {
  const response = await apiFetch(`${API_BASE}/api/v1/requests/${id}`)
  if (!response.ok) throw new Error('Failed to fetch request')
  return response.json()
}

export function getEndpointURL(slug: string): string {
  return `${API_BASE}/e/${slug}`
}

export interface Replay {
  id: string
  request_id: string
  target_url: string
  method: string
  headers: Record<string, any>
  body?: string
  attempts: number
  status: 'pending' | 'success' | 'failed'
  response_status?: number
  response_headers?: Record<string, any>
  response_body?: string
  error_message?: string
  last_attempt_at?: string
  created_at: string
}

export interface CreateReplayRequest {
  target_url: string
  method?: string
  headers?: Record<string, any>
  body?: string
}

export interface CreateReplayResponse {
  replay_id: string
  status: string
}

export async function replayRequest(
  requestId: string,
  replayReq: CreateReplayRequest
): Promise<CreateReplayResponse> {
  const response = await apiFetch(`${API_BASE}/api/v1/requests/${requestId}/replay`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(replayReq),
  })
  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to replay request: ${error}`)
  }
  return response.json()
}

export async function getReplays(requestId: string): Promise<Replay[]> {
  const response = await apiFetch(`${API_BASE}/api/v1/requests/${requestId}/replays`)
  if (!response.ok) throw new Error('Failed to fetch replays')
  return response.json()
}

export interface ForwardingRule {
  id: string
  endpoint_id: string
  target_url: string
  method?: string
  headers: Record<string, any>
  enabled: boolean
  max_retries: number
  backoff_config: Record<string, any>
  condition_type?: string
  condition_config?: Record<string, any>
  created_at: string
  updated_at: string
}

export interface CreateForwardingRuleRequest {
  target_url: string
  method?: string
  headers?: Record<string, any>
  max_retries?: number
  backoff_config?: Record<string, any>
  condition_type?: string
  condition_config?: Record<string, any>
}

export interface ForwardAttempt {
  id: string
  request_id: string
  forwarding_rule_id: string
  attempt_number: number
  status: 'pending' | 'success' | 'failed'
  response_status?: number
  response_headers?: Record<string, any>
  response_body?: string
  error_message?: string
  duration_ms?: number
  attempted_at: string
}

export async function createForwardingRule(
  slug: string,
  rule: CreateForwardingRuleRequest
): Promise<ForwardingRule> {
  const response = await apiFetch(`${API_BASE}/api/v1/endpoints/${slug}/forwarding-rules`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(rule),
  })
  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to create forwarding rule: ${error}`)
  }
  return response.json()
}

export async function getForwardingRules(slug: string): Promise<ForwardingRule[]> {
  const response = await apiFetch(`${API_BASE}/api/v1/endpoints/${slug}/forwarding-rules`)
  if (!response.ok) throw new Error('Failed to fetch forwarding rules')
  return response.json()
}

export async function updateForwardingRule(
  ruleId: string,
  updates: Partial<CreateForwardingRuleRequest & { enabled?: boolean }>
): Promise<ForwardingRule> {
  const response = await apiFetch(`${API_BASE}/api/v1/forwarding-rules/${ruleId}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(updates),
  })
  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to update forwarding rule: ${error}`)
  }
  return response.json()
}

export async function deleteForwardingRule(ruleId: string): Promise<void> {
  const response = await apiFetch(`${API_BASE}/api/v1/forwarding-rules/${ruleId}`, {
    method: 'DELETE',
    headers: getAuthHeaders(false), // DELETE doesn't need Content-Type
  })
  if (!response.ok) throw new Error('Failed to delete forwarding rule')
}

export async function getForwardAttempts(requestId: string): Promise<ForwardAttempt[]> {
  const response = await apiFetch(`${API_BASE}/api/v1/requests/${requestId}/forward-attempts`)
  if (!response.ok) throw new Error('Failed to fetch forward attempts')
  return response.json()
}

export interface Transformation {
  id: string
  endpoint_id: string
  name: string
  language: 'jsonata' | 'jq' | 'javascript'
  script: string
  apply_to: 'request' | 'response' | 'both'
  enabled: boolean
  created_at: string
  updated_at: string
}

export interface CreateTransformationRequest {
  name: string
  language: 'jsonata' | 'jq' | 'javascript'
  script: string
  apply_to: 'request' | 'response' | 'both'
  enabled?: boolean
}

export async function createTransformation(
  slug: string,
  transform: CreateTransformationRequest
): Promise<Transformation> {
  const response = await apiFetch(`${API_BASE}/api/v1/endpoints/${slug}/transformations`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(transform),
  })
  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to create transformation: ${error}`)
  }
  return response.json()
}

export async function getTransformations(slug: string): Promise<Transformation[]> {
  const response = await apiFetch(`${API_BASE}/api/v1/endpoints/${slug}/transformations`)
  if (!response.ok) throw new Error('Failed to fetch transformations')
  return response.json()
}

export async function updateTransformation(
  transformId: string,
  updates: Partial<CreateTransformationRequest & { enabled?: boolean }>
): Promise<Transformation> {
  const response = await apiFetch(`${API_BASE}/api/v1/transformations/${transformId}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(updates),
  })
  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to update transformation: ${error}`)
  }
  return response.json()
}

export async function deleteTransformation(transformId: string): Promise<void> {
  const response = await apiFetch(`${API_BASE}/api/v1/transformations/${transformId}`, {
    method: 'DELETE',
    headers: getAuthHeaders(false), // DELETE doesn't need Content-Type
  })
  if (!response.ok) throw new Error('Failed to delete transformation')
}

export async function testTransformation(
  transformId: string,
  input: string
): Promise<{ output: string; note?: string }> {
  const response = await apiFetch(`${API_BASE}/api/v1/transformations/${transformId}/test`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ input }),
  })
  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to test transformation: ${error}`)
  }
  return response.json()
}

export interface Analytics {
  total_requests: number
  recent_requests: number
  time_range_hours: number
  method_distribution: Array<{ method: string; count: number }>
  average_size_bytes?: number
  hourly_requests: Array<{ hour: string; count: number }>
}

export async function getAnalytics(slug: string, hours = 24): Promise<Analytics> {
  const response = await apiFetch(`${API_BASE}/api/v1/endpoints/${slug}/analytics?hours=${hours}`)
  if (!response.ok) throw new Error('Failed to fetch analytics')
  return response.json()
}

export function exportRequest(requestId: string, format: 'curl' | 'json' | 'httpie' | 'har') {
  const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'
  window.open(`${apiBase}/api/v1/requests/${requestId}/export?format=${format}`, '_blank')
}

export interface EndpointSettings {
  hmac_secret?: string
  hmac_algorithm: 'sha256' | 'sha1' | 'sha512'
  rate_limit_per_minute?: number
  rate_limit_per_hour?: number
  rate_limit_per_day?: number
}

export async function getEndpointSettings(slug: string): Promise<EndpointSettings> {
  const response = await apiFetch(`${API_BASE}/api/v1/endpoints/${slug}/settings`)
  if (!response.ok) throw new Error('Failed to fetch settings')
  return response.json()
}

export async function updateEndpointSettings(
  slug: string,
  settings: Partial<EndpointSettings>
): Promise<EndpointSettings> {
  const response = await apiFetch(`${API_BASE}/api/v1/endpoints/${slug}/settings`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(settings),
  })
  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to update settings: ${error}`)
  }
  return response.json()
}

export interface RetentionPolicy {
  id: string
  endpoint_id: string
  retention_days: number
  auto_delete: boolean
  archive_enabled: boolean
  archive_path?: string
  created_at: string
  updated_at: string
}

export async function getRetentionPolicy(slug: string): Promise<RetentionPolicy> {
  const response = await apiFetch(`${API_BASE}/api/v1/endpoints/${slug}/retention`)
  if (!response.ok) throw new Error('Failed to fetch retention policy')
  return response.json()
}

export async function updateRetentionPolicy(
  slug: string,
  policy: Partial<RetentionPolicy>
): Promise<RetentionPolicy> {
  const response = await apiFetch(`${API_BASE}/api/v1/endpoints/${slug}/retention`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(policy),
  })
  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to update retention policy: ${error}`)
  }
  return response.json()
}

export interface RequestTemplate {
  id: string
  endpoint_id: string
  name: string
  method: string
  url: string
  headers: Record<string, any>
  body?: string
  description?: string
  created_at: string
  updated_at: string
}

export interface CreateRequestTemplateRequest {
  name: string
  method: string
  url: string
  headers?: Record<string, any>
  body?: string
  description?: string
}

export async function createRequestTemplate(
  slug: string,
  template: CreateRequestTemplateRequest
): Promise<RequestTemplate> {
  const response = await apiFetch(`${API_BASE}/api/v1/endpoints/${slug}/templates`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(template),
  })
  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to create template: ${error}`)
  }
  return response.json()
}

export async function getRequestTemplates(slug: string): Promise<RequestTemplate[]> {
  const response = await apiFetch(`${API_BASE}/api/v1/endpoints/${slug}/templates`)
  if (!response.ok) throw new Error('Failed to fetch templates')
  return response.json()
}

export async function deleteRequestTemplate(templateId: string): Promise<void> {
  const response = await apiFetch(`${API_BASE}/api/v1/templates/${templateId}`, {
    method: 'DELETE',
    headers: getAuthHeaders(false), // DELETE doesn't need Content-Type
  })
  if (!response.ok) throw new Error('Failed to delete template')
}

export async function sendTemplateRequest(templateId: string): Promise<{
  status: number
  headers: Record<string, string>
  body: string
}> {
  const response = await apiFetch(`${API_BASE}/api/v1/templates/${templateId}/send`, {
    method: 'POST',
    headers: getAuthHeaders(false), // No body, so no Content-Type needed
  })
  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to send template request: ${error}`)
  }
  return response.json()
}

export interface User {
  id: string
  email: string
  name?: string
  created_at: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface LoginResponse {
  token: string
  user: User
}

export async function register(email: string, password: string, name?: string): Promise<LoginResponse> {
  const response = await apiFetch(`${API_BASE}/api/v1/auth/register`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ email, password, name }),
  })
  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Registration failed: ${error}`)
  }
  return response.json()
}

export async function login(email: string, password: string): Promise<LoginResponse> {
  const response = await apiFetch(`${API_BASE}/api/v1/auth/login`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ email, password }),
  })
  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Login failed: ${error}`)
  }
  return response.json()
}

export async function getCurrentUser(): Promise<User> {
  const token = localStorage.getItem('auth_token')
  const response = await apiFetch(`${API_BASE}/api/v1/auth/me`, {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
  })
  if (!response.ok) throw new Error('Failed to get current user')
  return response.json()
}

export async function logout(): Promise<void> {
  await apiFetch(`${API_BASE}/api/v1/auth/logout`, {
    method: 'POST',
    headers: getAuthHeaders(false), // No body, so no Content-Type needed
  })
  localStorage.removeItem('auth_token')
}

export interface DeliveryStats {
  time_range_hours: number
  rules: Array<{
    rule_id: string
    target_url: string
    total: number
    successful: number
    failed: number
    success_rate: number
    avg_duration_ms?: number
  }>
  hourly_breakdown: Array<{
    hour: string
    total: number
    successful: number
    failed: number
  }>
}

export interface TimelineEntry {
  id: string
  request_id: string
  attempt_number: number
  status: string
  response_status?: number
  error_message?: string
  duration_ms?: number
  attempted_at: string
}

export async function getDeliveryStats(slug: string, hours = 24): Promise<DeliveryStats> {
  const response = await apiFetch(`${API_BASE}/api/v1/endpoints/${slug}/delivery-stats?hours=${hours}`, {
    headers: getAuthHeaders(),
  })
  if (!response.ok) throw new Error('Failed to fetch delivery stats')
  return response.json()
}

export async function getRuleDeliveryTimeline(ruleId: string, limit = 100): Promise<TimelineEntry[]> {
  const response = await apiFetch(`${API_BASE}/api/v1/forwarding-rules/${ruleId}/timeline?limit=${limit}`, {
    headers: getAuthHeaders(),
  })
  if (!response.ok) throw new Error('Failed to fetch delivery timeline')
  return response.json()
}

export interface APIKey {
  id: string
  user_id: string
  name: string
  key_prefix: string
  last_used_at?: string
  expires_at?: string
  created_at: string
}

export interface CreateAPIKeyRequest {
  name: string
  expires_at?: string
}

export interface CreateAPIKeyResponse {
  id: string
  key: string // Only shown once on creation
  key_prefix: string
  name: string
  created_at: string
}

export async function createAPIKey(request: CreateAPIKeyRequest): Promise<CreateAPIKeyResponse> {
  const response = await apiFetch(`${API_BASE}/api/v1/api-keys`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(request),
  })
  if (!response.ok) {
    const error = await response.text()
    throw new Error(`Failed to create API key: ${error}`)
  }
  return response.json()
}

export async function getAPIKeys(): Promise<APIKey[]> {
  const response = await apiFetch(`${API_BASE}/api/v1/api-keys`, {
    headers: getAuthHeaders(),
  })
  if (!response.ok) throw new Error('Failed to fetch API keys')
  return response.json()
}

export async function deleteAPIKey(keyId: string): Promise<void> {
  const response = await apiFetch(`${API_BASE}/api/v1/api-keys/${keyId}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  })
  if (!response.ok) throw new Error('Failed to delete API key')
}

