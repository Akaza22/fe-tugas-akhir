import axios from 'axios';
import * as SecureStore from 'expo-secure-store';
import { router } from 'expo-router'; // pakai router dari expo-router

const api = axios.create({
  baseURL: 'https://api-tugas-akhir-production.up.railway.app/api',
});

// Interceptor request: tambahkan token
api.interceptors.request.use(async (config) => {
  const token = await SecureStore.getItemAsync('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor response: logout otomatis saat 401
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      await SecureStore.deleteItemAsync('token');
      router.replace('/(auth)/login'); // redirect pakai router expo
    }
    return Promise.reject(error);
  }
);

export default api;
