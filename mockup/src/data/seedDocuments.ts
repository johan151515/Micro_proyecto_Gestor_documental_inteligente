import { EnterpriseDocument, SchemaTemplate } from "../types/documind";

export const INITIAL_SCHEMAS: SchemaTemplate[] = [
  {
    id: "sch-msa-v3",
    name: "Contrato Marco de Servicios",
    folder: "Legal Contracts",
    version: "3.2",
    confidenceThreshold: 92.0,
    documentCount: 4,
    avgAccuracy: 97.8,
    description: "Extrae partes contratantes, ley aplicable, topes de responsabilidad, ventanas de renovación y acuerdos SLA.",
    fields: [
      { key: "counterparty_name", label: "Entidad Legal Contraparte", type: "string", required: true },
      { key: "effective_date", label: "Fecha de Entrada en Vigor", type: "date", required: true },
      { key: "contract_value", label: "Valor Anual del Contrato", type: "currency", required: true },
      { key: "liability_cap", label: "Límite de Responsabilidad", type: "string", required: true },
      { key: "governing_law", label: "Jurisdicción Aplicable", type: "string", required: true },
      { key: "renewal_notice_days", label: "Plazo de Preaviso de Renovación", type: "string", required: false },
    ],
  },
  {
    id: "sch-inv-v2",
    name: "Factura Comercial de Proveedor",
    folder: "Vendor Invoices",
    version: "2.4",
    confidenceThreshold: 95.0,
    documentCount: 3,
    avgAccuracy: 94.6,
    description: "Identifica NIF/CIF del proveedor, referencia de PO, subtotales, tipos impositivos y plazos de pago neto.",
    fields: [
      { key: "vendor_name", label: "Razón Social del Proveedor", type: "string", required: true },
      { key: "invoice_number", label: "Referencia de Factura", type: "identifier", required: true },
      { key: "po_number", label: "Orden de Compra (PO)", type: "identifier", required: true },
      { key: "subtotal_amount", label: "Base Imponible (Subtotal)", type: "currency", required: true },
      { key: "total_due", label: "Monto Total a Pagar", type: "currency", required: true },
      { key: "payment_terms", label: "Condiciones de Pago", type: "string", required: true },
    ],
  },
  {
    id: "sch-fin-qtr",
    name: "Balance Financiero Trimestral",
    folder: "Financial Statements",
    version: "1.9",
    confidenceThreshold: 94.0,
    documentCount: 2,
    avgAccuracy: 98.5,
    description: "Normaliza equivalentes de efectivo bajo NIIF/GAAP, activos corrientes, pasivo circulante y cifras de EBITDA.",
    fields: [
      { key: "reporting_entity", label: "Entidad Emisora del Reporte", type: "string", required: true },
      { key: "fiscal_period", label: "Cierre del Ejercicio Fiscal", type: "date", required: true },
      { key: "total_assets", label: "Activos Totales", type: "currency", required: true },
      { key: "total_liabilities", label: "Pasivos Totales", type: "currency", required: true },
      { key: "operating_ebitda", label: "EBITDA Ajustado", type: "currency", required: true },
      { key: "auditor_opinion", label: "Dictamen del Auditor Externo", type: "string", required: false },
    ],
  },
  {
    id: "sch-soc2-type2",
    name: "Informe de Cumplimiento SOC-2 Tipo II",
    folder: "Compliance Filings",
    version: "2.1",
    confidenceThreshold: 90.0,
    documentCount: 2,
    avgAccuracy: 91.4,
    description: "Verifica criterios de servicios de confianza, periodos de auditoría, número de excepciones y dictamen de firma CPA.",
    fields: [
      { key: "service_org", label: "Organización Evaluada", type: "string", required: true },
      { key: "audit_firm", label: "Firma Auditora CPA Independiente", type: "string", required: true },
      { key: "audit_period", label: "Periodo de Observación", type: "string", required: true },
      { key: "trust_criteria", label: "Criterios de Confianza Evaluados", type: "string", required: true },
      { key: "exceptions_noted", label: "Número de Excepciones Detectadas", type: "string", required: true },
    ],
  },
];

