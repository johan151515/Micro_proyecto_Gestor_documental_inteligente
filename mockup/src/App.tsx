import { useCallback, useEffect, useMemo, useState } from "react";
import { AlertCircle, Loader2, RefreshCw } from "lucide-react";
import { INITIAL_SCHEMAS } from "./data/seedDocuments";
import {
  EnterpriseDocument,
  PipelineJob,
  SchemaTemplate,
  SynthesisReport,
  WorkspaceView,
} from "./types/documind";
import { useAuth } from "./context/AuthContext";
import { Sidebar } from "./components/Sidebar";
import { TopBar } from "./components/TopBar";
import { DashboardView } from "./components/DashboardView";
import { RegistryView } from "./components/RegistryView";
import { InspectorPanel } from "./components/InspectorPanel";
import { CategoriesView } from "./components/CategoriesView";
import { PipelineQueueView } from "./components/PipelineQueueView";
import { SchemasView } from "./components/SchemasView";
import { AuditExceptionsView } from "./components/AuditExceptionsView";
import { SynthesisView } from "./components/SynthesisView";
import { ProfileView } from "./components/ProfileView";
import { AdminUsersView } from "./components/AdminUsersView";
import { CommandPalette } from "./components/CommandPalette";
import { IngestModal } from "./components/IngestModal";
import { AuthScreen } from "./components/AuthScreen";
import { ConfirmModal } from "./components/ConfirmModal";
import {
  aiApi,
  ApiCategory,
  ApiDocument,
  ApiSummary,
  categoriesApi,
  documentsApi,
} from "./services/api";

function mapApiDocument(bd: ApiDocument, ownerName: string): EnterpriseDocument {
  const hasText = Boolean(bd.texto_extraido && bd.texto_extraido.trim().length > 0);
  const ext = bd.extension || (bd.nombre_archivo?.includes(".") ? `.${bd.nombre_archivo.split(".").pop()}` : ".pdf");
  const catName = bd.categoria?.nombre || "Sin categoría";

  return {
    id: `DOC-${bd.id}`,
    backendId: bd.id,
    title: bd.titulo,
    description: bd.descripcion || "",
    fileName: bd.nombre_original || bd.nombre_archivo,
    folder: catName,
    categoriaId: bd.categoria_id ?? null,
    categoriaNombre: catName,
    extension: ext,
    mimeType: bd.tipo_mime || bd.tipo_archivo || "application/pdf",
    sizeBytes: bd.tamano,
    usuarioId: bd.usuario_id,
    fechaSubida: bd.fecha_subida,
    hasExtractableText: hasText,
    schemaId: "sch-msa-v3",
    schemaName: catName,
    status: hasText ? "validated" : "warning",
    confidence: hasText ? 99.0 : 50.0,
    pages: 1,
    tokensUsed: bd.texto_extraido ? Math.max(100, Math.round(bd.texto_extraido.length / 4)) : 0,
    sha256Prefix: (bd.nombre_interno || bd.nombre_archivo || "doc").slice(0, 8),
    ingestedAt: bd.fecha_subida,
    owner: ownerName,
    summary: bd.descripcion || (hasText ? bd.texto_extraido!.slice(0, 260) : "Sin texto extraído."),
    rawText: bd.texto_extraido || "",
    documentKind: "contract",
    documentHeaderMeta: {
      issuer: bd.titulo,
      refCode: `DOC-${bd.id}`,
      dateLabel: new Date(bd.fecha_subida).toLocaleDateString("es-CO"),
    },
    fields: [
      {
        key: "titulo",
        label: "Título",
        value: bd.titulo,
        confidence: 100.0,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 15, w: 52, h: 6 },
      },
      {
        key: "archivo",
        label: "Archivo Original",
        value: bd.nombre_original || bd.nombre_archivo,
        confidence: 100.0,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 24, w: 48, h: 5 },
      },
    ],
    riskFlags: [],
  };
}

