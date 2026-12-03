import { apiClient } from './apiClient';

export const aiService = {
  async getStatus() {
    const res = await apiClient.get('/ai/status');
    return res.data.data;
  },
  async listConversations() {
    const res = await apiClient.get('/ai/conversations');
    return res.data.data || [];
  },
  async getConversation(id) {
    const res = await apiClient.get(`/ai/conversations/${id}`);
    return res.data.data;
  },
  async deleteConversation(id) {
    const res = await apiClient.delete(`/ai/conversations/${id}`);
    return res.data;
  },
  async ask({ message, conversationId, city, compareCities }) {
    const res = await apiClient.post('/ai/chat', {
      message,
      conversationId,
      city,
      compareCities,
    });
    return res.data.data;
  },
};