export const INITIAL_DOCUMENTS: EnterpriseDocument[] = [
  {
    id: "DOC-8841",
    title: "Contrato Marco de Servicios de Infraestructura Cloud Northstar",
    fileName: "northstar_cloud_msa_2026_executed.pdf",
    folder: "Legal Contracts",
    schemaId: "sch-msa-v3",
    schemaName: "Contrato Marco de Servicios",
    status: "validated",
    confidence: 99.2,
    pages: 18,
    tokensUsed: 14820,
    sha256Prefix: "7f9a3e21b804",
    ingestedAt: "2026-11-13 05:42 UTC",
    owner: "Elena Rostova",
    documentKind: "contract",
    documentHeaderMeta: {
      issuer: "Northstar Cloud Systems Inc.",
      refCode: "MSA-2026-NS-041",
      dateLabel: "Firmado 04 Nov, 2026",
    },
    summary:
      "Contrato Marco de Servicios a 36 meses plenamente formalizado con Northstar Cloud Systems Inc. con un compromiso anual de $480,000 USD para clústeres dedicados de Kubernetes y almacenamiento seguro. Límite de responsabilidad civil de 12 meses de tarifas facturadas, jurisdicción de Delaware y preaviso de no renovación de 60 días.",
    rawText: `MASTER SERVICES AGREEMENT (REF: MSA-2026-NS-041)
This Master Services Agreement ("Agreement") is entered into as of November 4, 2026 ("Effective Date"), by and between Meridian Financial Holdings ("Customer") and Northstar Cloud Systems Inc., a Delaware corporation ("Provider").
1. COMMERCIAL COMMITMENT: Customer commits to an Annual Contract Value of $480,000.00 USD across three consecutive 12-month service terms.
2. LIMITATION OF LIABILITY: Neither party's aggregate liability shall exceed 12 months trailing fees paid prior to the claim event.
3. GOVERNING LAW: This Agreement shall be governed by the laws of the State of Delaware, excluding conflict of law principles.
4. TERM & RENEWAL: Automatically renews for 12-month periods unless either party delivers written notice at least 60 days prior to expiration.`,
    fields: [
      {
        key: "counterparty_name",
        label: "Entidad Legal Contraparte",
        value: "Northstar Cloud Systems Inc.",
        confidence: 99.7,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 21, w: 46, h: 6 },
      },
      {
        key: "effective_date",
        label: "Fecha de Entrada en Vigor",
        value: "2026-11-04",
        confidence: 99.4,
        status: "validated",
        page: 1,
        bbox: { x: 56, y: 21, w: 34, h: 6 },
      },
      {
        key: "contract_value",
        label: "Valor Anual del Contrato",
        value: "$480,000.00",
        confidence: 99.8,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 36, w: 42, h: 7 },
      },
      {
        key: "liability_cap",
        label: "Límite de Responsabilidad",
        value: "12 meses de tarifas facturadas",
        confidence: 98.6,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 50, w: 62, h: 7 },
      },
      {
        key: "governing_law",
        label: "Jurisdicción Aplicable",
        value: "Estado de Delaware",
        confidence: 99.5,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 64, w: 38, h: 6 },
      },
      {
        key: "renewal_notice_days",
        label: "Plazo de Preaviso de Renovación",
        value: "60 días previos a la expiración",
        confidence: 98.2,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 78, w: 54, h: 6 },
      },
    ],
    riskFlags: [
      {
        severity: "low",
        clause: "Sección 4 — Renovación Automática",
        explanation: "Plazo límite de renuncia de 60 días vence el 5 de septiembre de 2029; se sugiere programar recordatorio en calendario.",
      },
    ],
  },
  {
    id: "DOC-8840",
    title: "Factura de Transporte Vanguard Logistics #INV-90412",
    fileName: "vanguard_freight_inv_90412_scan.pdf",
    folder: "Vendor Invoices",
    schemaId: "sch-inv-v2",
    schemaName: "Factura Comercial de Proveedor",
    status: "warning",
    confidence: 86.4,
    pages: 2,
    tokensUsed: 3410,
    sha256Prefix: "c21d8a40e912",
    ingestedAt: "2026-11-13 05:19 UTC",
    owner: "Marcus Vance",
    documentKind: "invoice",
    documentHeaderMeta: {
      issuer: "Vanguard Global Logistics Ltd.",
      refCode: "INV-90412",
      dateLabel: "Emitida 11 Nov, 2026",
    },
    summary:
      "Factura escaneada de transporte de carga comercial de Vanguard Global Logistics Ltd. por un total de $38,490.00 contra PO-2026-4418. Un recargo manual aduanero y un sello inclinado redujeron la confianza OCR en el total a pagar y la orden de compra; requiere verificación humana previa a liquidación ERP.",
    rawText: `COMMERCIAL INVOICE — VANGUARD GLOBAL LOGISTICS LTD.
Invoice Reference: INV-90412
Purchase Order ID: PO-2026-4418
Subtotal (Pre-Tax): $35,200.00
Customs & Fuel Surcharge (stamped adjustment): $3,290.00
Total Amount Due: $38,490.00
Payment Terms: Net 45 Days from Receipt`,
    fields: [
      {
        key: "vendor_name",
        label: "Razón Social del Proveedor",
        value: "Vanguard Global Logistics Ltd.",
        confidence: 98.9,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 18, w: 52, h: 6 },
      },
      {
        key: "invoice_number",
        label: "Referencia de Factura",
        value: "INV-90412",
        confidence: 97.6,
        status: "validated",
        page: 1,
        bbox: { x: 64, y: 18, w: 28, h: 6 },
      },
      {
        key: "po_number",
        label: "Orden de Compra (PO)",
        value: "PO-2026-4418",
        confidence: 74.2,
        status: "warning",
        page: 1,
        bbox: { x: 8, y: 31, w: 36, h: 6 },
      },
      {
        key: "subtotal_amount",
        label: "Base Imponible (Subtotal)",
        value: "$35,200.00",
        confidence: 96.4,
        status: "validated",
        page: 1,
        bbox: { x: 54, y: 52, w: 36, h: 7 },
      },
      {
        key: "total_due",
        label: "Monto Total a Pagar",
        value: "$38,490.00",
        confidence: 68.5,
        status: "warning",
        page: 1,
        bbox: { x: 54, y: 69, w: 36, h: 8 },
      },
      {
        key: "payment_terms",
        label: "Condiciones de Pago",
        value: "Neto 45 Días",
        confidence: 94.8,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 82, w: 34, h: 6 },
      },
    ],
    riskFlags: [
      {
        severity: "high",
        clause: "Solapamiento de Sello y Monto Total",
        explanation: "Sello aduanero rojo solapa el dígito '8' en $38,490.00 (68.5% confianza). Verificar contra PO-2026-4418.",
      },
      {
        severity: "medium",
        clause: "Mancha en Número de PO",
        explanation: "El dígito final '8' en PO-2026-4418 presenta bajo contraste en escaneo térmico.",
      },
    ],
  },
  {
    id: "DOC-8839",
    title: "Balance Consolidado del Tercer Trimestre Q3 2026",
    fileName: "meridian_q3_2026_balance_sheet_gaap.pdf",
    folder: "Financial Statements",
    schemaId: "sch-fin-qtr",
    schemaName: "Balance Financiero Trimestral",
    status: "validated",
    confidence: 99.6,
    pages: 12,
    tokensUsed: 11240,
    sha256Prefix: "09b41fc73a55",
    ingestedAt: "2026-11-13 04:55 UTC",
    owner: "Priya Nair",
    documentKind: "financial",
    documentHeaderMeta: {
      issuer: "Meridian Financial Holdings Corp.",
      refCode: "FIN-Q3-2026-GAAP",
      dateLabel: "Periodo Cerrado 30 Sep, 2026",
    },
    summary:
      "Balance general consolidado bajo normas GAAP del tercer trimestre Q3 2026 no auditado de Meridian Financial Holdings Corp. Los activos totales ascienden a $142,850,000 frente a $58,410,000 de pasivos totales, reportando un EBITDA ajustado de $19,640,000 con dictamen de revisión favorable sin salvedades de Deloitte & Touche LLP.",
    rawText: `CONSOLIDATED BALANCE SHEET — MERIDIAN FINANCIAL HOLDINGS CORP.
Fiscal Period End: September 30, 2026 (Q3 FY2026)
Total Assets: $142,850,000
Total Liabilities: $58,410,000
Adjusted EBITDA (Q3): $19,640,000
Auditor Attestation: Unqualified Review Opinion — Deloitte & Touche LLP`,
    fields: [
      {
        key: "reporting_entity",
        label: "Entidad Emisora del Reporte",
        value: "Meridian Financial Holdings Corp.",
        confidence: 99.9,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 17, w: 56, h: 6 },
      },
      {
        key: "fiscal_period",
        label: "Cierre del Ejercicio Fiscal",
        value: "2026-09-30",
        confidence: 99.8,
        status: "validated",
        page: 1,
        bbox: { x: 66, y: 17, w: 26, h: 6 },
      },
      {
        key: "total_assets",
        label: "Activos Totales",
        value: "$142,850,000",
        confidence: 99.7,
        status: "validated",
        page: 1,
        bbox: { x: 52, y: 36, w: 38, h: 7 },
      },
      {
        key: "total_liabilities",
        label: "Pasivos Totales",
        value: "$58,410,000",
        confidence: 99.5,
        status: "validated",
        page: 1,
        bbox: { x: 52, y: 50, w: 38, h: 7 },
      },
      {
        key: "operating_ebitda",
        label: "EBITDA Ajustado",
        value: "$19,640,000",
        confidence: 99.4,
        status: "validated",
        page: 1,
        bbox: { x: 52, y: 65, w: 38, h: 7 },
      },
      {
        key: "auditor_opinion",
        label: "Dictamen del Auditor Externo",
        value: "Sin Salvedades — Deloitte & Touche LLP",
        confidence: 99.2,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 80, w: 68, h: 6 },
      },
    ],
    riskFlags: [],
  },
  {
    id: "DOC-8837",
    title: "Atestación de Cumplimiento SOC-2 Tipo II Kestrel Security",
    fileName: "kestrel_soc2_type2_2026_report.pdf",
    folder: "Compliance Filings",
    schemaId: "sch-soc2-type2",
    schemaName: "Informe de Cumplimiento SOC-2 Tipo II",
    status: "warning",
    confidence: 88.9,
    pages: 44,
    tokensUsed: 26400,
    sha256Prefix: "5e82d910f4c3",
    ingestedAt: "2026-11-12 22:14 UTC",
    owner: "Elena Rostova",
    documentKind: "compliance",
    documentHeaderMeta: {
      issuer: "Schellman & Company, LLC",
      refCode: "SOC2-2026-KSL",
      dateLabel: "01 Oct, 2025 – 30 Sep, 2026",
    },
    summary:
      "Atestación de auditoría SOC-2 Tipo II para Kestrel Security Platforms cubriendo principios de Seguridad, Disponibilidad y Confidencialidad. Se notificaron dos excepciones de control de acceso bajo CC6.2; las notas de remediación requieren visto bueno del área de auditoría.",
    rawText: `INDEPENDENT SERVICE AUDITOR'S REPORT (SOC-2 TYPE II)
Service Organization: Kestrel Security Platforms, Inc.
Independent CPA Firm: Schellman & Company, LLC
Observation Window: October 1, 2025 – September 30, 2026
Trust Services Criteria: Security, Availability, Confidentiality
Control Exceptions Count: 2 Exceptions Noted (CC6.2 Offboarding SLA)`,
    fields: [
      {
        key: "service_org",
        label: "Organización Evaluada",
        value: "Kestrel Security Platforms, Inc.",
        confidence: 99.1,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 20, w: 54, h: 6 },
      },
      {
        key: "audit_firm",
        label: "Firma Auditora CPA Independiente",
        value: "Schellman & Company, LLC",
        confidence: 98.4,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 34, w: 48, h: 6 },
      },
      {
        key: "audit_period",
        label: "Periodo de Observación",
        value: "01 Oct, 2025 – 30 Sep, 2026",
        confidence: 96.8,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 48, w: 52, h: 6 },
      },
      {
        key: "trust_criteria",
        label: "Criterios de Confianza Evaluados",
        value: "Seguridad, Disponibilidad, Confidencialidad",
        confidence: 95.3,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 62, w: 62, h: 6 },
      },
      {
        key: "exceptions_noted",
        label: "Número de Excepciones Detectadas",
        value: "2 Excepciones (CC6.2 Baja de Cuentas)",
        confidence: 76.4,
        status: "warning",
        page: 1,
        bbox: { x: 8, y: 77, w: 58, h: 7 },
      },
    ],
    riskFlags: [
      {
        severity: "medium",
        clause: "Control CC6.2 — Revocación Oportuna de Accesos",
        explanation: "2 cuentas de contratistas permanecieron activas 36h tras la finalización del contrato; remediación adjunta en p. 38.",
      },
    ],
  },
  {
    id: "DOC-8835",
    title: "Acuerdo Marco de Suministro Apex Semiconductor",
    fileName: "apex_semi_supply_msa_amendment_4.pdf",
    folder: "Legal Contracts",
    schemaId: "sch-msa-v3",
    schemaName: "Contrato Marco de Servicios",
    status: "validated",
    confidence: 97.4,
    pages: 22,
    tokensUsed: 18100,
    sha256Prefix: "a19c70fe448d",
    ingestedAt: "2026-11-12 18:05 UTC",
    owner: "Devon Brooks",
    documentKind: "contract",
    documentHeaderMeta: {
      issuer: "Apex Semiconductor Corp.",
      refCode: "MSA-AMD4-2026",
      dateLabel: "Firmado 28 Oct, 2026",
    },
    summary:
      "Cuarta enmienda al Acuerdo Marco de Suministro de Apex Semiconductor fijando un compromiso anual de asignación de obleas por $1,250,000 USD, regido bajo leyes de Nueva York con límite de responsabilidad de 2x tarifas anuales y notificación escrita de 90 días.",
    rawText: `AMENDMENT NO. 4 TO MASTER SUPPLY AGREEMENT
Counterparty Legal Entity: Apex Semiconductor Corp.
Effective Date: October 28, 2026
Annual Contract Value: $1,250,000.00
Limitation of Liability Cap: 24 months fees paid
Governing Jurisdiction: State of New York
Renewal Notice Window: 90 days prior written notice`,
    fields: [
      {
        key: "counterparty_name",
        label: "Entidad Legal Contraparte",
        value: "Apex Semiconductor Corp.",
        confidence: 99.2,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 21, w: 46, h: 6 },
      },
      {
        key: "effective_date",
        label: "Fecha de Entrada en Vigor",
        value: "2026-10-28",
        confidence: 98.8,
        status: "validated",
        page: 1,
        bbox: { x: 56, y: 21, w: 34, h: 6 },
      },
      {
        key: "contract_value",
        label: "Valor Anual del Contrato",
        value: "$1,250,000.00",
        confidence: 98.1,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 36, w: 42, h: 7 },
      },
      {
        key: "liability_cap",
        label: "Límite de Responsabilidad",
        value: "24 meses de tarifas facturadas",
        confidence: 95.9,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 50, w: 62, h: 7 },
      },
      {
        key: "governing_law",
        label: "Jurisdicción Aplicable",
        value: "Estado de Nueva York",
        confidence: 97.7,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 64, w: 38, h: 6 },
      },
      {
        key: "renewal_notice_days",
        label: "Plazo de Preaviso de Renovación",
        value: "90 días de notificación previa por escrito",
        confidence: 95.1,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 78, w: 54, h: 6 },
      },
    ],
    riskFlags: [
      {
        severity: "low",
        clause: "Sección 2 — Multiplicador de Responsabilidad",
        explanation: "El tope de responsabilidad es de 24 meses (2x sobre la base estándar de 12 meses corporativa).",
      },
    ],
  },
  {
    id: "DOC-8833",
    title: "Factura de Asesoría Legal Helios Retainer #HL-2026-88",
    fileName: "helios_llp_retainer_oct2026.pdf",
    folder: "Vendor Invoices",
    schemaId: "sch-inv-v2",
    schemaName: "Factura Comercial de Proveedor",
    status: "validated",
    confidence: 98.1,
    pages: 4,
    tokensUsed: 4120,
    sha256Prefix: "3b08f12c9e71",
    ingestedAt: "2026-11-12 14:32 UTC",
    owner: "Marcus Vance",
    documentKind: "invoice",
    documentHeaderMeta: {
      issuer: "Helios & Sterling LLP",
      refCode: "HL-2026-88",
      dateLabel: "Emitida 01 Nov, 2026",
    },
    summary:
      "Factura mensual de honorarios por asesoría regulatoria y propiedad intelectual de Helios & Sterling LLP por $64,500.00 bajo PO-2026-3901 con condiciones de pago neto 30 días. Todas las líneas coinciden con registros del sistema ERP.",
    rawText: `LEGAL SERVICES INVOICE — HELIOS & STERLING LLP
Invoice Reference: HL-2026-88
Purchase Order ID: PO-2026-3901
Subtotal (Pre-Tax): $64,500.00
Total Amount Due: $64,500.00
Payment Terms: Net 30 Days`,
    fields: [
      {
        key: "vendor_name",
        label: "Razón Social del Proveedor",
        value: "Helios & Sterling LLP",
        confidence: 99.4,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 18, w: 52, h: 6 },
      },
      {
        key: "invoice_number",
        label: "Referencia de Factura",
        value: "HL-2026-88",
        confidence: 98.8,
        status: "validated",
        page: 1,
        bbox: { x: 64, y: 18, w: 28, h: 6 },
      },
      {
        key: "po_number",
        label: "Orden de Compra (PO)",
        value: "PO-2026-3901",
        confidence: 97.6,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 31, w: 36, h: 6 },
      },
      {
        key: "subtotal_amount",
        label: "Base Imponible (Subtotal)",
        value: "$64,500.00",
        confidence: 98.5,
        status: "validated",
        page: 1,
        bbox: { x: 54, y: 52, w: 36, h: 7 },
      },
      {
        key: "total_due",
        label: "Monto Total a Pagar",
        value: "$64,500.00",
        confidence: 98.7,
        status: "validated",
        page: 1,
        bbox: { x: 54, y: 69, w: 36, h: 8 },
      },
      {
        key: "payment_terms",
        label: "Condiciones de Pago",
        value: "Neto 30 Días",
        confidence: 95.8,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 82, w: 34, h: 6 },
      },
    ],
    riskFlags: [],
  },
  {
    id: "DOC-8830",
    title: "Escaneo de Arrendamiento de Hardware Cobalt Robotics",
    fileName: "cobalt_robotics_fax_corrupt_scan.pdf",
    folder: "Vendor Invoices",
    schemaId: "sch-inv-v2",
    schemaName: "Factura Comercial de Proveedor",
    status: "failed",
    confidence: 41.2,
    pages: 3,
    tokensUsed: 980,
    sha256Prefix: "f04e882a11d9",
    ingestedAt: "2026-11-12 11:08 UTC",
    owner: "Priya Nair",
    documentKind: "invoice",
    documentHeaderMeta: {
      issuer: "Cobalt Robotics Inc. (Sin Verificar)",
      refCode: "CR-FAX-009?",
      dateLabel: "Inclinación de Escaneo 14.2°",
    },
    summary:
      "La extracción OCR falló debido a una severa inclinación de página (14.2°) y corte en el margen lateral derecho que omitió los importes monetarios en la Página 1. Se requiere re-escaneo o ingestión manual.",
    rawText: `COBALT ROBOTICS INC. — EQUIPMENT LEASE STATEMENT
Invoice Reference: CR-FAX-009[ILLEGIBLE]
Purchase Order ID: PO-2026-41[CLIPPED]
Subtotal (Pre-Tax): $18,2[CLIPPED]
Total Amount Due: [MARGIN CLIPPED]
Payment Terms: Net 30`,
    fields: [
      {
        key: "vendor_name",
        label: "Razón Social del Proveedor",
        value: "Cobalt Robotics Inc.",
        confidence: 91.2,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 18, w: 52, h: 6 },
      },
      {
        key: "invoice_number",
        label: "Referencia de Factura",
        value: "CR-FAX-009?",
        confidence: 38.4,
        status: "warning",
        page: 1,
        bbox: { x: 64, y: 18, w: 28, h: 6 },
      },
      {
        key: "po_number",
        label: "Orden de Compra (PO)",
        value: "PO-2026-41??",
        confidence: 32.0,
        status: "warning",
        page: 1,
        bbox: { x: 8, y: 31, w: 36, h: 6 },
      },
      {
        key: "total_due",
        label: "Monto Total a Pagar",
        value: "[ILEGIBLE — MARGEN RECORTADO]",
        confidence: 18.5,
        status: "warning",
        page: 1,
        bbox: { x: 54, y: 69, w: 36, h: 8 },
      },
    ],
    riskFlags: [
      {
        severity: "high",
        clause: "Corte de Margen e Inclinación",
        explanation: "Margen derecho recortado 18mm durante captura de fax; el total monetario no puede verificarse de forma fidedigna.",
      },
    ],
  },
  {
    id: "DOC-8828",
    title: "Anexo de Tratamiento de Datos (DPA) RGPD UE",
    fileName: "eu_gdpr_dpa_solaris_2026.pdf",
    folder: "Compliance Filings",
    schemaId: "sch-msa-v3",
    schemaName: "Contrato Marco de Servicios",
    status: "validated",
    confidence: 96.9,
    pages: 15,
    tokensUsed: 13200,
    sha256Prefix: "6d12ab49c70e",
    ingestedAt: "2026-11-11 19:40 UTC",
    owner: "Devon Brooks",
    documentKind: "compliance",
    documentHeaderMeta: {
      issuer: "Solaris Analytics GmbH",
      refCode: "DPA-EU-2026-11",
      dateLabel: "Firmado 19 Oct, 2026",
    },
    summary:
      "Cláusulas Contractuales Tipo (SCC Módulo Dos) Anexo de Tratamiento de Datos con Solaris Analytics GmbH. Plazo de notificación de subencargados fijado en 30 días con restricción de residencia en Frankfurt (eu-central-1).",
    rawText: `DATA PROCESSING ADDENDUM (EU SCC MODULE TWO)
Counterparty Legal Entity: Solaris Analytics GmbH
Effective Date: October 19, 2026
Annual Contract Value: $195,000.00 (Underlying SaaS Schedule)
Limitation of Liability Cap: 2x Annual Fees for Data Breach
Governing Jurisdiction: Federal Republic of Germany (Frankfurt)
Renewal Notice Window: 30 days sub-processor notice`,
    fields: [
      {
        key: "counterparty_name",
        label: "Entidad Legal Contraparte",
        value: "Solaris Analytics GmbH",
        confidence: 98.9,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 21, w: 46, h: 6 },
      },
      {
        key: "effective_date",
        label: "Fecha de Entrada en Vigor",
        value: "2026-10-19",
        confidence: 98.2,
        status: "validated",
        page: 1,
        bbox: { x: 56, y: 21, w: 34, h: 6 },
      },
      {
        key: "contract_value",
        label: "Valor Anual del Contrato",
        value: "$195,000.00",
        confidence: 96.4,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 36, w: 42, h: 7 },
      },
      {
        key: "liability_cap",
        label: "Límite de Responsabilidad",
        value: "2x Tarifas Anuales (Fuga de Datos)",
        confidence: 95.3,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 50, w: 62, h: 7 },
      },
      {
        key: "governing_law",
        label: "Jurisdicción Aplicable",
        value: "República Federal de Alemania",
        confidence: 97.1,
        status: "validated",
        page: 1,
        bbox: { x: 8, y: 64, w: 38, h: 6 },
      },
    ],
    riskFlags: [],
  },
];

