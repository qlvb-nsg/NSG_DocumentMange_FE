import { loginStart, loginSuccess, loginFailed } from './authSlice';
import axiosInstance from "../api/axiosInstance";

export const login = (email, password) => async (dispatch) => {
  dispatch(loginStart());
  try {
    // Gửi yêu cầu đăng nhập với email
    const response = await axiosInstance.post('/authen/signin', { email, password });

    const { name, accessToken } = response.data;

    // Lưu token và thông tin người dùng vào localStorage
    localStorage.setItem("accessToken", accessToken);
    localStorage.setItem("currentUser", name);

    // Gửi dữ liệu đăng nhập thành công
    dispatch(loginSuccess({ name, accessToken }));
  } catch (error) {
    const status = error.response?.status; // Lấy mã lỗi HTTP từ response
    const errorMessage = error.response?.data?.message || "Đăng nhập thất bại. Vui lòng thử lại!";

    // Nếu token hết hạn (401 Unauthorized), xóa token và chuyển hướng đến trang đăng nhập
    if (status === 401) {
      localStorage.removeItem("accessToken");
      localStorage.removeItem("currentUser");

      // Có thể điều hướng tại đây (nếu cần)
      window.location.href = "/login"; // Hoặc dùng navigate("/login") nếu đang trong React Router
    }

    // Dispatch lỗi
    dispatch(loginFailed(errorMessage));

    // Throw error để hiển thị thông báo trong component
    throw new Error(errorMessage);
  }
};
