import { fetchWithAuth } from './apiClient';

export interface DocumentResponse {
  id: string;
  documentType: string;
  fileName: string;
  verificationStatus: string;
  uploadedAt: string;
  verifiedAt: string | null;
}

export interface DocumentListResponse {
  documents: DocumentResponse[];
}

export interface DocumentAccessResponse {
  documentId: string;
  url: string;
  expiresAt: string;
}

export const documentService = {
  async getMyDocuments(): Promise<DocumentListResponse> {
    return fetchWithAuth('/workers/me/documents');
  },

  async uploadDocument(file: File, documentType: string): Promise<DocumentResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('documentType', documentType);
    
    // fetchWithAuth leaves Content-Type unset for FormData so the browser adds the multipart boundary.
    return fetchWithAuth('/workers/me/documents', { method: 'POST', body: formData });
  },

  async getAccessUrl(documentId: string): Promise<DocumentAccessResponse> {
    return fetchWithAuth(`/workers/me/documents/${documentId}/access`);
  }
};
