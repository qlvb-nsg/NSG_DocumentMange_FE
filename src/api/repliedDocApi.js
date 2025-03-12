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
    console.error("Lỗi không thể lấy được danh sách trả lời văn bản:", error.response?.data || error.message);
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
    console.error("lỗi không lấy được danh sách văn bản dành cho người dùng:", error.response?.data || error.message);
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
    console.error("lỗi không thể trả lời văn bản", error.response?.data || error.message);
    throw error;
  }
};

// Cập nhật trạng thái văn bản
export const processRepliedDoc = async (repliedDocId, action, rejectionReason = null) => {
  try {
    // Kiểm tra tham số đầu vào
    if (!repliedDocId || !action) {
      throw new Error("repliedDocId và action là bắt buộc!");
    }
    if (!["approve", "reject"].includes(action)) {
      throw new Error("Action không hợp lệ. Chỉ chấp nhận 'approve' hoặc 'reject'.");
    }

    // Tạo payload cho request
    const payload = {
      repliedDocId,
      action,
    };

    // Nếu action là "reject" và có rejectionReason, thêm vào payload
    if (action === "reject" && rejectionReason) {
      payload.rejectionReason = rejectionReason;
    }

    // Gửi yêu cầu POST đến API
    const response = await axiosInstance.post("/replyDoc/processReplyDoc", payload);

    // Trả về dữ liệu từ response
    return response.data;
  } catch (error) {
    // Xử lý lỗi chi tiết
    const errorMessage =
      error.response?.data?.message || error.message || "Lỗi không thể cập nhật trạng thái văn bản!";
    console.error("Lỗi trong processRepliedDoc:", errorMessage, error.response?.data || error);
    throw new Error(errorMessage); // Ném lỗi để xử lý ở nơi gọi hàm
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
    console.error("lỗi không thể xóa trả lời văn bản:", error.response?.data || error.message);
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