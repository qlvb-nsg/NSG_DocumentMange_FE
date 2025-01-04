import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8081';

// Lấy token từ localStorage
const getAuthToken = () => {
    return localStorage.getItem('accessToken');
};

// Tạo axios instance với token trong header
const axiosInstance = axios.create({
    headers: {
        Authorization: `Bearer ${getAuthToken()}`,
    },
});

// API gọi tạo Department
export const createDepartment = async (departmentData) => {
    try {
        const response = await axiosInstance.post(`${API_URL}/departments/create`, departmentData);
        return response.data;
    } catch (error) {
        console.error('Error creating department', error);
        throw error;
    }
};

// API gọi lấy tất cả các Department
export const getAllDepartments = async () => {
    try {
        const response = await axiosInstance.get(`${API_URL}/departments/getAll`);
        return response.data;
    } catch (error) {
        console.error('Error fetching departments', error);
        throw error;
    }
};

// API gọi xóa Department
export const deleteDepartment = async (departmentID) => {
    try {
        const response = await axiosInstance.post(`${API_URL}/departments/delete`, { departmentID });
        return response.data;
    } catch (error) {
        console.error('Error deleting department', error);
        throw error;
    }
};

// API gọi cập nhật Department
export const updateDepartment = async (departmentData) => {
    try {
        const response = await axiosInstance.post(`${API_URL}/departments/update`, departmentData);
        return response.data;
    } catch (error) {
        console.error('Error updating department', error);
        throw error;
    }
};
