import axiosInstance from './axiosInstance';

const uploadDocument = async (formData) => {
    const response = await axiosInstance.post(`/documents/upload`, formData, {
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    });
    return response.data;
};

const getAllDocuments = async (page = 1, limit = 10) => {
    const response = await axiosInstance.get(`/documents`, {
        params: { page, limit },
    });
    return response.data;
};

const getNextDocNum = async (docVariantId) => {
    const response = await axiosInstance.get(`/documents/nextdocnum/${docVariantId}`);
    return response.data;
};

const getDocumentsByType = async (docType, page = 1, limit = 10) => {
    const response = await axiosInstance.get(`/documents/${docType}`, {
        params: { page, limit },
    });
    return response.data;
};

const getSortedDocuments = async (docType, filter, month, year, page = 1, limit = 10) => {
    const response = await axiosInstance.get(`/documents/sorted`, {
        params: { docType, filter, month, year, page, limit },
    });
    return response.data;
};

const getDocumentsByUserAndType = async (userId, docType, page = 1, limit = 10) => {
    const response = await axiosInstance.get(`/documents/${userId}/${docType}`, {
        params: { page, limit },
    });
    return response.data;
};

export default {
    uploadDocument,
    getAllDocuments,
    getNextDocNum,
    getDocumentsByType,
    getSortedDocuments,
    getDocumentsByUserAndType,
};