const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

async function request(path, options = {}) {
  const mergedHeaders = {
    'Content-Type': 'application/json',
    ...(options.headers || {}),
  };

  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...options,
    headers: mergedHeaders,
  });

  let data = {};
  try {
    data = await response.json();
  } catch {
    const text = await response.text().catch(() => '');
    data = text ? { error: text.slice(0, 200) } : {};
  }

  if (!response.ok) {
    throw new Error(data.error || `Помилка запиту до сервера (HTTP ${response.status})`);
  }

  return data;
}

export const api = {
  getBuilds: () => request('/builds'),
  getBuildById: (id) => request(`/builds/${id}`),
  getComponentsByCategory: (category) => request(`/components?category=${category}`),
  getForumTopics: (search = '') => request(`/forum/topics?search=${encodeURIComponent(search)}`),
  createForumTopic: (payload) =>
    request('/forum/topics', { method: 'POST', body: JSON.stringify(payload) }),
  getForumTopicById: (id, incrementView = true) =>
    request(`/forum/topic?id=${id}&incrementView=${incrementView}`),
  updateForumTopic: (payload) =>
    request('/forum/topic/update', { method: 'POST', body: JSON.stringify(payload) }),
  deleteForumTopic: (payload) =>
    request('/forum/topic/delete', { method: 'POST', body: JSON.stringify(payload) }),
  incrementForumTopicView: (topicId) =>
    request('/forum/topic/view', { method: 'POST', body: JSON.stringify({ topicId }) }),
  createForumReply: (id, payload) =>
    request('/forum/replies', { method: 'POST', body: JSON.stringify({ topicId: id, ...payload }) }),
  saveConfig: (payload, token) =>
    request('/configs', {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }),
  getMyConfigs: (token) =>
    request('/configs/my', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }),
  analyzeConfigFps: (payload) =>
    request('/configs/analyze-fps', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  createOrder: (payload, token) =>
    request('/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }),
  getMyOrders: (token) =>
    request('/orders/my', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }),
};
