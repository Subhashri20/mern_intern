import API from '@/services/api';

const getAuthHeaders = () => {
  const token = sessionStorage.getItem('chatToken');
  return token ? { Authorization: `Bearer ${token}` } : {};
};

export const uploadPdf = async (file, onUploadProgress) => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await API.post('/api/pdf/upload', formData, {
    headers: {
      ...getAuthHeaders(),
    },
    onUploadProgress,
  });
  return response.data;
};

export const getPdfDocuments = async () => {
  const response = await API.get('/api/pdf/documents', {
    headers: getAuthHeaders(),
  });
  return response.data;
};

export const deletePdfDocument = async (documentId) => {
  const response = await API.delete(`/api/pdf/documents/${documentId}`, {
    headers: getAuthHeaders(),
  });
  return response.data;
};

export const askPdfQuestion = async (documentId, question) => {
  const response = await API.post(
    `/api/pdf/chat/${documentId}`,
    { question },
    {
      headers: getAuthHeaders(),
    }
  );
  return response.data;
};

export const getPdfChatHistory = async (documentId) => {
  const response = await API.get(`/api/pdf/chat/${documentId}/history`, {
    headers: getAuthHeaders(),
  });
  return response.data;
};
