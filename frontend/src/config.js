export const STORE_CONFIG = {
  brandName: 'PAITHANI VASTRAM',
  marathiBrandName: 'पैठणी वस्त्रम',
  phone: '7219120935',
  displayPhone: '+91 72191 20935',
  whatsappNumber: '917219120935',
  email: 'vinuu1124@gmail.com',
  workshopAddress: 'Yeola, Dist. Nashik, Maharashtra - 423401'
};

// API Base URL resolution:
// - In local dev (Vite proxy): VITE_API_URL can be omitted, defaults to '' (proxied to localhost:5000)
// - On Vercel: Set VITE_API_URL=https://your-backend.onrender.com
export const API_BASE_URL = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

const FALLBACK_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 800" width="600" height="800">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1c0624"/>
      <stop offset="50%" stop-color="#140417"/>
      <stop offset="100%" stop-color="#280930"/>
    </linearGradient>
    <linearGradient id="gold" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#f3e5ab"/>
      <stop offset="50%" stop-color="#d4af37"/>
      <stop offset="100%" stop-color="#aa8218"/>
    </linearGradient>
  </defs>
  <rect width="600" height="800" fill="url(#bg)"/>
  <rect x="28" y="28" width="544" height="744" rx="18" fill="none" stroke="url(#gold)" stroke-opacity="0.28" stroke-width="2"/>
  <circle cx="300" cy="340" r="68" fill="rgba(212,175,55,0.08)" stroke="url(#gold)" stroke-opacity="0.45" stroke-width="2"/>
  <path d="M262 355 L276 312 L300 335 L324 312 L338 355 Z" fill="none" stroke="url(#gold)" stroke-width="3" stroke-linejoin="round"/>
  <line x1="262" y1="366" x2="338" y2="366" stroke="url(#gold)" stroke-width="3" stroke-linecap="round"/>
  <text x="300" y="455" text-anchor="middle" fill="#d4af37" font-family="Georgia, serif" font-size="24" font-weight="bold" letter-spacing="3">PAITHANI VASTRAM</text>
  <text x="300" y="492" text-anchor="middle" fill="#b8a5c0" font-family="sans-serif" font-size="16">Handwoven Silk Preview Unavailable</text>
</svg>`;

export const SAREE_IMAGE_FALLBACK = `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(FALLBACK_SVG)}`;

/**
 * Builds full API endpoint URL
 * @param {string} endpoint e.g. '/api/sarees' or 'api/orders'
 */
export const apiUrl = (endpoint) => {
  const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return API_BASE_URL ? `${API_BASE_URL}${path}` : path;
};

/**
 * Resolves image paths across:
 * 1. External URLs (http/https/data/blob)
 * 2. Uploaded backend assets (/uploads/...) -> prepends API_BASE_URL on production
 * 3. Static frontend assets (/sarees/...) -> served directly from Vercel public/
 */
export const resolveImageUrl = (img) => {
  if (!img) return '/sarees/1000078648.jpg';
  const trimmed = String(img).trim();
  if (!trimmed) return '/sarees/1000078648.jpg';
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:') ||
    trimmed.startsWith('blob:')
  ) {
    return trimmed;
  }
  const normalized = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  if (normalized.startsWith('/uploads/')) {
    return API_BASE_URL ? `${API_BASE_URL}${normalized}` : normalized;
  }
  return normalized;
};

/**
 * Prevents broken image icons when an image URL cannot be loaded
 */
export const handleSareeImageError = (e) => {
  const target = e.currentTarget;
  if (target.dataset.fallbackApplied) return;
  target.dataset.fallbackApplied = 'true';
  target.src = SAREE_IMAGE_FALLBACK;
};

/**
 * Uploads an image file to /api/upload and returns the persisted image URL
 */
export const uploadSareeImageFile = async (file) => {
  const uploadBody = new FormData();
  uploadBody.append('image', file);

  const uploadRes = await fetch(apiUrl('/api/upload'), {
    method: 'POST',
    body: uploadBody
  });

  const contentType = uploadRes.headers.get('content-type') || '';
  const uploadData = contentType.includes('application/json')
    ? await uploadRes.json()
    : { success: false, message: `Upload failed (${uploadRes.status})` };

  if (!uploadRes.ok || !uploadData.success) {
    throw new Error(uploadData.message || 'Image upload failed');
  }

  return uploadData.imageUrl || uploadData.backendUrl;
};
