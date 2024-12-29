import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:8081";

const getAuthToken = () => {
  return localStorage.getItem("accessToken"); 
};

// Thêm token vào header của mỗi yêu cầu
const axiosInstance = axios.create({
  headers: {
    Authorization: `Bearer ${getAuthToken()}`,
  },
});

export const createDepartment = async (departmentData) => {
  try {
    const response = await axiosInstance.post(`${API_URL}/units/create`, departmentData);
    return response.data;
  } catch (error) {
    console.error("Error creating department", error);
    throw error;
  }
};

export const getAllDepartments = async () => {
  try {
    const response = await axiosInstance.get(`${API_URL}/units/getAll`);
    return response.data;
  } catch (error) {
    console.error("Error fetching departments", error);
    throw error;
  }
};
