export type ToolCategory =
  | 'kurikulum'
  | 'asesmen'
  | 'tridharma';

export type WorkspaceSection = 'tools' | 'docs' | 'settings' | 'admin';

export type ThemeMode = 'light' | 'dark';

export type UserRole = 'admin' | 'user';

export type UserPlan = 'trial' | 'reguler' | 'unlimited';

export type UserStatus = 'aktif' | 'suspended';

export interface LecturerSettings {
  namaDosen: string;
  nidn: string;
  universitas: string;
  fakultas: string;
  programStudi: string;
  jenjangDefault: string;
  tahunAkademik: string;
  semesterDefault: string;
  bahasaDefault: string;
  // Pengaturan Kop Surat Kampus
  kopBarisAtas?: string;
  kopAlamat?: string;
  kopKontak?: string;
  kopLogoDataUrl?: string;
  kopDefaultEnabled?: boolean;
  // Kontak Pengiriman Dokumen
  nomorWa?: string;
  emailDokumen?: string;
}

export interface ToolField {
  id: string;
  label: string;
  type: 'text' | 'textarea' | 'select';
  required?: boolean;
  placeholder?: string;
  options?: string[];
  autoFillKey?: keyof LecturerSettings;
  defaultValue?: string;
  rows?: number;
}

export interface ToolDefinition {
  id: string;
  name: string;
  shortName: string;
  category: ToolCategory;
  categoryLabel: string;
  description: string;
  buttonLabel: string;
  iconName: string;
  badge?: string;
  estimatedTime: string;
  fields: ToolField[];
}

export interface SavedDoc {
  id: string;
  userId?: string;
  userEmail?: string;
  toolId: string;
  toolName: string;
  category: ToolCategory;
  title: string;
  subtitle: string;
  promptSummary: string;
  htmlContent: string;
  driveFileUrl?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ManagedUser {
  id: string;
  name: string;
  email: string;
  password?: string;
  institution: string;
  role: UserRole;
  plan: UserPlan;
  status: UserStatus;
  allowedCategories: ToolCategory[];
  /** ISO date string (YYYY-MM-DD) or null for lifetime access */
  expiresAt: string | null;
  createdAt: string;
}

export interface AIModelOption {
  id: string;
  name: string;
  provider: string;
  speed: 'Sangat Cepat' | 'Cepat' | 'Seimbang';
  quality: 'Tinggi' | 'Sangat Tinggi' | 'Terbaik';
  description: string;
  recommended?: boolean;
}

export interface AIProviderItem {
  id: string;
  name: string;
  model: string;
  apiKey: string;
  baseUrl?: string;
  isActive: boolean;
}

export interface SheetsConfig {
  webAppUrl: string;
  spreadsheetId: string;
  driveFolderId: string;
  autoSync: boolean;
  lastSyncedAt: string | null;
}

export type WaBotProvider = 'mpwa' | 'fonnte' | 'wablas' | 'evolution' | 'custom';

export interface NotificationBotConfig {
  waEnabled: boolean;
  waProvider: WaBotProvider;
  waApiUrl: string;
  waApiToken: string;
  waSenderNumber: string;
  waMessageTemplate: string;
  emailEnabled: boolean;
  emailSenderName: string;
  emailSubjectPrefix: string;
}

export interface AIModelConfig {
  activeModelId: string;
  fallbackModelId: string;
  apiBaseUrl: string;
  apiKey: string;
  temperature: number;
  maxTokens: number;
  streaming: boolean;
  allowUserSelectModel: boolean;
  systemPrompt: string;
}
