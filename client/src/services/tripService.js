import { apiClient } from './apiClient';

export const tripService = {
  async list() {
    const res = await apiClient.get('/trips');
    return res.data.data || [];
  },
  async create(payload) {
    const res = await apiClient.post('/trips', payload);
    return res.data.data;
  },
  async update(id, payload) {
    const res = await apiClient.put(`/trips/${id}`, payload);
    return res.data.data;
  },
  async remove(id) {
    const res = await apiClient.delete(`/trips/${id}`);
    return res.data;
  },
};
