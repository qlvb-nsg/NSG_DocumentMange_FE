// src/redux/authActions.js
import { loginStart, loginSuccess, loginFailed } from './authSlice';
import axiosInstance from "../api/axiosInstance";

export const login = (email, password) => async (dispatch) => {
  dispatch(loginStart());
  try {
    // Gửi yêu cầu đăng nhập với email
    const response = await axiosInstance.post('/authen/signin', { email, password });
    
    // Gửi dữ liệu đăng nhập thành công
    dispatch(loginSuccess(response.data));
  } catch (error) {
    // Lấy thông báo lỗi từ server (nếu có) hoặc thông báo mặc định
    const errorMessage = error.response?.data?.message || 'Đăng nhập thất bại. Vui lòng thử lại!';
    
    // Dispatch lỗi
    dispatch(loginFailed(errorMessage));  // Truyền lỗi vào loginFailed để sử dụng trong UI
    throw new Error(errorMessage);  // Truyền lỗi để hiển thị trong component
  }
};
