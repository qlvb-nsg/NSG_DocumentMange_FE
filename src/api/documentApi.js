import axiosInstance from './axiosInstance';

export const uploadDocument = async (formData) => {
    const response = await axiosInstance.post(`/documents/upload`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response.data;
};

export const getAllDocuments = async (page = 1, limit = 10) => {
    const response = await axiosInstance.get(`/documents`, {
        params: { page, limit },
    });
    return response.data;
};

export const getNextDocNum = async (docVariantId) => {
    const response = await axiosInstance.get(`/documents/nextdocnum/${docVariantId}`);
    return response.data;
};

export const getDocumentsByType = async (docType, page = 1, limit = 10) => {
    const response = await axiosInstance.get(`/documents/${docType}`, {
        params: { page, limit },
    });
    return response.data;
};

export const getSortedDocuments = async (docType, filter, month, year, page = 1, limit = 10) => {
    const response = await axiosInstance.get(`/documents/sorted`, {
        params: { docType, filter, month, year, page, limit },
    });
    return response.data;
};

export const getDocumentsByUserAndType = async (userId, docType, page = 1, limit = 10) => {
    const response = await axiosInstance.get(`/documents/${userId}/${docType}`, {
        params: { page, limit },
    });
    return response.data;
};

