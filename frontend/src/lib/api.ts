// src/lib/api.ts
import axios from "axios";

export const apiClient = axios.create({
  baseURL: `${process.env.NEXT_PUBLIC_API_URL}/api/v1`,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

let refreshing = false;

apiClient.interceptors.response.use(
  (res) => res,
  async (err) => {
    const original = err.config;
    if (err.response?.status === 401 && !original._retry && !refreshing) {
      original._retry = true;
      refreshing = true;
      try {
        await apiClient.post("/auth/refresh");
        refreshing = false;
        return apiClient(original);
      } catch {
        refreshing = false;
        if (typeof window !== "undefined") {
          window.location.href = "/login";
        }
      }
    }
    return Promise.reject(err);
  }
);

// Typed API helpers
export const api = {
  auth: {
    me: () => apiClient.get("/auth/me"),
    login: (login: string, password: string) => apiClient.post("/auth/login", { login, password }),
    register: (data: object) => apiClient.post("/auth/register", data),
    logout: () => apiClient.post("/auth/logout"),
  },
  races: {
    seasons: () => apiClient.get("/races/seasons"),
    season: (year: number) => apiClient.get(`/races/seasons/${year}`),
    get: (id: string) => apiClient.get(`/races/${id}`),
    trending: () => apiClient.get("/races/trending"),
    topRated: (limit = 25) => apiClient.get(`/races/top-rated?limit=${limit}`),
    driver: (id: string) => apiClient.get(`/races/drivers/${id}`),
    constructor: (id: string) => apiClient.get(`/races/constructors/${id}`),
  },
  logs: {
    create: (data: object) => apiClient.post("/logs", data),
    update: (id: string, data: object) => apiClient.patch(`/logs/${id}`, data),
    delete: (id: string) => apiClient.delete(`/logs/${id}`),
    watchlist: {
      get: () => apiClient.get("/logs/watchlist"),
      toggle: (raceId: string) => apiClient.post("/logs/watchlist", { raceId }),
    },
  },
  reviews: {
    list: (params: object) => apiClient.get("/reviews", { params }),
    create: (data: object) => apiClient.post("/reviews", data),
    update: (id: string, data: object) => apiClient.patch(`/reviews/${id}`, data),
    delete: (id: string) => apiClient.delete(`/reviews/${id}`),
    like: (id: string) => apiClient.post(`/reviews/${id}/like`),
    comments: {
      get: (reviewId: string) => apiClient.get(`/reviews/${reviewId}/comments`),
      add: (reviewId: string, data: object) => apiClient.post(`/reviews/${reviewId}/comments`, data),
    },
  },
  users: {
    profile: (username: string) => apiClient.get(`/users/${username}`),
    update: (data: object) => apiClient.patch("/users/me", data),
    follow: (username: string) => apiClient.post(`/users/${username}/follow`),
    followers: (username: string, page = 1) => apiClient.get(`/users/${username}/followers?page=${page}`),
    following: (username: string, page = 1) => apiClient.get(`/users/${username}/following?page=${page}`),
    logs: (username: string, page = 1) => apiClient.get(`/users/${username}/logs?page=${page}`),
  },
  feed: {
    get: (page = 1) => apiClient.get(`/feed?page=${page}`),
  },
  search: {
    query: (q: string, type = "all") => apiClient.get(`/search?q=${encodeURIComponent(q)}&type=${type}`),
  },
  notifications: {
    get: (page = 1) => apiClient.get(`/notifications?page=${page}`),
  },
  stats: {
    season: (year: number) => apiClient.get(`/stats/season/${year}`),
  },
};