export default function App() {
  const { user: currentUser, isAuthenticated, isAdmin, loadingAuth, logout } = useAuth();

  const [documents, setDocuments] = useState<EnterpriseDocument[]>([]);
  const [categories, setCategories] = useState<ApiCategory[]>([]);
  const [recentSummaries, setRecentSummaries] = useState<ApiSummary[]>([]);
  const [schemas, setSchemas] = useState<SchemaTemplate[]>(INITIAL_SCHEMAS);
  const [jobs, setJobs] = useState<PipelineJob[]>([]);

  const [loadingData, setLoadingData] = useState(false);
  const [connectionError, setConnectionError] = useState<string | null>(null);

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeView, setActiveView] = useState<WorkspaceView>("dashboard");
  const [activeCategoryId, setActiveCategoryId] = useState<number | null>(null);

  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);
  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [inspectorWidth, setInspectorWidth] = useState(() =>
    typeof window !== "undefined" && window.innerWidth >= 1600 ? 430 : 400
  );

  const [commandOpen, setCommandOpen] = useState(false);
  const [ingestOpen, setIngestOpen] = useState(false);
  const [extractingDocId, setExtractingDocId] = useState<string | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<EnterpriseDocument | null>(null);
  const [deletingDoc, setDeletingDoc] = useState(false);

  const [toast, setToast] = useState<{ type: "success" | "error"; message: string } | null>(null);

  const showToast = useCallback((type: "success" | "error", message: string) => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((curr) => (curr?.message === message ? null : curr));
    }, 4500);
  }, []);

  const loadWorkspaceData = useCallback(async () => {
    if (!isAuthenticated || !currentUser) return;
    setLoadingData(true);
    setConnectionError(null);
    try {
      const [docsList, catsList, sumsList] = await Promise.all([
        documentsApi.list(),
        categoriesApi.list(),
        aiApi.getRecentSummaries(10).catch(() => [] as ApiSummary[]),
      ]);

      const mappedDocs = docsList.map((d) => mapApiDocument(d, currentUser.nombre));
      setDocuments(mappedDocs);
      setCategories(catsList);
      setRecentSummaries(sumsList);

      setSelectedDocId((prev) => {
        if (prev && mappedDocs.some((m) => m.id === prev)) return prev;
        return mappedDocs[0]?.id ?? null;
      });
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "No se pudo establecer conexión con FastAPI / PostgreSQL.";
      setConnectionError(msg);
      showToast("error", msg);
    } finally {
      setLoadingData(false);
    }
  }, [isAuthenticated, currentUser, showToast]);

  useEffect(() => {
    if (isAuthenticated && currentUser) {
      loadWorkspaceData();
    } else {
      setDocuments([]);
      setCategories([]);
      setRecentSummaries([]);
      setSelectedDocId(null);
    }
  }, [isAuthenticated, currentUser?.id, loadWorkspaceData]);

  // Global Cmd+K / Ctrl+K shortcut
  useEffect(() => {
    if (!isAuthenticated) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCommandOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isAuthenticated]);

  const activeCategoryName = useMemo(() => {
    if (activeCategoryId === null) return null;
    return categories.find((c) => c.id === activeCategoryId)?.nombre || null;
  }, [activeCategoryId, categories]);

  const selectedDocument = useMemo(
    () => documents.find((d) => d.id === selectedDocId) ?? null,
    [documents, selectedDocId]
  );

  const counts = useMemo(() => {
    const exceptions = documents.filter((d) => !d.hasExtractableText).length;
    const processing = jobs.filter((j) => j.stage !== "completed" && j.stage !== "failed").length;
    return {
      total: documents.length,
      exceptions,
      processing,
      schemas: schemas.length,
    };
  }, [documents, jobs, schemas]);

  const refreshCategoriesOnly = async () => {
    try {
      const cats = await categoriesApi.list();
      setCategories(cats);
      await loadWorkspaceData();
    } catch (err: unknown) {
      showToast("error", err instanceof Error ? err.message : "Error al refrescar categorías.");
    }
  };

  const handleUploadSuccess = async (createdApiDoc: ApiDocument) => {
    await loadWorkspaceData();
    const newId = `DOC-${createdApiDoc.id}`;
    setSelectedDocId(newId);
    setInspectorOpen(true);
    setActiveView("registry");
    showToast("success", `Documento "${createdApiDoc.titulo}" guardado en PostgreSQL.`);
  };

  const handleDownloadDocument = async (doc: EnterpriseDocument) => {
    if (!doc.backendId) return;
    try {
      await documentsApi.download(doc.backendId, doc.fileName);
    } catch (err: unknown) {
      showToast("error", err instanceof Error ? err.message : "Error al descargar el documento.");
    }
  };

  const handleConfirmDeleteDocument = async () => {
    if (!deleteTarget?.backendId || deletingDoc) return;
    setDeletingDoc(true);
    try {
      await documentsApi.delete(deleteTarget.backendId);
      const deletedTitle = deleteTarget.title;
      setDeleteTarget(null);
      await loadWorkspaceData();
      showToast("success", `Documento "${deletedTitle}" eliminado de PostgreSQL y disco.`);
    } catch (err: unknown) {
      showToast("error", err instanceof Error ? err.message : "No se pudo eliminar el documento.");
    } finally {
      setDeletingDoc(false);
    }
  };

  const handleUpdateDocumentMeta = async (
    docId: string,
    payload: { titulo: string; descripcion: string; categoria_id: number | null }
  ) => {
    const target = documents.find((d) => d.id === docId);
    if (!target?.backendId) return;
    try {
      await documentsApi.update(target.backendId, payload);
      await loadWorkspaceData();
      showToast("success", "Metadatos del documento actualizados en PostgreSQL.");
    } catch (err: unknown) {
      showToast("error", err instanceof Error ? err.message : "Error al actualizar metadatos.");
      throw err;
    }
  };

  const handleRefreshDocumentText = async (doc: EnterpriseDocument) => {
    if (!doc.backendId) return;
    setExtractingDocId(doc.id);
    try {
      const res = await documentsApi.extractText(doc.backendId);
      await loadWorkspaceData();
      showToast("success", res.mensaje || "Texto extraído con PyMuPDF.");
    } catch (err: unknown) {
      showToast("error", err instanceof Error ? err.message : "No se pudo extraer el texto PDF.");
    } finally {
      setExtractingDocId(null);
    }
  };

  const handleAskQuestion = async (doc: EnterpriseDocument, question: string) => {
    if (!doc.backendId) {
      throw new Error("El documento no tiene un ID válido en PostgreSQL.");
    }
    const res = await aiApi.ask(doc.backendId, question);
    const timestamp = new Date().toLocaleTimeString("es-CO", { hour: "2-digit", minute: "2-digit" });
    setDocuments((prev) =>
      prev.map((d) =>
        d.id === doc.id
          ? {
              ...d,
              qaHistory: [
                { question: res.pregunta, answer: res.respuesta, timestamp },
                ...(d.qaHistory || []),
              ],
            }
          : d
      )
    );
  };

  const handleSynthesize = async (
    selectedDocs: EnterpriseDocument[],
    mode: string,
    customPrompt?: string
  ): Promise<SynthesisReport> => {
    const ids = selectedDocs.map((d) => d.backendId).filter((id): id is number => Boolean(id));
    if (ids.length === 0) {
      throw new Error("Selecciona documentos válidos de PostgreSQL.");
    }
    const data = await aiApi.synthesize(ids, mode, customPrompt);
    return {
      headline: data.headline,
      executiveBrief: data.executiveBrief,
      keyFindings: (data.keyFindings || []).map((findingText) => {
        const parts = findingText.split(":");
        return {
          title: parts.length > 1 ? parts[0].trim() : "Hallazgo Analítico",
          detail: parts.length > 1 ? parts.slice(1).join(":").trim() : findingText,
          severity: "low",
          sourceDocs: selectedDocs.map((d) => d.id),
        };
      }),
      recommendedActions: data.actionItems || [],
      generatedAt: data.generatedAt,
      documentIds: selectedDocs.map((d) => d.id),
    };
  };

  // Loading session state
  if (loadingAuth) {
    return (
      <div className="h-screen w-screen bg-[#0b0f19] text-[#dae2fd] flex flex-col items-center justify-center gap-3">
        <Loader2 className="w-7 h-7 animate-spin text-[#4f46e5]" />
        <span className="text-[13px] text-[#94a3b8]">Verificando sesión con FastAPI...</span>
      </div>
    );
  }

  // Protected route gate: show Login / Register screen when unauthenticated
  if (!isAuthenticated || !currentUser) {
    return <AuthScreen />;
  }

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[#0b0f19] text-[#dae2fd]">
      {/* Left Navigation Sidebar */}
      <Sidebar
        collapsed={sidebarCollapsed}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        activeView={activeView}
        onSelectView={setActiveView}
        activeCategoryId={activeCategoryId}
        onSelectCategory={setActiveCategoryId}
        categories={categories}
        counts={counts}
        currentUser={currentUser}
        onOpenProfile={() => setActiveView("profile")}
        onLogout={() => {
          logout();
          showToast("success", "Sesión cerrada correctamente.");
        }}
      />

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        <TopBar
          activeView={activeView}
          activeCategoryName={activeCategoryName}
          inspectorOpen={inspectorOpen}
          showInspectorToggle={activeView === "registry"}
          onToggleInspector={() => setInspectorOpen((o) => !o)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenCommandPalette={() => setCommandOpen(true)}
          onOpenIngestModal={() => setIngestOpen(true)}
        />

        {/* Offline / Backend Connection Error Banner */}
        {connectionError && (
          <div className="px-4 py-2.5 bg-rose-500/15 border-b border-rose-500/30 flex items-center justify-between gap-3 text-[12px] text-[#ffb4ab] shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span className="truncate">{connectionError}</span>
            </div>
            <button
              type="button"
              onClick={loadWorkspaceData}
              className="h-7 px-2.5 rounded bg-rose-500/20 hover:bg-rose-500/30 text-white text-[11px] font-medium flex items-center gap-1 shrink-0"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Reintentar</span>
            </button>
          </div>
        )}

        {/* Active View */}
        <main className="flex-1 flex min-h-0 overflow-hidden relative">
          {activeView === "dashboard" && (
            <DashboardView
              currentUser={currentUser}
              documents={documents}
              categories={categories}
              recentSummaries={recentSummaries}
              loadingData={loadingData}
              onNavigateView={setActiveView}
              onSelectDocument={(doc) => {
                setSelectedDocId(doc.id);
                setInspectorOpen(true);
                setActiveView("registry");
              }}
              onOpenIngestModal={() => setIngestOpen(true)}
            />
          )}

          {activeView === "registry" && (
            <>
              <RegistryView
                documents={documents}
                categories={categories}
                activeCategoryId={activeCategoryId}
                onChangeCategoryFilter={setActiveCategoryId}
                selectedDocId={selectedDocId}
                loadingData={loadingData}
                onSelectDoc={(doc) => {
                  setSelectedDocId(doc.id);
                  setInspectorOpen(true);
                }}
                onDownloadDoc={handleDownloadDocument}
                onRequestDeleteDoc={(doc) => setDeleteTarget(doc)}
                onOpenIngestModal={() => setIngestOpen(true)}
              />

              {inspectorOpen && (
                <InspectorPanel
                  document={selectedDocument}
                  categories={categories}
                  width={inspectorWidth}
                  onResizeWidth={setInspectorWidth}
                  onClose={() => setInspectorOpen(false)}
                  onUpdateDocumentMeta={handleUpdateDocumentMeta}
                  onRefreshDocumentText={handleRefreshDocumentText}
                  onDownloadDocument={handleDownloadDocument}
                  onAskQuestion={handleAskQuestion}
                  onRequestDeleteDocument={(doc) => setDeleteTarget(doc)}
                  onNotify={showToast}
                  onSummaryGenerated={loadWorkspaceData}
                  isExtracting={extractingDocId === selectedDocument?.id}
                />
              )}
            </>
          )}

          {activeView === "categories" && (
            <CategoriesView
              categories={categories}
              isAdmin={isAdmin}
              onRefreshCategories={refreshCategoriesOnly}
              onFilterByCategory={(catId) => {
                setActiveCategoryId(catId);
                setActiveView("registry");
              }}
              onNotify={showToast}
            />
          )}

          {activeView === "pipelines" && (
            <PipelineQueueView
              categories={categories}
              jobs={jobs}
              onAddJob={(job) => setJobs((prev) => [job, ...prev])}
              onUpdateJob={(jobId, patch) =>
                setJobs((prev) => prev.map((j) => (j.id === jobId ? { ...j, ...patch } : j)))
              }
              onUploadCompleted={handleUploadSuccess}
              onInspectDocument={(docId) => {
                setSelectedDocId(docId);
                setInspectorOpen(true);
                setActiveView("registry");
              }}
            />
          )}

          {activeView === "schemas" && (
            <SchemasView
              schemas={schemas}
              onUpdateThreshold={(schemaId, threshold) =>
                setSchemas((prev) =>
                  prev.map((s) =>
                    s.id === schemaId ? { ...s, confidenceThreshold: threshold } : s
                  )
                )
              }
              onAddSchema={(created) => {
                setSchemas((prev) => [created, ...prev]);
                showToast("success", `Esquema "${created.name}" agregado.`);
              }}
            />
          )}

          {activeView === "audit" && (
            <AuditExceptionsView
              documents={documents}
              onSelectDocForInspector={(doc) => {
                setSelectedDocId(doc.id);
                setInspectorOpen(true);
                setActiveView("registry");
              }}
              onUpdateField={() => {}}
              onApproveDocument={() => {}}
              onReExtractDocument={handleRefreshDocumentText}
            />
          )}

          {activeView === "synthesis" && (
            <SynthesisView documents={documents} onSynthesize={handleSynthesize} />
          )}

          {activeView === "profile" && <ProfileView onNotify={showToast} />}

          {activeView === "admin" && <AdminUsersView onNotify={showToast} />}

          {/* Action Toast */}
          {toast && (
            <div
              role="status"
              className={`fixed bottom-4 right-4 z-50 px-3.5 py-2.5 rounded-lg border text-[12px] font-medium shadow-xl max-w-sm ${
                toast.type === "error"
                  ? "bg-[#1e293b] border-rose-500/40 text-[#ffb4ab]"
                  : "bg-[#1e293b] border-emerald-500/35 text-[#6ffbbe]"
              }`}
            >
              {toast.message}
            </div>
          )}
        </main>
      </div>

      {/* Cmd+K Command Palette */}
      <CommandPalette
        open={commandOpen}
        onClose={() => setCommandOpen(false)}
        documents={documents}
        schemas={schemas}
        isAdmin={isAdmin}
        onSelectDocument={(doc) => {
          setSelectedDocId(doc.id);
          setInspectorOpen(true);
          setActiveView("registry");
        }}
        onNavigateView={setActiveView}
      />

      {/* Real PDF Upload Modal */}
      <IngestModal
        open={ingestOpen}
        onClose={() => setIngestOpen(false)}
        categories={categories}
        onUploadSuccess={handleUploadSuccess}
      />

      {/* Delete Document Confirmation Modal */}
      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Eliminar Documento Permanentemente"
        message={`¿Estás seguro de eliminar el documento "${deleteTarget?.title}" (${deleteTarget?.fileName})? Esta acción eliminará su registro y resúmenes en PostgreSQL y borrará el archivo físico del servidor.`}
        confirmLabel="Eliminar Documento"
        loading={deletingDoc}
        onConfirm={handleConfirmDeleteDocument}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
