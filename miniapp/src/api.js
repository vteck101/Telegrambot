const API_URL = import.meta.env.VITE_API_URL || '';

function getInitData() {
  return window.Telegram?.WebApp?.initData || '';
}

async function request(path, options = {}) {
  const headers = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const initData = getInitData();
  if (initData) {
    headers['X-Telegram-Init-Data'] = initData;
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }
  return data;
}

export const api = {
  getVideos: (params = {}) => {
    const query = new URLSearchParams(params).toString();
    return request(`/api/videos${query ? `?${query}` : ''}`);
  },
  getVideo: (id) => request(`/api/videos/${id}`),
  getCategories: () => request('/api/categories'),
  getModels: () => request('/api/models'),
  getFavorites: () => request('/api/favorites'),
  addFavorite: (videoId) => request(`/api/favorites/${videoId}`, { method: 'POST' }),
  removeFavorite: (videoId) => request(`/api/favorites/${videoId}`, { method: 'DELETE' }),
  watch: (videoId) => request(`/api/watch/${videoId}`, { method: 'POST' }),
};
