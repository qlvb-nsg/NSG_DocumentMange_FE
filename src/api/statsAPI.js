
import axiosInstance from './axiosInstance';

// Hàm gọi API đếm văn bản theo loại và kiểu nhóm
export const getDocumentStats = async (docType, groupBy) => {
    const response = await axiosInstance.get(`/stats/count/${docType}/${groupBy}`);
    return response.data;
  };