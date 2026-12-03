import { apiClient } from './apiClient';

export const alertService = {
  async listAlerts() {
    const res = await apiClient.get('/alerts');
    return res.data.data || [];
  },
  async createAlert(payload) {
    const res = await apiClient.post('/alerts', payload);
    return res.data.data;
  },
  async updateAlert(id, payload) {
    const res = await apiClient.put(`/alerts/${id}`, payload);
    return res.data.data;
  },
  async deleteAlert(id) {
    const res = await apiClient.delete(`/alerts/${id}`);
    return res.data;
  },
  async runChecksNow() {
    const res = await apiClient.post('/alerts/evaluate');
    return res.data.data;
  },
  async listNotifications() {
    const res = await apiClient.get('/alerts/notifications');
    return res.data.data || [];
  },
  async markNotificationRead(id) {
    const res = await apiClient.patch(`/alerts/notifications/${id}/read`);
    return res.data.data;
  },
  async markAllRead() {
    const res = await apiClient.patch('/alerts/notifications/read-all');
    return res.data;
  },
};
