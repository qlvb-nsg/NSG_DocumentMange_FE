import { createSlice } from "@reduxjs/toolkit";

const authSlice = createSlice({
  name: "auth",
  initialState: {
    login: {
      currentUser: null,
      isFetching: false,
      error: false,
    },
    forgotPassword: {
      isFetching: false,
      error: false,
      success: false,
    },
    resetPassword: {
      isFetching: false,
      error: false,
      success: false,
    },
  },
  reducers: {
    // Login actions
    loginStart: (state) => {
      state.login.isFetching = true;
    },
    loginSuccess: (state, action) => {
      state.login.isFetching = false;
      state.login.currentUser = action.payload.name; 
      state.login.accessToken = action.payload.accessToken; 
        // Lưu token và thông tin người dùng vào localStorage
  localStorage.setItem("accessToken", action.payload.accessToken);
  localStorage.setItem("currentUser", action.payload.name);
      state.login.error = false;
    },
    loginFailed: (state) => {
      state.login.isFetching = false;
      state.login.error = true;
    },

    // Forgot password actions
    forgotPasswordStart: (state) => {
      state.forgotPassword.isFetching = true;
      state.forgotPassword.error = false;
      state.forgotPassword.success = false;
    },
    forgotPasswordSuccess: (state) => {
      state.forgotPassword.isFetching = false;
      state.forgotPassword.success = true;
      state.forgotPassword.error = false;
    },
    forgotPasswordFailed: (state) => {
      state.forgotPassword.isFetching = false;
      state.forgotPassword.success = false;
      state.forgotPassword.error = true;
    },

    // Reset password actions
    resetPasswordStart: (state) => {
      state.resetPassword.isFetching = true;
      state.resetPassword.error = false;
      state.resetPassword.success = false;
    },
    resetPasswordSuccess: (state) => {
      state.resetPassword.isFetching = false;
      state.resetPassword.success = true;
      state.resetPassword.error = false;
    },
    resetPasswordFailed: (state) => {
      state.resetPassword.isFetching = false;
      state.resetPassword.success = false;
      state.resetPassword.error = true;
    },
  },
});

export const {
  loginStart,
  loginFailed,
  loginSuccess,
  forgotPasswordStart,
  forgotPasswordSuccess,
  forgotPasswordFailed,
  resetPasswordStart,
  resetPasswordSuccess,
  resetPasswordFailed,
} = authSlice.actions;

export default authSlice.reducer;
