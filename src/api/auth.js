import axios from "axios";

axios.defaults.withCredentials = true; 

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8081";

import axiosInstance from './axiosInstance.js';


// Tạo người dùng mới
export const createUser = async (userData) => {
  try {
    const response = await axiosInstance.post(`/authen/createUser`, userData);
    return response.data;
  } catch (error) {
    console.error('Error creating user:', error);
    throw error;
  }
};

// Hàm đăng nhập
export const loginRequest = async (email, password) => {
  try {
    const response = await axios.post(`${API_URL}/authen/signin`, { email, password }); 
    return response.data; 
  } catch (error) {
    throw error.response?.data?.message || "Đăng nhập thất bại!"; 
  }
};
