import type { AIModelConfig, AIModelOption, AIProviderItem, ManagedUser, NotificationBotConfig, SheetsConfig } from '../types';

export const DEFAULT_AI_PROVIDERS: AIProviderItem[] = [
  {
    id: 'ai-1',
    name: 'Gemini Utama',
    model: 'gemini-2.5-pro',
    apiKey: '',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    isActive: true,
  },
  {
    id: 'ai-2',
    name: 'Gemini Cepat',
    model: 'gemini-2.5-flash',
    apiKey: '',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    isActive: false,
  },
  {
    id: 'ai-3',
    name: 'OpenAI GPT',
    model: 'gpt-4.1',
    apiKey: '',
    baseUrl: 'https://api.openai.com/v1',
    isActive: false,
  },
];

export const DEFAULT_SHEETS_CONFIG: SheetsConfig = {
  webAppUrl: '',
  spreadsheetId: '',
  driveFolderId: '',
  autoSync: false,
  lastSyncedAt: null,
};

export const DEFAULT_BOT_CONFIG: NotificationBotConfig = {
  waEnabled: false,
  waProvider: 'mpwa',
  waApiUrl: 'https://wa.diginus.store/send-media',
  waApiToken: '',
  waSenderNumber: '6282252009575',
  waMessageTemplate:
    'Halo {{nama}}, dokumen *{{judul}}* ({{tool}}) dari Dosen AI sudah siap. Silakan periksa lampiran atau buka workspace Anda untuk menyunting lebih lanjut.',
  emailEnabled: false,
  emailSenderName: 'Dosen AI by DIGINUS',
  emailSubjectPrefix: '[Dosen AI]',
};

