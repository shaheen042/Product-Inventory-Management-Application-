import api from './api';

export async function fetchInventoryOverview() {
  const { data } = await api.get('/inventory');
  return data;
}

export async function adjustInventoryStock(payload) {
  const { data } = await api.post('/inventory/adjust', payload);
  return data;
}
