import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://82.221.170.234:3000';
const API_KEY = import.meta.env.VITE_API_KEY || '';

const api = axios.create({
  baseURL: API_BASE,
  headers: {
    'Content-Type': 'application/json',
    ...(API_KEY && { 'X-Agent-Auth': API_KEY }),
  },
});

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      console.error('Authentication failed. Check your API key.');
    } else if (error.response?.status === 429) {
      console.error('Rate limit exceeded. Please wait.');
    }
    return Promise.reject(error);
  }
);

export default api;

