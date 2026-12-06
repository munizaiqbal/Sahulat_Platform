const RAW_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim();
export const API_BASE_URL = RAW_BASE ? RAW_BASE.replace(/\/+$/, '') : '/api';

let memoryToken = '';

export function setMemoryAuthToken(nextToken) {
  memoryToken = typeof nextToken === 'string' ? nextToken : '';
}

export function getMemoryAuthToken() {
  return memoryToken;
}

export class ApiError extends Error {
  constructor(message, { status = 500, code = '', retryAfterSec = null, errors = [] } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.retryAfterSec = retryAfterSec;
    this.errors = errors;
  }
}

export async function apiRequest(
  path,
  { method = 'GET', body = null, headers = {}, signal = undefined, isFormData = false } = {}
) {
  const url = `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;
  const reqHeaders = { ...headers };

  if (memoryToken && !reqHeaders.Authorization) {
    reqHeaders.Authorization = `Bearer ${memoryToken}`;
  }

  let payload = body;
  if (body && !isFormData && typeof body === 'object') {
    reqHeaders['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const response = await fetch(url, {
    method,
    headers: reqHeaders,
    body: payload,
    signal,
  });

  const retryHeader = response.headers.get('retry-after');
  const retryAfterSec = retryHeader && !Number.isNaN(Number(retryHeader)) ? Number(retryHeader) : null;

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('text/csv')) {
    if (!response.ok) {
      throw new ApiError('Failed to export CSV report.', { status: response.status });
    }
    return response.text();
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    throw new ApiError(
      data?.message || `Request failed (${response.status})`,
      {
        status: response.status,
        code: data?.code || '',
        retryAfterSec,
        errors: data?.errors || [],
      }
    );
  }

  return data;
}
