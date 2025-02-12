import axiosInstance from './axiosInstance';


export const getAllDocVariants = async () => {
    try {
        const response = await axiosInstance.get(`/docVariants/getAll`);
        return response.data.allDocVariants;
    } catch (error) {
        console.error("Lỗi khi lấy danh sách document variants:", error);
        return [];
    }
};

export const createDocVariant = async (docVariantName) => {
    try {
        const response = await axiosInstance.post(`/docVariants/create`, { docVariantName });
        return response.data;
    } catch (error) {
        console.error("Lỗi khi tạo document variant:", error);
        return { error: error.response?.data?.message || "Lỗi không xác định" };
    }
};

export const updateDocVariant = async (docVariantID, docVariantName) => {
    try {
        const response = await axiosInstance.post(`/docVariants/update`, { docVariantID, docVariantName });
        return response.data;
    } catch (error) {
        console.error("Lỗi khi cập nhật document variant:", error);
        return { error: error.response?.data?.message || "Lỗi không xác định" };
    }
};

export const deleteDocVariant = async (docVariantID) => {
    try {
        const response = await axiosInstance.post(`/docVariants/delete`, { docVariantID });
        return response.data;
    } catch (error) {
        console.error("Lỗi khi xóa document variant:", error);
        return { error: error.response?.data?.message || "Lỗi không xác định" };
    }
};
