import { fetchWithAuth } from './apiClient';
import { supabase } from './supabaseClient';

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
    return fetchWithAuth('/api/v1/workers/me/documents');
  },

  async uploadDocument(file: File, documentType: string): Promise<DocumentResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('documentType', documentType);
    
    // We can't use fetchWithAuth directly since it sends JSON by default for non-GET requests.
    // So we'll get the token and use native fetch.
    const { data: { session } } = await supabase.auth.getSession();
    const token = session?.access_token;
    
    // API_BASE_URL resolution (same as apiClient)
    const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080/api/v1';

    const response = await fetch(`${API_BASE_URL}/workers/me/documents`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`
      },
      body: formData
    });
    
    if (!response.ok) {
      throw new Error('Failed to upload document');
    }
    
    return response.json();
  },

  async getAccessUrl(documentId: string): Promise<DocumentAccessResponse> {
    return fetchWithAuth(`/api/v1/workers/me/documents/${documentId}/access`);
  }
};
