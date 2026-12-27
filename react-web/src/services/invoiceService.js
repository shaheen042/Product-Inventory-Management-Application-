import api from './api';

export async function fetchInvoices(params = {}) {
  const { data } = await api.get('/invoices', { params });
  return data;
}

export async function fetchInvoiceById(id) {
  const { data } = await api.get(`/invoices/${id}`);
  return data;
}

export async function createInvoice(payload) {
  const { data } = await api.post('/invoices', payload);
  return data;
}

export async function updateInvoiceStatus(id, status) {
  const { data } = await api.patch(`/invoices/${id}/status`, { status });
  return data;
}

export async function deleteInvoice(id) {
  const { data } = await api.delete(`/invoices/${id}`);
  return data;
}
