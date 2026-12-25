export type AiLanguage = "ar" | "en" | "ar-EG";
export type AiRoleContext = "customer" | "pharmacy" | "admin";

export interface AiConversationSummary {
  _id: string;
  ownerUserId: string;
  roleContext: AiRoleContext;
  pharmacyId?: string | null;
  title: string;
  language: AiLanguage;
  status: "active" | "archived" | "deleted";
  createdAt: string;
  updatedAt: string;
}

export interface AiMessageRecord {
  _id: string;
  conversationId: string;
  senderType: "user" | "assistant" | "system";
  content: string;
  structuredData?: Record<string, unknown> | null;
  suggestedPrompts?: string[];
  model?: string;
  usageMetadata?: {
    promptTokenCount: number;
    candidatesTokenCount: number;
    totalTokenCount: number;
    estimatedCostUsd: number;
  } | null;
  createdAt: string;
}

export interface AiChatResponse {
  conversation: {
    id: string;
    title: string;
    roleContext: AiRoleContext;
    language: AiLanguage;
  };
  userMessage: AiMessageRecord;
  assistantMessage: AiMessageRecord;
}

export interface AiMedicineSearchResult {
  medicineId: string;
  sourceRecordId: string;
  name: string;
  nameAr?: string;
  genericName: string;
  brand?: string;
  activeIngredients: string[];
  dosageForm: string;
  strength?: string;
  basePrice: number;
  requiresPrescription: boolean;
  inStock: boolean;
  availablePharmacies: Array<{
    pharmacyId: string;
    pharmacyName: string;
    pharmacyNameAr?: string;
    city: string;
    availableQuantity: number;
    sellingPrice: number;
    inventoryRecordId: string;
  }>;
}

export interface AiPrescriptionExtractedItem {
  rawText: string;
  possibleCatalogMatches: Array<{
    medicineId: string;
    name: string;
    nameAr?: string;
    genericName?: string;
    strength?: string;
    dosageForm?: string;
    score: number;
  }>;
  strengthText: string | null;
  formText: string | null;
  quantityText: string | null;
  directionsText: string | null;
  confidence: number;
  uncertainty: string[];
  requiresManualReview: boolean;
}

export interface AiPrescriptionAnalysisRecord {
  _id: string;
  prescriptionId: string;
  pharmacyId: string;
  fileKey: string;
  signedPreviewUrl?: string;
  disclaimer?: string;
  processingStatus:
    | "uploaded"
    | "processing"
    | "needs_review"
    | "approved_by_pharmacist"
    | "rejected_by_pharmacist"
    | "clarification_requested"
    | "failed";
  extractedData?: {
    documentLanguage: string;
    extractedText: string;
    prescriberName: string | null;
    patientName: string | null;
    prescriptionDate: string | null;
    items: AiPrescriptionExtractedItem[];
    unreadableSections: string[];
    overallStatus: "needs_review";
  } | null;
  confidenceMetadata?: {
    averageConfidence: number;
    hasUnreadableSections: boolean;
    model: string;
  } | null;
  pharmacistReview?: {
    reviewerId: string;
    reviewerName: string;
    decision: string;
    notes: string;
    reviewedAt: string;
  } | null;
  reviewHistory: Array<{
    status: string;
    note: string;
    at: string;
  }>;
  createdAt: string;
  updatedAt: string;
}

export interface AiLiveVoiceSession {
  sessionId: string;
  ephemeralToken: string;
  isMockSession: boolean;
  model: string;
  language: AiLanguage;
  expiresAt: string;
  status: "active" | "ended" | "expired" | "revoked";
}

export interface AiReportRecord {
  _id: string;
  scope: "pharmacy" | "platform";
  period: "daily" | "weekly" | "monthly" | "custom";
  fromDate: string;
  toDate: string;
  dataSource: string;
  metrics: Record<string, unknown>;
  explanation: string;
  warnings: string[];
  language: AiLanguage;
  createdAt: string;
}

export interface AiKnowledgeDocRecord {
  _id: string;
  title: string;
  sourceType:
    | "faq"
    | "pharmacy_policy"
    | "delivery_policy"
    | "return_policy"
    | "help_doc"
    | "product_description";
  sourceReference?: string;
  language: "ar" | "en" | "both";
  version: number;
  status: "pending" | "indexed" | "failed" | "archived";
  chunkCount: number;
  rawText: string;
  createdAt: string;
}

export interface AiUsageSummary {
  totals: {
    requestCount: number;
    failedCount: number;
    inputTokens: number;
    outputTokens: number;
    audioMinutes: number;
    estimatedCost: number;
  };
  quota: {
    allowed: boolean;
    usedToday: number;
    dailyLimit: number;
  };
  recentLogs: Array<{
    _id: string;
    feature: string;
    model: string;
    inputTokens: number;
    outputTokens: number;
    requestStatus: string;
    createdAt: string;
  }>;
}
