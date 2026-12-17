/**
 * PixelClean API Client
 * Manages unguessable session token, request headers, error handling, and all endpoints.
 */

const API_BASE = '/api/v1';

// Retrieve or generate session token in localStorage
export function getSessionToken() {
  let token = localStorage.getItem('pixelclean_session_token');
  if (!token) {
    token = 'pc_' + Math.random().toString(36).substring(2) + Date.now().toString(36);
    localStorage.setItem('pixelclean_session_token', token);
  }
  return token;
}

export function resetSessionToken() {
  localStorage.removeItem('pixelclean_session_token');
  return getSessionToken();
}

async function apiFetch(endpoint, options = {}) {
  const token = getSessionToken();
  const headers = {
    'X-Session-Token': token,
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let errorDetail = 'API request failed';
    try {
      const errJson = await response.json();
      errorDetail = errJson.detail || errJson.message || errorDetail;
    } catch {
      errorDetail = `${response.status} ${response.statusText}`;
    }
    throw new Error(errorDetail);
  }

  return response.json();
}

export const api = {
  async getHealth() {
    return apiFetch('/health');
  },

  async uploadAsset(file) {
    const token = getSessionToken();
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE}/assets`, {
      method: 'POST',
      headers: {
        'X-Session-Token': token,
      },
      body: formData,
    });

    if (!response.ok) {
      let msg = 'Upload failed';
      try {
        const err = await response.json();
        msg = err.detail || msg;
      } catch {}
      throw new Error(msg);
    }

    return response.json();
  },

  async getAsset(assetId) {
    return apiFetch(`/assets/${assetId}`);
  },

  getAssetFileUrl(assetId) {
    const token = getSessionToken();
    return `${API_BASE}/assets/${assetId}/file?token=${encodeURIComponent(token)}`;
  },

  async createEnhancementJob(assetId, preset, options = {}) {
    return apiFetch('/jobs/enhance', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        asset_id: assetId,
        preset,
        options,
      }),
    });
  },

  async getJobStatus(jobId) {
    return apiFetch(`/jobs/${jobId}`);
  },

  async repairImage(assetId, maskDataUrl, method = 'telea') {
    return apiFetch('/repair', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        asset_id: assetId,
        mask_data_url: maskDataUrl,
        method,
      }),
    });
  },

  async exportImage(exportRequest) {
    return apiFetch('/exports', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(exportRequest),
    });
  },

  async getExportInfo(exportId) {
    return apiFetch(`/exports/${exportId}`);
  },

  getDownloadUrl(exportId) {
    const token = getSessionToken();
    return `${API_BASE}/exports/${exportId}/download?token=${encodeURIComponent(token)}`;
  },

  async deleteAsset(assetId) {
    return apiFetch(`/assets/${assetId}`, {
      method: 'DELETE',
    });
  },
};
