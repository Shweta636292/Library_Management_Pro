// Centralized API configuration
import axios from "axios";

export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

export const createApiClient = (token) => {
  return axios.create({
    baseURL: API_URL,
    headers: token
      ? { Authorization: `Bearer ${token}` }
      : {}
  });
};

export default axios;