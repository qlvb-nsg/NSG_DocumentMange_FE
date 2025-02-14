import axiosInstance from './axiosInstance';

export const uploadDocument = async (formData) => {
    const response = await axiosInstance.post(`/documents/upload`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response.data;
};

export const getAllDocuments = async (page = 1, limit = 10, sentBy) => {
    if (!sentBy) {
        throw new Error("sentBy is required");
    }

    const response = await axiosInstance.get(`/documents`, {
        params: { page, limit, sentBy },
    });

    return response.data;
};

export const getNextDocNum = async (docVariantId, year) => {
    const response = await axiosInstance.get(`/documents/nextdocnum/${docVariantId}/${year}`);
    return response.data;
};



export const getDocumentsByType = async (docType, page = 1, limit = 10) => {
    const response = await axiosInstance.get(`/documents/${docType}`, {
        params: { page, limit },
    });
    return response.data;
};  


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
        console.error('Error fetching documents:', error);
        throw error;
    }
};