export const SAMPLE_INGEST_PRESETS = [
  {
    id: "sample-msa",
    label: "Contrato Marco Corporativo Horizon BioTech (Texto)",
    schemaId: "sch-msa-v3",
    folder: "Legal Contracts" as const,
    title: "Contrato Marco Corporativo Horizon BioTech",
    fileName: "horizon_biotech_msa_2026.pdf",
    rawText: `MASTER SERVICES AGREEMENT — HORIZON BIOTECH LABS INC.
Reference: MSA-HB-2026-119
Effective Date: November 12, 2026
Counterparty Legal Entity: Horizon BioTech Labs Inc.
Annual Contract Value: $620,000.00 USD
Limitation of Liability Cap: 18 months trailing fees (excluding IP indemnification)
Governing Jurisdiction: State of California
Renewal Notice Window: 45 days prior written notice
Special Notes: Includes dedicated HIPAA BAA schedule and 99.95% uptime SLA credit matrix.`,
  },
  {
    id: "sample-invoice",
    label: "Factura Cloud Stratos Security #STR-7721",
    schemaId: "sch-inv-v2",
    folder: "Vendor Invoices" as const,
    title: "Factura Stratos Security #STR-7721",
    fileName: "stratos_security_inv_7721.pdf",
    rawText: `COMMERCIAL INVOICE — STRATOS CLOUD SECURITY INC.
Vendor Name: Stratos Cloud Security Inc.
Invoice Reference: STR-7721
Purchase Order ID: PO-2026-4902
Subtotal (Pre-Tax): $42,000.00
Enterprise WAF Add-on (unlisted on PO): $4,800.00
Total Amount Due: $46,800.00
Payment Terms: Net 30 Days`,
  },
];
