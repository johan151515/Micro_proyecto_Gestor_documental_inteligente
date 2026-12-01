import { apiRequest } from "./apiClient";

export interface ApiSummary {
  id: number;
  documento_id: number;
  usuario_id?: number | null;
  documento_titulo?: string | null;
  resumen: string;
  modelo_ia: string;
  estado: string;
  fecha_generacion: string;
}

export interface ApiAiStatus {
  gemini_configured: boolean;
  model: string;
  provider: string;
  fallback_available: boolean;
}

export interface ApiQAResponse {
  documento_id: number;
  pregunta: string;
  respuesta: string;
  modelo_ia: string;
  fecha: string;
}

export interface ApiSynthesisResponse {
  headline: string;
  executiveBrief: string;
  keyFindings: string[];
  actionItems: string[];
  generatedAt: string;
  documentIds: number[];
}

export const aiService = {
  async getStatus(): Promise<ApiAiStatus> {
    return apiRequest<ApiAiStatus>("/ai/status");
  },

  async summarize(documentId: number, customPrompt?: string): Promise<ApiSummary> {
    return apiRequest<ApiSummary>(`/ai/documents/${documentId}/summarize`, {
      method: "POST",
      body: JSON.stringify({
        documento_id: documentId,
        prompt_personalizado: customPrompt?.trim() || null,
      }),
    });
  },

  async getSummaries(documentId: number): Promise<ApiSummary[]> {
    return apiRequest<ApiSummary[]>(`/ai/documents/${documentId}/summaries`);
  },

  async getRecentSummaries(limit = 10): Promise<ApiSummary[]> {
    return apiRequest<ApiSummary[]>(`/ai/summaries?limit=${limit}`);
  },

  async ask(documentId: number, pregunta: string): Promise<ApiQAResponse> {
    return apiRequest<ApiQAResponse>(`/ai/documents/${documentId}/ask`, {
      method: "POST",
      body: JSON.stringify({ documento_id: documentId, pregunta }),
    });
  },

  async synthesize(
    documentIds: number[],
    mode = "executive",
    customPrompt?: string
  ): Promise<ApiSynthesisResponse> {
    return apiRequest<ApiSynthesisResponse>("/ai/synthesize", {
      method: "POST",
      body: JSON.stringify({
        document_ids: documentIds,
        mode,
        custom_prompt: customPrompt?.trim() || null,
      }),
    });
  },

  async extractSchemaFields(payload: {
    title: string;
    schemaName: string;
    schemaFields: unknown[];
    textContent?: string;
    imageBase64?: string;
    mimeType?: string;
  }) {
    return apiRequest<{
      overallConfidence?: number;
      summary?: string;
      ocrTranscript?: string;
      fields?: unknown[];
      riskFlags?: unknown[];
    }>("/documents/extract", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },
};
