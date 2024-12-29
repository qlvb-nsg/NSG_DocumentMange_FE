import axios from "axios";
import { message } from "antd";

axios.defaults.withCredentials = true;

const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8081", 
  timeout: 5000,
});

// Interceptor để thêm token vào header
axiosInstance.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("accessToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Interceptor để xử lý lỗi 401
axiosInstance.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Xóa token khi lỗi 401
      localStorage.removeItem("accessToken");

      // Chuyển hướng về trang đăng nhập
      message.error("Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại!");
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default axiosInstance;
