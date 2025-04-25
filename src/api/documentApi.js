import axiosInstance from './axiosInstance';
import Cookies from "js-cookie"; 

export const uploadDocument = async (formData) => {
    const response = await axiosInstance.post(`/documents/upload`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response.data;
};

export const getAllDocuments = async (page = 1, limit = 10, userId) => {
  try {
      // Kiểm tra userId có tồn tại không
      if (!userId) {
          throw new Error("userId is required");
      }
      const response = await axiosInstance.get('/documents', {
          params: { 
              page, 
              limit, 
              userId 
          },
      });

      return response.data;
  } catch (error) {
      console.error("Lỗi không thể lấy được văn bản:", error);
      throw new Error(error.response?.data?.message || "Error fetching documents");
  }
};


export const getNextDocNum = async (docType, docVariantId, year) => {
    if (!docType || !docVariantId || !year) {
        console.error("getNextDocNum requires docType, docVariantId, and year.");
        // Optionally throw an error or return a specific error object
        throw new Error("Missing required parameters for getNextDocNum");
    }
    const response = await axiosInstance.get(`/documents/nextdocnum/${docType}/${docVariantId}/${year}`);
    return response.data;
};
export const getTotalDocNum = async (docVariantId, year) => {
  if (!docVariantId || !year) {
      console.error("totalDocNum requires docType, docVariantId, and year.");
      // Optionally throw an error or return a specific error object
      throw new Error("Missing required parameters for totalDocNum");
  }
  const response = await axiosInstance.get(`/documents/totalDocNum/${docVariantId}/${year}`);
  return response.data;
};

// export const getDocumentsByType = async (docType, page = 1, limit = 10) => {
//     const response = await axiosInstance.get(`/documents/${docType}`, {
//         params: { page, limit },
//     });
//     return response.data;
// };  


export const getDocumentsByUserAndType = async (userId, docType, page = 1, limit = 10) => {
    try {
        const response = await axiosInstance.get(`/documents/${userId}/${docType}`, {
            params: {
                page,
                limit,
            },
        });
        return response.data;
    } catch (error) {
        console.error('Lỗi không thể lấy được văn bản:', error);
        throw error;
    }
};

export const deleteDocument = async (documentId,userId) => {
    try {
      const response = await axiosInstance.delete(`/documents/${documentId}/${userId}`);
      return response.data; // Trả về kết quả từ API
    } catch (error) {
      console.error("lỗi ko thể xóa văn bản:", error.response?.data || error.message);
      throw error; // Quăng lỗi để xử lý ở component
    }
  };

  export const updateDocument = async (documentId, formData) => {
    try {
      const response = await axiosInstance.put(`/documents/${documentId}`, formData, {
        headers: {
          "Content-Type": "multipart/form-data",
        },
        withCredentials: true, // Nếu cần gửi cookie xác thực
      });
  
      return response.data; // Trả về kết quả từ API
    } catch (error) {
      console.error("lỗi không thể cập nhật văn bản:", error.response?.data || error.message);
      throw error;
    }
  };

  export const getFilteredDocuments = async (params) => {
    try {
      const response = await axiosInstance.get("/documents/fillter", {
        params,
        headers: {
          Authorization: `Bearer ${Cookies.get("accessToken")}`,
        },
      });
      return response.data; 
    } catch (error) {
      console.error("lỗi không thể lọc văn bản:", error);
      throw error;
    }
  };

  export const getDocumentById = async (documentId) => {
    try {
        const response = await axiosInstance.get(`/documents/${documentId}`);
        return response.data;
    } catch (error) {
        console.error("Lỗi khi gọi API:", error.response ? error.response.data : error.message);
        throw error;
    }
};

export const markAsRead = async (userId, documentId) => {
  try {
    const response = await axiosInstance.post(`/documents/isRead`, { userId, documentId });
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || "Error marking as read");
  }
};
export const getAllDocCodes = async () => {
  try {
    const response = await axiosInstance.get(`/documents/doc-codes`);
    return response.data.docCodesAndNums; // Trả về mảng docCodesAndNums
  } catch (error) {
    console.error('Lỗi khi lấy danh sách docCode và docNum:', error);
    throw error;
  }
};

export const getDocumentsBySentBy = async (userId, page, pageSize) => {
  try {
    const response = await axiosInstance.get(`/documents/by-sentby/${userId}`, {
      params: { page, limit: pageSize },
    });
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || "Error fetching documents by sentBy");
  }
};
export const getDocumentsByAssignedTo = async (userId, page, pageSize) => {
  try {
    const response = await axiosInstance.get(`/documents/by-assignedto/${userId}`, {
      params: { page, limit: pageSize },
    });
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || "Error fetching documents by assignedTo");
  }
};