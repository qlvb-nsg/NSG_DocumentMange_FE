/* eslint-disable no-unused-vars */
/* eslint-disable react/prop-types */
import React from "react";
import { Navigate } from "react-router-dom";
import { useSelector } from "react-redux"; // Import useSelector để lấy dữ liệu từ Redux

const PrivateRoute = ({ children }) => {
  // Lấy token và currentUser từ Redux state
  const accessToken = localStorage.getItem("accessToken");
  // Kiểm tra xem token và currentUser có tồn tại không
  if (accessToken ) {
    return children; // Nếu có token và currentUser, cho phép truy cập vào route
  }

  return <Navigate to="/login" replace />; // Nếu không có, chuyển hướng đến login
};

export default PrivateRoute;