function addDaysIso(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

export const AI_MODEL_OPTIONS: AIModelOption[] = [
  {
    id: 'gemini-2.5-pro',
    name: 'Gemini 2.5 Pro',
    provider: 'Google',
    speed: 'Seimbang',
    quality: 'Terbaik',
    description: 'Paling akurat untuk RPS OBE 16 minggu, matriks CPL-CPMK, dan proposal hibah kompleks.',
    recommended: true,
  },
  {
    id: 'gemini-2.5-flash',
    name: 'Gemini 2.5 Flash',
    provider: 'Google',
    speed: 'Sangat Cepat',
    quality: 'Sangat Tinggi',
    description: 'Ideal untuk pembuatan SAP, kuis, ringkasan materi, dan feedback mahasiswa instan.',
  },
  {
    id: 'gpt-4.1',
    name: 'GPT-4.1',
    provider: 'OpenAI',
    speed: 'Cepat',
    quality: 'Terbaik',
    description: 'Sangat rapi untuk format tabel akademik, rubrik analitik, dan bank soal HOTS C4–C6.',
  },
  {
    id: 'gpt-4o-mini',
    name: 'GPT-4o Mini',
    provider: 'OpenAI',
    speed: 'Sangat Cepat',
    quality: 'Tinggi',
    description: 'Hemat biaya token untuk drafting cepat dan narasi laporan rutin.',
  },
  {
    id: 'claude-3.7-sonnet',
    name: 'Claude 3.7 Sonnet',
    provider: 'Anthropic',
    speed: 'Cepat',
    quality: 'Terbaik',
    description: 'Gaya bahasa akademik Bahasa Indonesia sangat natural, terstruktur, dan mendalam.',
  },
  {
    id: 'custom-endpoint',
    name: 'Custom / Local LLM',
    provider: 'Self-Hosted',
    speed: 'Seimbang',
    quality: 'Tinggi',
    description: 'Hubungkan endpoint OpenAI-compatible milik kampus atau server internal Anda.',
  },
];

export const DEFAULT_AI_CONFIG: AIModelConfig = {
  activeModelId: 'gemini-2.5-pro',
  fallbackModelId: 'gemini-2.5-flash',
  apiBaseUrl: 'https://generativelanguage.googleapis.com/v1beta',
  apiKey: '',
  temperature: 0.4,
  maxTokens: 4096,
  streaming: true,
  allowUserSelectModel: false,
  systemPrompt:
    'Anda adalah asisten akademik ahli pendidikan tinggi Indonesia. Susun seluruh dokumen sesuai standar Outcome-Based Education (OBE), tata bahasa Indonesia formal akademik, dan siap digunakan di perguruan tinggi maupun pelaporan SISTER.',
};

export const DEFAULT_MANAGED_USERS: ManagedUser[] = [
  {
    id: 'usr-admin-1',
    name: 'Dr. Demo Dosen, M.Pd.',
    email: 'admin@dosenai.id',
    password: 'admin123',
    institution: 'Universitas Negeri Nusantara',
    role: 'admin',
    plan: 'unlimited',
    status: 'aktif',
    allowedCategories: ['kurikulum', 'asesmen', 'tridharma'],
    expiresAt: null,
    createdAt: '2026-01-10',
  },
  {
    id: 'usr-2',
    name: 'Dr. Siti Rahmawati, M.Kom.',
    email: 'siti.rahmawati@univ.ac.id',
    password: 'user123',
    institution: 'Institut Teknologi Nusantara',
    role: 'user',
    plan: 'unlimited',
    status: 'aktif',
    allowedCategories: ['kurikulum', 'asesmen', 'tridharma'],
    expiresAt: addDaysIso(165),
    createdAt: '2026-02-01',
  },
  {
    id: 'usr-3',
    name: 'Budi Santoso, S.Pd., M.T.',
    email: 'budi.santoso@kampus.ac.id',
    password: 'user123',
    institution: 'Politeknik Negeri Cendekia',
    role: 'user',
    plan: 'reguler',
    status: 'aktif',
    allowedCategories: ['kurikulum', 'asesmen'],
    expiresAt: addDaysIso(24),
    createdAt: '2026-03-12',
  },
  {
    id: 'usr-4',
    name: 'Rina Marlina, M.Pd.',
    email: 'rina.marlina@fkip.ac.id',
    password: 'user123',
    institution: 'Universitas Pendidikan Mandiri',
    role: 'user',
    plan: 'trial',
    status: 'aktif',
    allowedCategories: ['kurikulum'],
    expiresAt: addDaysIso(5),
    createdAt: '2026-12-17',
  },
  {
    id: 'usr-5',
    name: 'Hendra Wijaya, Ph.D.',
    email: 'hendra.wijaya@riset.ac.id',
    password: 'user123',
    institution: 'Universitas Sains Terapan',
    role: 'user',
    plan: 'reguler',
    status: 'suspended',
    allowedCategories: ['kurikulum', 'asesmen', 'tridharma'],
    expiresAt: addDaysIso(-4),
    createdAt: '2026-06-05',
  },
];

export function parseExpiryDate(expiresAt: string | null): Date | null {
  if (!expiresAt) return null;
  const isIsoDateTime = expiresAt.includes('T');
  const d = new Date(isIsoDateTime ? expiresAt : `${expiresAt}T23:59:59`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function isAccessExpired(expiresAt: string | null): boolean {
  const exp = parseExpiryDate(expiresAt);
  if (!exp) return false;
  return exp.getTime() < Date.now();
}

export function getRemainingDays(expiresAt: string | null): number | null {
  if (!expiresAt) return null;
  if (expiresAt.includes('T')) {
    const exp = parseExpiryDate(expiresAt);
    if (!exp) return null;
    const diffMs = exp.getTime() - Date.now();
    if (diffMs < 0) return -1;
    return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
  }
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const exp = new Date(`${expiresAt}T00:00:00`);
  const diffMs = exp.getTime() - now.getTime();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function getRemainingLabel(expiresAt: string | null): string {
  if (!expiresAt) return 'Selamanya';
  const exp = parseExpiryDate(expiresAt);
  if (!exp) return expiresAt;
  const diffMs = exp.getTime() - Date.now();
  if (diffMs <= 0) return 'Kedaluwarsa';

  // For sub-day / ISO timestamp expiry (like Google 1-hour demo)
  if (expiresAt.includes('T') && diffMs < 24 * 60 * 60 * 1000) {
    const totalMinutes = Math.ceil(diffMs / (1000 * 60));
    if (totalMinutes <= 60) return `${totalMinutes} menit lagi`;
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;
    return mins > 0 ? `${hours} jam ${mins} mnt` : `${hours} jam lagi`;
  }

  const days = getRemainingDays(expiresAt);
  if (days === null) return 'Selamanya';
  if (days < 0) return 'Kedaluwarsa';
  return `${days} hari lagi`;
}

export function formatShortDate(dateStr: string | null): string {
  if (!dateStr) return 'Selamanya';
  try {
    if (dateStr.includes('T')) {
      return new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(dateStr));
    }
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(`${dateStr}T00:00:00`));
  } catch {
    return dateStr;
  }
}
