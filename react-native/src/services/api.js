import axios from 'axios';
import { Platform } from 'react-native';

const defaultHost =
  Platform.OS === 'android' ? 'http://10.0.2.2:5000/api' : 'http://localhost:5000/api';

const BASE_URL = process.env.EXPO_PUBLIC_API_URL || defaultHost;

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

export function getErrorMessage(err, fallback = 'Request failed. Please try again.') {
  if (err?.response?.data?.message) {
    return err.response.data.message;
  }
  if (err?.message === 'Network Error') {
    return `Cannot reach API at ${BASE_URL}. Make sure mock-api is running on port 5000.`;
  }
  return err?.message || fallback;
}

export default api;
