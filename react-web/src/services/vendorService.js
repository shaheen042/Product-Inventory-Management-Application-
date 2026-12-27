import api from './api';

export async function fetchVendors(params = {}) {
  const { data } = await api.get('/vendors', { params });
  return Array.isArray(data) ? data : [];
}

export async function createVendor(payload) {
  const { data } = await api.post('/vendors', payload);
  return data;
}

export async function updateVendor(id, payload) {
  const { data } = await api.put(`/vendors/${id}`, payload);
  return data;
}

export async function deleteVendor(id) {
  const { data } = await api.delete(`/vendors/${id}`);
  return data;
}
