import { apiClient } from './apiClient';

export const comparisonService = {
  async list() {
    const res = await apiClient.get('/comparisons');
    return res.data.data || [];
  },
  async save(payload) {
    const res = await apiClient.post('/comparisons', payload);
    return res.data.data;
  },
  async remove(id) {
    const res = await apiClient.delete(`/comparisons/${id}`);
    return res.data;
  },
};
