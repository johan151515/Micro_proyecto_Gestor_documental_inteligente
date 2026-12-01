/**
 * Re-exportación unificada de servicios modulares para DocuMind Enterprise.
 */

export * from "./apiClient";
export { authService as authApi } from "./authService";
export { categoryService as categoriesApi, type ApiCategory } from "./categoryService";
export { documentService as documentsApi, type ApiDocument, type ExtractionResult } from "./documentService";
export { aiService as aiApi, type ApiSummary, type ApiAiStatus, type ApiQAResponse, type ApiSynthesisResponse } from "./aiService";
export { userService as usersApi, type UserUpdatePayload, type UserCreateAdminPayload } from "./userService";
export { auditService as auditApi, type ApiAuditLog } from "./auditService";
