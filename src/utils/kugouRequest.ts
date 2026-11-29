import axios, { AxiosInstance, AxiosRequestConfig } from "axios";
import axiosRetry from "axios-retry";
import { getKugouCookie } from "./kugouAuth";

/**
 * 酷狗接口请求实例
 * 独立于网易云 request，避免携带 MUSIC_U 等参数
 */
const kugouClient: AxiosInstance = axios.create({
  baseURL: String(import.meta.env["VITE_KUGOU_API_URL"] || "/api/kugou"),
  timeout: 30000,
});

axiosRetry(kugouClient, {
  retries: 2,
  retryDelay: (retryCount) => retryCount * 500,
});

kugouClient.interceptors.request.use((config) => {
  const cookie = getKugouCookie();
  if (cookie) {
    config.params = { ...(config.params || {}), cookie };
  }
  // 避免服务端缓存导致数据不更新
  if (config.method?.toLowerCase() === "get") {
    config.params = { ...(config.params || {}), timestamp: Date.now() };
  }
  return config;
});

kugouClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    console.error("[KuGou] 请求失败：", error?.message || error);
    return Promise.reject(error);
  },
);

/**
 * 发送酷狗请求
 */
const kugouRequest = <T = any>(config: AxiosRequestConfig): Promise<T> => {
  return kugouClient.request<T, T>(config);
};

export default kugouRequest;
