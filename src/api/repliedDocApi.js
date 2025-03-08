import axiosInstance from './axiosInstance';

// Lấy danh sách tất cả văn bản trình ký (cho manager)
export const fetchAllRepliedDocs = async (page = 1, limit = 10) => {
  try {
    const response = await axiosInstance.get("/replyDoc/getAll", {
      params: { page, limit },
    });
    // Linh hoạt xử lý dữ liệu từ BE: trả về { data, total } hoặc chỉ mảng docs
    return {
      data: response.data.data || response.data,
      total: response.data.total || response.data.length,
    };
  } catch (error) {
    console.error("Error fetching all replied docs:", error.response?.data || error.message);
    throw error;
  }
};

// Lấy danh sách văn bản trình ký theo userId
export const fetchRepliedDocsByUserId = async (userId, page = 1, limit = 10) => {
  try {
    const response = await axiosInstance.get(`/replyDoc/getByID/${userId}`, {
      params: { page, limit },
    });
    // Linh hoạt xử lý dữ liệu từ BE
    return {
      data: response.data.data || response.data,
      total: response.data.total || response.data.length,
    };
  } catch (error) {
    console.error("Error fetching replied docs by user ID:", error.response?.data || error.message);
    throw error;
  }
};

// Tạo văn bản trình ký
export const createRepliedDoc = async (formData) => {
  try {
    const response = await axiosInstance.post("/replyDoc/create", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });
    return response.data;
  } catch (error) {
    console.error("Error creating replied doc:", error.response?.data || error.message);
    throw error;
  }
};

// Cập nhật trạng thái văn bản
export const processRepliedDoc = async (repliedDocId, action) => {
  try {
    const response = await axiosInstance.post("/replyDoc/processReplyDoc", { repliedDocId, action });
    return response.data;
  } catch (error) {
    console.error("Error processing replied doc:", error.response?.data || error.message);
    throw error;
  }
};

// Xóa văn bản trình ký
export const deleteRepliedDoc = async (docId, replyBy) => {
  try {
    const response = await axiosInstance.delete(`/replyDoc/delete/${docId}`, {
      data: { replyBy },
    });
    return response.data;
  } catch (error) {
    console.error("Error deleting replied doc:", error.response?.data || error.message);
    throw error;
  }
};

export const getRepliedDocById = async (repliedDocId) => {
  const response = await axiosInstance.get(`/replyDoc/${repliedDocId}`);
  return response.data;
};

export const updateRepliedDoc = async (id, formData) => {
    try {
      const response = await axiosInstance.put(`/replyDoc/update/${id}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || error;
    }
  };