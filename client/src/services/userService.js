import { apiClient } from './apiClient';

export const userService = {
  async register(payload) {
    const res = await apiClient.post('/auth/register', payload);
    return res.data.data;
  },
  async login(payload) {
    const res = await apiClient.post('/auth/login', payload);
    return res.data.data;
  },
  async getMe() {
    const res = await apiClient.get('/auth/me');
    return res.data.data;
  },
  async updateProfile(payload) {
    const res = await apiClient.put('/user/profile', payload);
    return res.data.data;
  },
  async getSettings() {
    const res = await apiClient.get('/user/settings');
    return res.data.data;
  },
  async updateSettings(payload) {
    const res = await apiClient.put('/user/settings', payload);
    return res.data.data;
  },
  async getFavorites() {
    const res = await apiClient.get('/user/favorites');
    return res.data.data || [];
  },
  async addFavorite(city) {
    const res = await apiClient.post('/user/favorites', city);
    return res.data.data;
  },
  async removeFavorite(id) {
    const res = await apiClient.delete(`/user/favorites/${id}`);
    return res.data;
  },
  async getSavedPlaces() {
    const res = await apiClient.get('/user/saved-places');
    return res.data.data || [];
  },
  async savePlace(place) {
    const res = await apiClient.post('/user/saved-places', place);
    return res.data.data;
  },
  async removeSavedPlace(id) {
    const res = await apiClient.delete(`/user/saved-places/${id}`);
    return res.data;
  },
  async getSearchHistory() {
    const res = await apiClient.get('/user/history');
    return res.data.data || [];
  },
  async recordSearch(city) {
    const res = await apiClient.post('/user/history', city);
    return res.data.data;
  },
  async clearSearchHistory() {
    const res = await apiClient.delete('/user/history');
    return res.data;
  },
  async deleteHistoryItem(id) {
    const res = await apiClient.delete(`/user/history/${id}`);
    return res.data;
  },
};
