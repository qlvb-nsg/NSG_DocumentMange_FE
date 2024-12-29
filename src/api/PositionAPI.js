import axiosInstance from './axiosInstance.js';

// Lấy tất cả vị trí
export const getAllPositions = async () => {
  try {
    const response = await axiosInstance.get("/positions/getAll");
    return response.data.AllPosition;
  } catch (error) {
    throw new Error(error.message);
  }
};

// Tạo một vị trí mới
export const createPosition = async (positionData) => {
  try {
    await axiosInstance.post("/positions/create", positionData);
  } catch (error) {
    throw new Error(error.message);
  }
};
