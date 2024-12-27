import axios from "axios";

axios.defaults.withCredentials = true; 

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8081";

// Hàm đăng nhập
export const loginRequest = async (email, password) => {
  try {
    const response = await axios.post(`${API_URL}/authen/signin`, { email, password }); 
    return response.data; 
  } catch (error) {
    throw error.response?.data?.message || "Đăng nhập thất bại!"; 
  }
};
