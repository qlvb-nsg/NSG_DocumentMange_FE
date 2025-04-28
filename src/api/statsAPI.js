
import axiosInstance from './axiosInstance';


export const fetchDocumentStats = async ({ year, mode }) => {
  try {
    const params = {};
    if (mode) params.mode = mode;
    if (year) params.year = year;

    const response = await axiosInstance.get('/charts/stats', { params });
    return response.data; // Trả về dữ liệu formatted từ server
  } catch (error) {
    console.error('Error fetching document stats:', error);
    throw error.response?.data || { message: 'Something went wrong' };
  }
}