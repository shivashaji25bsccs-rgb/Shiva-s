import { Capacitor } from '@capacitor/core';
import { offlineFetch } from './offline/offlineApi';

const API_BASE = '/api';

export function getToken() {
  return localStorage.getItem('pawcover_token');
}

export function setToken(token) {
  if (token) localStorage.setItem('pawcover_token', token);
  else localStorage.removeItem('pawcover_token');
}

export async function apiFetch(path, options = {}) {
  const token = getToken();
  const headers = { ...(options.headers || {}) };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = Capacitor.isNativePlatform()
    ? await offlineFetch(path, { ...options, headers })
    : await fetch(`${API_BASE}${path}`, { ...options, headers });
  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('text/csv')) {
    if (!res.ok) throw new Error('Export failed');
    return res.blob();
  }
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Request failed');
  }
  return data;
}
