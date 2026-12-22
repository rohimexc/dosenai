import { useMemo, useState } from 'react';
import {
  Ban,
  Check,
  CheckCircle2,
  Clock,
  Cpu,
  Database,
  Eye,
  EyeOff,
  FolderOpen,
  KeyRound,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Shield,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import {
  formatShortDate,
  getRemainingDays,
} from '../data/adminDefaults';
import { TOOL_CATEGORIES } from '../data/tools';
import { Select } from './Select';
import { WhatsAppIcon } from './WhatsAppIcon';
import type {
  AIProviderItem,
  ManagedUser,
  NotificationBotConfig,
  SheetsConfig,
  ToolCategory,
  UserPlan,
  UserRole,
  UserStatus,
  WaBotProvider,
} from '../types';

interface AdminPanelProps {
  users: ManagedUser[];
  onSaveUser: (user: ManagedUser) => void;
  onDeleteUser: (id: string) => void;
  aiProviders: AIProviderItem[];
  onSaveAiProviders: (next: AIProviderItem[]) => void;
  sheetsConfig: SheetsConfig;
  onSaveSheetsConfig: (next: SheetsConfig) => void;
  onSyncFromSheets: () => Promise<void>;
  botConfig: NotificationBotConfig;
  onSaveBotConfig: (next: NotificationBotConfig) => void;
  onNotify: (msg: string) => void;
}

const PLAN_LABELS: Record<UserPlan, string> = {
  trial: 'Trial',
  reguler: 'Reguler',
  unlimited: 'Unlimited',
};

const CATEGORY_SHORT: Record<ToolCategory, string> = {
  kurikulum: 'Kurikulum',
  asesmen: 'Asesmen',
  tridharma: 'Tri Dharma',
};

function addDaysFromToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
}

function emptyDraftUser(): ManagedUser {
  return {
    id: `usr-${Date.now()}`,
    name: '',
    email: '',
    password: '',
    institution: '',
    role: 'user',
    plan: 'unlimited',
    status: 'aktif',
    allowedCategories: ['kurikulum', 'asesmen', 'tridharma'],
    expiresAt: addDaysFromToday(180),
    createdAt: new Date().toISOString().split('T')[0],
  };
}

function emptyDraftAi(): AIProviderItem {
  return {
    id: `ai-${Date.now()}`,
    name: '',
    model: '',
    apiKey: '',
    baseUrl: '',
    isActive: false,
  };
}

function maskKey(key: string): string {
  if (!key) return 'Belum diisi';
  if (key.length <= 10) return '••••••••';
  return `${key.slice(0, 6)}••••${key.slice(-4)}`;
}

export function AdminPanel({
  users,
  onSaveUser,
  onDeleteUser,
  aiProviders,
  onSaveAiProviders,
  sheetsConfig,
  onSaveSheetsConfig,
  onSyncFromSheets,
  botConfig,
  onSaveBotConfig,
  onNotify,
}: AdminPanelProps) {
  const [tab, setTab] = useState<'users' | 'ai' | 'database' | 'bot'>('users');
  const [userSearch, setUserSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | UserRole>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | UserStatus | 'expired'>('all');

  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null);

  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [editingAi, setEditingAi] = useState<AIProviderItem | null>(null);
  const [showApiKey, setShowApiKey] = useState(false);
  const [revealedIds, setRevealedIds] = useState<Record<string, boolean>>({});

  const [draftSheets, setDraftSheets] = useState<SheetsConfig>(sheetsConfig);
  const [draftBot, setDraftBot] = useState<NotificationBotConfig>(botConfig);
  const [showBotToken, setShowBotToken] = useState(false);
  const [testingConn, setTestingConn] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [connStatus, setConnStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  const activeAi = useMemo(
    () => aiProviders.find((p) => p.isActive) || aiProviders[0] || null,
    [aiProviders]
  );

  const stats = useMemo(() => {
    let activeCount = 0;
    let expiringOrExpired = 0;
    for (const u of users) {
      const days = getRemainingDays(u.expiresAt);
      if (u.status === 'aktif' && (days === null || days >= 0)) {
        activeCount += 1;
      }
      if (days !== null && days <= 7) {
        expiringOrExpired += 1;
      }
    }
    return {
      total: users.length,
      activeCount,
      expiringOrExpired,
    };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users.filter((u) => {
      const days = getRemainingDays(u.expiresAt);
      const isExpired = days !== null && days < 0;
      const matchQ =
        !q ||
        u.name.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.institution.toLowerCase().includes(q);
      const matchRole = roleFilter === 'all' || u.role === roleFilter;
      const matchStatus =
        statusFilter === 'all' ||
        (statusFilter === 'expired' ? isExpired : u.status === statusFilter);
      return matchQ && matchRole && matchStatus;
    });
  }, [users, userSearch, roleFilter, statusFilter]);

  const openAddUserModal = () => {
    setEditingUser(emptyDraftUser());
    setUserModalOpen(true);
  };

  const openEditUserModal = (u: ManagedUser) => {
    setEditingUser({ ...u, allowedCategories: [...u.allowedCategories] });
    setUserModalOpen(true);
  };

  const toggleCategory = (cat: ToolCategory) => {
    if (!editingUser) return;
    const exists = editingUser.allowedCategories.includes(cat);
    const next = exists
      ? editingUser.allowedCategories.filter((c) => c !== cat)
      : [...editingUser.allowedCategories, cat];
    if (next.length === 0) return;
    setEditingUser({ ...editingUser, allowedCategories: next });
  };

  const handleSubmitUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser || !editingUser.name.trim() || !editingUser.email.trim()) return;
    onSaveUser({
      ...editingUser,
      name: editingUser.name.trim(),
      email: editingUser.email.trim(),
      institution: editingUser.institution.trim() || 'Perguruan Tinggi Mitra',
    });
    setUserModalOpen(false);
    setEditingUser(null);
    onNotify('Data user & hak akses berhasil disimpan!');
  };

  const handleToggleSuspend = (u: ManagedUser) => {
    const nextStatus: UserStatus = u.status === 'aktif' ? 'suspended' : 'aktif';
    onSaveUser({ ...u, status: nextStatus });
    onNotify(nextStatus === 'aktif' ? `${u.name} diaktifkan kembali.` : `${u.name} disuspend.`);
  };

  // AI Provider handlers
  const openAddAiModal = () => {
    setShowApiKey(false);
    setEditingAi(emptyDraftAi());
    setAiModalOpen(true);
  };

  const openEditAiModal = (item: AIProviderItem) => {
    setShowApiKey(false);
    setEditingAi({ ...item });
    setAiModalOpen(true);
  };

  const handleSubmitAi = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAi || !editingAi.name.trim() || !editingAi.model.trim()) return;

    const cleaned: AIProviderItem = {
      ...editingAi,
      name: editingAi.name.trim(),
      model: editingAi.model.trim(),
      apiKey: editingAi.apiKey.trim(),
      baseUrl: (editingAi.baseUrl || '').trim(),
    };

    const exists = aiProviders.some((p) => p.id === cleaned.id);
    let next: AIProviderItem[];
    if (exists) {
      next = aiProviders.map((p) => (p.id === cleaned.id ? cleaned : p));
    } else {
      next = [...aiProviders, cleaned];
    }

    if (cleaned.isActive || !next.some((p) => p.isActive)) {
      next = next.map((p) => ({ ...p, isActive: p.id === cleaned.id }));
    }

    onSaveAiProviders(next);
    setAiModalOpen(false);
    setEditingAi(null);
    onNotify(`AI "${cleaned.name}" berhasil disimpan!`);
  };

  const handleSetActiveAi = (id: string) => {
    const next = aiProviders.map((p) => ({ ...p, isActive: p.id === id }));
    onSaveAiProviders(next);
    const chosen = next.find((p) => p.id === id);
    if (chosen) onNotify(`AI aktif diganti ke: ${chosen.name} (${chosen.model})`);
  };

  const handleDeleteAi = (id: string) => {
    const remaining = aiProviders.filter((p) => p.id !== id);
    if (remaining.length > 0 && !remaining.some((p) => p.isActive)) {
      remaining[0] = { ...remaining[0], isActive: true };
    }
    onSaveAiProviders(remaining);
    onNotify('Konfigurasi AI dihapus.');
  };

  // Sheets & Drive handlers
  const handleSaveSheets = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveSheetsConfig(draftSheets);
    onNotify('Pengaturan Google Sheets & Drive berhasil disimpan!');
  };

  const handleTestSheetsConnection = async () => {
    const url = draftSheets.webAppUrl.trim();
    if (!url) {
      setConnStatus({ ok: false, msg: 'Masukkan URL Web App Google Apps Script terlebih dahulu.' });
      return;
    }
    setTestingConn(true);
    setConnStatus(null);
    try {
      const sep = url.includes('?') ? '&' : '?';
      const res = await fetch(`${url}${sep}action=ping`);
      const data = await res.json();
      if (data && data.ok) {
        setConnStatus({
          ok: true,
          msg: `Terhubung! Spreadsheet ID: ${data.spreadsheetId || 'Tersedia'}`,
        });
        const updated: SheetsConfig = {
          ...draftSheets,
          spreadsheetId: draftSheets.spreadsheetId || data.spreadsheetId || '',
        };
        setDraftSheets(updated);
        onSaveSheetsConfig(updated);
      } else {
        setConnStatus({ ok: false, msg: data?.error || 'Respons Apps Script tidak valid.' });
      }
    } catch {
      setConnStatus({
        ok: false,
        msg: 'Tidak dapat terhubung. Pastikan URL /exec sudah di-deploy dengan akses "Anyone".',
      });
    } finally {
      setTestingConn(false);
    }
  };

  const handleManualSync = async () => {
    setSyncing(true);
    try {
      await onSyncFromSheets();
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-4">
        <div>
          <span
            className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-widest mb-1"
            style={{ color: 'var(--accent-teal)' }}
          >
            <ShieldCheck className="w-4 h-4" />
            Admin Control Center
          </span>
          <h1 className="text-2xl font-extrabold leading-tight">
            Manajemen User, AI &amp; Database
          </h1>
          <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
            Kelola akun dosen, hak &amp; lama akses, API key + model AI, serta koneksi Google Sheets &amp; Drive.
          </p>
        </div>

        {/* Clean Tab Switcher (single full row, zero scrollbar clipping on desktop) */}
        <div className="overflow-x-auto pb-1 -mx-1 px-1">
          <div
            className="inline-flex items-center gap-1 rounded-2xl p-1.5 border min-w-max"
            style={{
              backgroundColor: 'var(--bg-muted)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {[
              { id: 'users' as const, label: 'Manajemen User', icon: Users },
              { id: 'ai' as const, label: 'Manajemen AI', icon: Cpu },
              { id: 'bot' as const, label: 'WA Bot & Email', icon: WhatsAppIcon },
              { id: 'database' as const, label: 'Sheets & Drive', icon: Database },
            ].map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer"
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--bg-surface)',
                          color: 'var(--text-heading)',
                          boxShadow: 'var(--shadow-sm)',
                        }
                      : { color: 'var(--text-muted)' }
                  }
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="surface-card rounded-2xl p-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>Total User</span>
            <Users className="w-4 h-4" style={{ color: 'var(--accent-brand)' }} />
          </div>
          <p className="text-2xl font-extrabold font-mono" style={{ color: 'var(--text-heading)' }}>
            {stats.total}
          </p>
        </div>

        <div className="surface-card rounded-2xl p-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>User Aktif</span>
            <UserCheck className="w-4 h-4" style={{ color: 'var(--accent-teal)' }} />
          </div>
          <p className="text-2xl font-extrabold font-mono" style={{ color: 'var(--text-heading)' }}>
            {stats.activeCount}
          </p>
        </div>

        <div className="surface-card rounded-2xl p-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>Segera / Habis</span>
            <Clock className="w-4 h-4 text-[#D97706]" />
          </div>
          <p className="text-2xl font-extrabold font-mono" style={{ color: 'var(--text-heading)' }}>
            {stats.expiringOrExpired}
          </p>
        </div>

        <div className="surface-card rounded-2xl p-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-semibold" style={{ color: 'var(--text-muted)' }}>AI Aktif</span>
            <Cpu className="w-4 h-4" style={{ color: 'var(--accent-brand)' }} />
          </div>
          <p className="text-sm sm:text-base font-extrabold truncate" style={{ color: 'var(--text-heading)' }}>
            {activeAi ? activeAi.name : 'Belum diatur'}
          </p>
          <p className="text-[11px] font-mono truncate" style={{ color: 'var(--text-muted)' }}>
            {activeAi ? activeAi.model : 'Tambahkan di tab Manajemen AI'}
          </p>
        </div>
      </div>

      {/* ============ TAB 1: MANAJEMEN USER ============ */}
      {tab === 'users' && (
        <div className="surface-card rounded-2xl overflow-hidden">
          <div
            className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b"
            style={{ borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 min-w-[200px] max-w-xs">
                <Search
                  className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: 'var(--text-muted)' }}
                />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Cari nama, email, kampus..."
                  className="ui-input ui-input--compact w-full pl-9 pr-3"
                />
              </div>

              <Select
                variant="compact"
                fullWidth={false}
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value as 'all' | UserRole)}
                aria-label="Filter role"
              >
                <option value="all">Semua Role</option>
                <option value="admin">Admin</option>
                <option value="user">User</option>
              </Select>

              <Select
                variant="compact"
                fullWidth={false}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | UserStatus | 'expired')}
                aria-label="Filter status"
              >
                <option value="all">Semua Status</option>
                <option value="aktif">Aktif</option>
                <option value="suspended">Suspended</option>
                <option value="expired">Kedaluwarsa</option>
              </Select>
            </div>

            <button
              type="button"
              onClick={openAddUserModal}
              className="inline-flex items-center justify-center gap-2 px-4 h-[36px] rounded-xl text-xs font-bold text-white cursor-pointer transition-opacity hover:opacity-90 shrink-0"
              style={{ backgroundColor: 'var(--accent-teal)' }}
            >
              <Plus className="w-4 h-4" />
              <span>Tambah User</span>
            </button>
          </div>

          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr
                  className="border-b text-[11px] uppercase tracking-wider font-bold"
                  style={{
                    backgroundColor: 'var(--bg-muted)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-heading)',
                  }}
                >
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role &amp; Paket</th>
                  <th className="px-4 py-3">Hak Akses Tools</th>
                  <th className="px-4 py-3">Lama Akses</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody>
                {filteredUsers.map((u) => {
                  const days = getRemainingDays(u.expiresAt);
                  const isExpired = days !== null && days < 0;
                  const isSoon = days !== null && days >= 0 && days <= 7;

                  return (
                    <tr
                      key={u.id}
                      className="border-b last:border-b-0 hover:bg-[var(--bg-page)]/60 transition-colors"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      <td className="px-4 py-3.5">
                        <p className="font-bold" style={{ color: 'var(--text-heading)' }}>
                          {u.name}
                        </p>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          {u.email} · {u.institution}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase"
                            style={
                              u.role === 'admin'
                                ? { backgroundColor: '#142B50', color: '#FFBA49' }
                                : { backgroundColor: 'rgba(20, 84, 233, 0.12)', color: 'var(--accent-brand)' }
                            }
                          >
                            {u.role === 'admin' && <Shield className="w-3 h-3" />}
                            {u.role}
                          </span>
                          <span
                            className="px-2 py-0.5 rounded-full text-[10px] font-bold"
                            style={
                              u.plan === 'unlimited'
                                ? { backgroundColor: 'rgba(255, 186, 73, 0.22)', color: 'var(--text-heading)' }
                                : { backgroundColor: 'var(--bg-muted)', color: 'var(--text-body)' }
                            }
                          >
                            {PLAN_LABELS[u.plan]}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap gap-1">
                          {u.allowedCategories.map((cat) => (
                            <span
                              key={cat}
                              className="px-2 py-0.5 rounded-md text-[10px] font-semibold"
                              style={{
                                backgroundColor: 'rgba(10, 130, 158, 0.12)',
                                color: 'var(--accent-teal)',
                              }}
                            >
                              {CATEGORY_SHORT[cat]}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-mono text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                          {formatShortDate(u.expiresAt)}
                        </p>
                        <p
                          className={`text-[11px] font-semibold ${
                            isExpired
                              ? 'text-[#DC2626]'
                              : isSoon
                              ? 'text-[#D97706]'
                              : ''
                          }`}
                          style={!isExpired && !isSoon ? { color: 'var(--text-muted)' } : undefined}
                        >
                          {days === null
                            ? 'Akses permanen'
                            : isExpired
                            ? `Kedaluwarsa (${Math.abs(days)} hari lalu)`
                            : `${days} hari lagi`}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold"
                          style={
                            u.status === 'aktif' && !isExpired
                              ? { backgroundColor: 'rgba(22, 163, 74, 0.14)', color: '#15803D' }
                              : { backgroundColor: 'rgba(220, 38, 38, 0.12)', color: '#DC2626' }
                          }
                        >
                          {u.status === 'aktif' && !isExpired ? (
                            <>
                              <CheckCircle2 className="w-3 h-3" /> Aktif
                            </>
                          ) : isExpired ? (
                            'Kedaluwarsa'
                          ) : (
                            'Suspended'
                          )}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEditUserModal(u)}
                            className="p-1.5 rounded-lg border hover:bg-[var(--bg-muted)] cursor-pointer"
                            style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-heading)' }}
                            title="Edit user & lama akses"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleSuspend(u)}
                            className="p-1.5 rounded-lg border hover:bg-[var(--bg-muted)] cursor-pointer"
                            style={{ borderColor: 'var(--border-subtle)', color: u.status === 'aktif' ? '#D97706' : '#15803D' }}
                            title={u.status === 'aktif' ? 'Suspend user' : 'Aktifkan user'}
                          >
                            {u.status === 'aktif' ? <Ban className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteUser(u.id);
                              onNotify(`User ${u.name} dihapus.`);
                            }}
                            className="p-1.5 rounded-lg border hover:bg-red-500/10 cursor-pointer"
                            style={{ borderColor: 'var(--border-subtle)', color: '#DC2626' }}
                            title="Hapus user"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-4 py-10 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
                      Tidak ada user yang cocok dengan filter pencarian.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="md:hidden divide-y" style={{ borderColor: 'var(--border-subtle)' }}>
            {filteredUsers.map((u) => {
              const days = getRemainingDays(u.expiresAt);
              const isExpired = days !== null && days < 0;
              return (
                <div key={u.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-bold text-sm truncate" style={{ color: 'var(--text-heading)' }}>
                        {u.name}
                      </p>
                      <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>
                        {u.email}
                      </p>
                    </div>
                    <span
                      className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase shrink-0"
                      style={
                        u.role === 'admin'
                          ? { backgroundColor: '#142B50', color: '#FFBA49' }
                          : { backgroundColor: 'rgba(20, 84, 233, 0.12)', color: 'var(--accent-brand)' }
                      }
                    >
                      {u.role} · {PLAN_LABELS[u.plan]}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap gap-1">
                      {u.allowedCategories.map((cat) => (
                        <span
                          key={cat}
                          className="px-2 py-0.5 rounded-md text-[10px] font-semibold"
                          style={{ backgroundColor: 'rgba(10, 130, 158, 0.12)', color: 'var(--accent-teal)' }}
                        >
                          {CATEGORY_SHORT[cat]}
                        </span>
                      ))}
                    </div>
                    <span className={`font-mono text-[11px] font-bold ${isExpired ? 'text-[#DC2626]' : ''}`}>
                      {days === null ? 'Selamanya' : isExpired ? 'Kedaluwarsa' : `${days} hari lagi`}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditUserModal(u)}
                      className="flex-1 py-2 rounded-xl text-xs font-bold text-white cursor-pointer"
                      style={{ backgroundColor: 'var(--accent-brand)' }}
                    >
                      Atur Akses
                    </button>
                    <button
                      type="button"
                      onClick={() => handleToggleSuspend(u)}
                      className="px-3 py-2 rounded-xl text-xs font-bold border cursor-pointer"
                      style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-heading)' }}
                    >
                      {u.status === 'aktif' ? 'Suspend' : 'Aktifkan'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteUser(u.id);
                        onNotify(`User ${u.name} dihapus.`);
                      }}
                      className="p-2 rounded-xl border cursor-pointer"
                      style={{ borderColor: 'var(--border-subtle)', color: '#DC2626' }}
                      aria-label="Hapus user"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============ TAB 2: MANAJEMEN AI (Nama AI, Model AI, API Key) ============ */}
      {tab === 'ai' && (
        <div className="space-y-5">
          <div className="surface-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-extrabold">Daftar AI &amp; API Key</h2>
              <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                Tambahkan Nama AI, Model AI, dan API Key Anda. Pilih satu sebagai AI aktif utama untuk seluruh generator.
              </p>
            </div>
            <button
              type="button"
              onClick={openAddAiModal}
              className="inline-flex items-center justify-center gap-2 px-4 h-[40px] rounded-xl text-xs sm:text-sm font-bold text-white cursor-pointer hover:opacity-90 shrink-0"
              style={{ backgroundColor: 'var(--accent-teal)' }}
            >
              <Plus className="w-4 h-4" />
              <span>Tambah AI</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {aiProviders.map((item) => {
              const revealed = Boolean(revealedIds[item.id]);
              return (
                <div
                  key={item.id}
                  className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4"
                  style={{
                    borderColor: item.isActive ? 'var(--accent-brand)' : 'var(--border-subtle)',
                    borderWidth: item.isActive ? '2px' : '1px',
                  }}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-base font-extrabold truncate" style={{ color: 'var(--text-heading)' }}>
                          {item.name}
                        </h3>
                        <p className="text-xs font-mono truncate mt-0.5" style={{ color: 'var(--accent-brand)' }}>
                          {item.model}
                        </p>
                      </div>
                      {item.isActive && (
                        <span
                          className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase shrink-0"
                          style={{ backgroundColor: '#FFBA49', color: '#142B50' }}
                        >
                          Aktif
                        </span>
                      )}
                    </div>

                    <div
                      className="rounded-xl p-3 border space-y-1.5"
                      style={{
                        backgroundColor: 'var(--bg-page)',
                        borderColor: 'var(--border-subtle)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                          <KeyRound className="w-3 h-3" /> API Key
                        </span>
                        {item.apiKey && (
                          <button
                            type="button"
                            onClick={() =>
                              setRevealedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }))
                            }
                            className="text-[10px] font-bold cursor-pointer"
                            style={{ color: 'var(--accent-brand)' }}
                          >
                            {revealed ? 'Sembunyikan' : 'Lihat'}
                          </button>
                        )}
                      </div>
                      <p className="text-xs font-mono break-all" style={{ color: 'var(--text-heading)' }}>
                        {revealed ? item.apiKey : maskKey(item.apiKey)}
                      </p>
                    </div>

                    {item.baseUrl && (
                      <p className="text-[11px] font-mono truncate" style={{ color: 'var(--text-muted)' }}>
                        Endpoint: {item.baseUrl}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                    {item.isActive ? (
                      <span
                        className="flex-1 inline-flex items-center justify-center gap-1.5 h-[36px] rounded-xl text-xs font-bold"
                        style={{ backgroundColor: 'rgba(10, 130, 158, 0.14)', color: 'var(--accent-teal)' }}
                      >
                        <Check className="w-3.5 h-3.5" /> Digunakan
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSetActiveAi(item.id)}
                        className="flex-1 h-[36px] rounded-xl text-xs font-bold text-white cursor-pointer hover:opacity-90"
                        style={{ backgroundColor: 'var(--accent-brand)' }}
                      >
                        Jadikan Aktif
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditAiModal(item)}
                      className="w-[36px] h-[36px] rounded-xl border inline-flex items-center justify-center hover:bg-[var(--bg-muted)] cursor-pointer"
                      style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-heading)' }}
                      title="Edit AI"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteAi(item.id)}
                      className="w-[36px] h-[36px] rounded-xl border inline-flex items-center justify-center hover:bg-red-500/10 cursor-pointer"
                      style={{ borderColor: 'var(--border-subtle)', color: '#DC2626' }}
                      title="Hapus AI"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============ TAB 3: DATABASE GOOGLE SHEETS & DRIVE (APPS SCRIPT) ============ */}
      {tab === 'database' && (
        <form onSubmit={handleSaveSheets} className="space-y-5 max-w-3xl">
          <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-extrabold flex items-center gap-2">
                  <Database className="w-4 h-4" style={{ color: 'var(--accent-teal)' }} />
                  Koneksi Google Sheets &amp; Drive (Gratis via Apps Script)
                </h2>
                <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                  Simpan seluruh data User, Daftar AI, dan backup dokumen ke Spreadsheet &amp; Google Drive Anda sendiri tanpa biaya database bulanan.
                </p>
              </div>
              {sheetsConfig.webAppUrl && (
                <span
                  className="px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0"
                  style={{ backgroundColor: 'rgba(22, 163, 74, 0.14)', color: '#15803D' }}
                >
                  Terpasang
                </span>
              )}
            </div>

            {connStatus && (
              <div
                className="p-3 rounded-xl text-xs font-semibold border"
                style={
                  connStatus.ok
                    ? { backgroundColor: 'rgba(22, 163, 74, 0.08)', borderColor: 'rgba(22, 163, 74, 0.25)', color: '#15803D' }
                    : { backgroundColor: 'rgba(220, 38, 38, 0.08)', borderColor: 'rgba(220, 38, 38, 0.25)', color: '#DC2626' }
                }
              >
                {connStatus.msg}
              </div>
            )}

            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                  URL Web App Google Apps Script (/exec)
                </label>
                <input
                  type="url"
                  value={draftSheets.webAppUrl}
                  onChange={(e) => setDraftSheets({ ...draftSheets, webAppUrl: e.target.value })}
                  placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                  className="ui-input w-full font-mono text-xs"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                    Spreadsheet ID (Opsional)
                  </label>
                  <input
                    type="text"
                    value={draftSheets.spreadsheetId}
                    onChange={(e) => setDraftSheets({ ...draftSheets, spreadsheetId: e.target.value })}
                    placeholder="Otomatis terisi saat tes koneksi"
                    className="ui-input w-full font-mono text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                    Google Drive Folder ID (Opsional)
                  </label>
                  <input
                    type="text"
                    value={draftSheets.driveFolderId}
                    onChange={(e) => setDraftSheets({ ...draftSheets, driveFolderId: e.target.value })}
                    placeholder="Untuk backup file dokumen"
                    className="ui-input w-full font-mono text-xs"
                  />
                </div>
              </div>

              <label
                className="flex items-center justify-between gap-3 p-3.5 rounded-xl border cursor-pointer"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-page)' }}
              >
                <div>
                  <p className="text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                    Auto-Sync ke Spreadsheet
                  </p>
                  <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                    Kirim perubahan data user &amp; AI secara otomatis ke Apps Script.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={draftSheets.autoSync}
                  onChange={(e) => setDraftSheets({ ...draftSheets, autoSync: e.target.checked })}
                  className="w-4 h-4 accent-[#0A829E] cursor-pointer"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={testingConn}
                  onClick={handleTestSheetsConnection}
                  className="inline-flex items-center gap-1.5 px-4 h-[40px] rounded-xl text-xs font-bold border cursor-pointer hover:bg-[var(--bg-muted)] disabled:opacity-60"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-heading)' }}
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${testingConn ? 'animate-spin' : ''}`} />
                  <span>{testingConn ? 'Menguji...' : 'Tes Koneksi'}</span>
                </button>
                {draftSheets.webAppUrl && (
                  <button
                    type="button"
                    disabled={syncing}
                    onClick={handleManualSync}
                    className="inline-flex items-center gap-1.5 px-4 h-[40px] rounded-xl text-xs font-bold border cursor-pointer hover:bg-[var(--bg-muted)] disabled:opacity-60"
                    style={{ borderColor: 'var(--accent-brand)', color: 'var(--accent-brand)' }}
                  >
                    <Database className="w-3.5 h-3.5" />
                    <span>{syncing ? 'Menyinkronkan...' : 'Tarik Data dari Sheets'}</span>
                  </button>
                )}
              </div>

              <button
                type="submit"
                className="inline-flex items-center gap-2 px-5 h-[40px] rounded-xl text-xs sm:text-sm font-bold text-white cursor-pointer hover:opacity-90"
                style={{ backgroundColor: 'var(--accent-teal)' }}
              >
                <Save className="w-4 h-4" />
                <span>Simpan Koneksi</span>
              </button>
            </div>
          </div>

          <div className="surface-card rounded-2xl p-5 space-y-2.5">
            <h3 className="text-sm font-extrabold flex items-center gap-2">
              <FolderOpen className="w-4 h-4" style={{ color: 'var(--accent-brand)' }} />
              Panduan Singkat Deploy Apps Script
            </h3>
            <ol className="text-xs leading-relaxed space-y-1.5 list-decimal ml-4" style={{ color: 'var(--text-muted)' }}>
              <li>Buka file <code className="font-mono font-semibold" style={{ color: 'var(--text-heading)' }}>google-apps-script/Code.gs</code> di folder proyek ini.</li>
              <li>Buat proyek baru di <strong>script.google.com</strong>, lalu tempel isi <code>Code.gs</code>.</li>
              <li>Klik <strong>Deploy &gt; New deployment &gt; Web app</strong> (Execute as: <strong>Me</strong>, Who has access: <strong>Anyone</strong>).</li>
              <li>Salin URL berakhiran <code>/exec</code> ke kolom di atas lalu klik <strong>Tes Koneksi</strong>.</li>
            </ol>
          </div>
        </form>
      )}

      {/* ============ TAB 4: WA BOT & EMAIL ============ */}
      {tab === 'bot' && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSaveBotConfig(draftBot);
            onNotify('Konfigurasi WA Bot & Email berhasil disimpan!');
          }}
          className="space-y-5 max-w-3xl"
        >
          {/* WhatsApp Bot Card */}
          <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold flex items-center gap-2">
                  <WhatsAppIcon className="w-4 h-4 text-[#16A34A] shrink-0" />
                  Konfigurasi WhatsApp Bot
                </h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  Digunakan untuk mengirim dokumen langsung ke nomor WhatsApp yang diisi user di menu Settings.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer shrink-0" style={{ color: 'var(--text-heading)' }}>
                <input
                  type="checkbox"
                  checked={draftBot.waEnabled}
                  onChange={(e) => setDraftBot({ ...draftBot, waEnabled: e.target.checked })}
                  className="w-4 h-4 accent-[#0A829E] cursor-pointer"
                />
                <span>Aktifkan WA Bot</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                  Provider Gateway WA
                </label>
                <Select
                  value={draftBot.waProvider}
                  onChange={(e) => {
                    const next = e.target.value as WaBotProvider;
                    const presetUrl =
                      next === 'mpwa'
                        ? 'https://wa.diginus.store/send-media'
                        : next === 'fonnte'
                        ? 'https://api.fonnte.com/send'
                        : next === 'wablas'
                        ? 'https://pati.wablas.com/api/send-message'
                        : draftBot.waApiUrl;
                    setDraftBot({ ...draftBot, waProvider: next, waApiUrl: presetUrl });
                  }}
                >
                  <option value="mpwa">MPWA (wa.diginus.store)</option>
                  <option value="fonnte">Fonnte</option>
                  <option value="wablas">Wablas</option>
                  <option value="evolution">Evolution API</option>
                  <option value="custom">Custom REST Endpoint</option>
                </Select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                  Nomor WA Pengirim / Bot (Opsional)
                </label>
                <input
                  type="text"
                  value={draftBot.waSenderNumber}
                  onChange={(e) => setDraftBot({ ...draftBot, waSenderNumber: e.target.value })}
                  placeholder="6282252009575"
                  className="ui-input w-full font-mono"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="block text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                  API Endpoint URL
                </label>
                <input
                  type="url"
                  value={draftBot.waApiUrl}
                  onChange={(e) => setDraftBot({ ...draftBot, waApiUrl: e.target.value })}
                  placeholder="https://api.fonnte.com/send"
                  className="ui-input w-full font-mono text-xs"
                />
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="block text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                  Token / API Key WA Bot
                </label>
                <div className="relative">
                  <input
                    type={showBotToken ? 'text' : 'password'}
                    value={draftBot.waApiToken}
                    onChange={(e) => setDraftBot({ ...draftBot, waApiToken: e.target.value })}
                    placeholder="Masukkan token gateway WA bot..."
                    className="ui-input w-full pr-11 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowBotToken((v) => !v)}
                    className="p-2 rounded-lg absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                    aria-label={showBotToken ? 'Sembunyikan token' : 'Tampilkan token'}
                  >
                    {showBotToken ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 sm:col-span-2">
                <label className="block text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                  Template Pesan Pengantar
                </label>
                <textarea
                  rows={3}
                  value={draftBot.waMessageTemplate}
                  onChange={(e) => setDraftBot({ ...draftBot, waMessageTemplate: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm border outline-none focus:border-[var(--accent-brand)]"
                  style={{
                    backgroundColor: 'var(--bg-page)',
                    borderColor: 'var(--border-subtle)',
                    color: 'var(--text-heading)',
                  }}
                />
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Variabel otomatis: <code>{'{{nama}}'}</code>, <code>{'{{judul}}'}</code>, <code>{'{{tool}}'}</code>.
                </p>
              </div>
            </div>
          </div>

          {/* Email Sender Card */}
          <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-extrabold flex items-center gap-2">
                  <Mail className="w-4 h-4" style={{ color: 'var(--accent-brand)' }} />
                  Pengiriman Email Dokumen (Gratis via Apps Script)
                </h2>
                <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  Menggunakan <code>MailApp.sendEmail</code> bawaan Google Apps Script lengkap dengan lampiran Word (.doc).
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer shrink-0" style={{ color: 'var(--text-heading)' }}>
                <input
                  type="checkbox"
                  checked={draftBot.emailEnabled}
                  onChange={(e) => setDraftBot({ ...draftBot, emailEnabled: e.target.checked })}
                  className="w-4 h-4 accent-[#0A829E] cursor-pointer"
                />
                <span>Aktifkan Email</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                  Nama Pengirim Email
                </label>
                <input
                  type="text"
                  value={draftBot.emailSenderName}
                  onChange={(e) => setDraftBot({ ...draftBot, emailSenderName: e.target.value })}
                  placeholder="Dosen AI by DIGINUS"
                  className="ui-input w-full"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                  Prefix Subjek Email
                </label>
                <input
                  type="text"
                  value={draftBot.emailSubjectPrefix}
                  onChange={(e) => setDraftBot({ ...draftBot, emailSubjectPrefix: e.target.value })}
                  placeholder="[Dosen AI]"
                  className="ui-input w-full"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 h-[42px] rounded-xl text-sm font-bold text-white cursor-pointer hover:opacity-90"
              style={{ backgroundColor: 'var(--accent-teal)' }}
            >
              <Save className="w-4 h-4" />
              <span>Simpan Konfigurasi Bot &amp; Email</span>
            </button>
          </div>
        </form>
      )}

      {/* ============ MODAL: ADD / EDIT USER ============ */}
      {userModalOpen && editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071120]/65 backdrop-blur-sm">
          <div
            className="surface-card rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl"
            style={{ backgroundColor: 'var(--bg-surface)' }}
          >
            <div
              className="px-5 py-4 flex items-center justify-between border-b sticky top-0 z-10"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
              }}
            >
              <h2 className="text-base font-extrabold">
                {users.some((u) => u.id === editingUser.id) ? 'Edit User & Hak Akses' : 'Tambah User Baru'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setUserModalOpen(false);
                  setEditingUser(null);
                }}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-muted)] cursor-pointer"
                aria-label="Tutup modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitUser} className="p-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                    Nama Lengkap &amp; Gelar *
                  </label>
                  <input
                    type="text"
                    required
                    value={editingUser.name}
                    onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                    placeholder="Contoh: Dr. Ahmad Fauzi, M.T."
                    className="ui-input w-full"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                    Email *
                  </label>
                  <input
                    type="email"
                    required
                    value={editingUser.email}
                    onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                    placeholder="dosen@kampus.ac.id"
                    className="ui-input w-full"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                    Kata Sandi
                  </label>
                  <input
                    type="text"
                    value={editingUser.password || ''}
                    onChange={(e) => setEditingUser({ ...editingUser, password: e.target.value })}
                    placeholder="Default: user123"
                    className="ui-input w-full font-mono"
                  />
                </div>

                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                    Perguruan Tinggi
                  </label>
                  <input
                    type="text"
                    value={editingUser.institution}
                    onChange={(e) => setEditingUser({ ...editingUser, institution: e.target.value })}
                    placeholder="Nama kampus"
                    className="ui-input w-full"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                    Role
                  </label>
                  <Select
                    value={editingUser.role}
                    onChange={(e) =>
                      setEditingUser({ ...editingUser, role: e.target.value as UserRole })
                    }
                  >
                    <option value="user">User (Dosen)</option>
                    <option value="admin">Admin</option>
                  </Select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                    Paket Langganan
                  </label>
                  <Select
                    value={editingUser.plan}
                    onChange={(e) =>
                      setEditingUser({ ...editingUser, plan: e.target.value as UserPlan })
                    }
                  >
                    <option value="trial">Trial</option>
                    <option value="reguler">Reguler</option>
                    <option value="unlimited">Unlimited</option>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                  Hak Akses Kategori AI Tools
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {TOOL_CATEGORIES.map((cat) => {
                    const checked = editingUser.allowedCategories.includes(cat.id);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => toggleCategory(cat.id)}
                        className="px-3 py-2.5 rounded-xl text-xs font-bold border text-left flex items-center justify-between gap-2 cursor-pointer transition-all"
                        style={
                          checked
                            ? {
                                backgroundColor: 'rgba(10, 130, 158, 0.12)',
                                borderColor: 'var(--accent-teal)',
                                color: 'var(--accent-teal)',
                              }
                            : {
                                backgroundColor: 'var(--bg-page)',
                                borderColor: 'var(--border-subtle)',
                                color: 'var(--text-muted)',
                              }
                        }
                      >
                        <span className="truncate">{CATEGORY_SHORT[cat.id]}</span>
                        {checked && <Check className="w-3.5 h-3.5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                  Lama Akses / Masa Berlaku
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { label: '+7 Hari', val: addDaysFromToday(7) },
                    { label: '+30 Hari', val: addDaysFromToday(30) },
                    { label: '+1 Semester', val: addDaysFromToday(180) },
                    { label: '+1 Tahun', val: addDaysFromToday(365) },
                    { label: 'Selamanya', val: null },
                  ].map((preset) => {
                    const active = editingUser.expiresAt === preset.val;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => setEditingUser({ ...editingUser, expiresAt: preset.val })}
                        className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border cursor-pointer"
                        style={
                          active
                            ? {
                                backgroundColor: 'var(--accent-brand)',
                                borderColor: 'var(--accent-brand)',
                                color: '#FFFFFF',
                              }
                            : {
                                backgroundColor: 'var(--bg-page)',
                                borderColor: 'var(--border-subtle)',
                                color: 'var(--text-body)',
                              }
                        }
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
                <input
                  type="date"
                  value={editingUser.expiresAt || ''}
                  onChange={(e) =>
                    setEditingUser({
                      ...editingUser,
                      expiresAt: e.target.value || null,
                    })
                  }
                  className="ui-input w-full font-mono"
                />
                <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  Kosongkan tanggal jika ingin memberi akses permanen (Selamanya).
                </p>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <button
                  type="button"
                  onClick={() => {
                    setUserModalOpen(false);
                    setEditingUser(null);
                  }}
                  className="px-4 h-[40px] rounded-xl text-xs font-bold border cursor-pointer"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-heading)' }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 h-[40px] rounded-xl text-xs font-bold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--accent-teal)' }}
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan User</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============ MODAL: ADD / EDIT AI (Nama AI, Model AI, API Key) ============ */}
      {aiModalOpen && editingAi && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071120]/65 backdrop-blur-sm">
          <div
            className="surface-card rounded-2xl w-full max-w-md shadow-2xl overflow-hidden"
            style={{ backgroundColor: 'var(--bg-surface)' }}
          >
            <div
              className="px-5 py-4 flex items-center justify-between border-b"
              style={{ borderColor: 'var(--border-subtle)' }}
            >
              <h2 className="text-base font-extrabold">
                {aiProviders.some((p) => p.id === editingAi.id) ? 'Edit AI & API Key' : 'Tambah AI Baru'}
              </h2>
              <button
                type="button"
                onClick={() => {
                  setAiModalOpen(false);
                  setEditingAi(null);
                }}
                className="p-1.5 rounded-lg hover:bg-[var(--bg-muted)] cursor-pointer"
                aria-label="Tutup modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmitAi} className="p-5 space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                  Nama AI *
                </label>
                <input
                  type="text"
                  required
                  value={editingAi.name}
                  onChange={(e) => setEditingAi({ ...editingAi, name: e.target.value })}
                  placeholder="Contoh: Gemini Utama, OpenAI Kampus, DeepSeek"
                  className="ui-input w-full"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                  Model AI *
                </label>
                <input
                  type="text"
                  required
                  value={editingAi.model}
                  onChange={(e) => setEditingAi({ ...editingAi, model: e.target.value })}
                  placeholder="Contoh: gemini-2.5-pro, gpt-4.1, deepseek-chat"
                  className="ui-input w-full font-mono"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                  API Key
                </label>
                <div className="relative">
                  <input
                    type={showApiKey ? 'text' : 'password'}
                    value={editingAi.apiKey}
                    onChange={(e) => setEditingAi({ ...editingAi, apiKey: e.target.value })}
                    placeholder="Masukkan API Key provider..."
                    className="ui-input w-full pr-11 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKey((v) => !v)}
                    className="p-2 rounded-lg absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer"
                    style={{ color: 'var(--text-muted)' }}
                    aria-label={showApiKey ? 'Sembunyikan API Key' : 'Tampilkan API Key'}
                  >
                    {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                  Base URL Endpoint (Opsional)
                </label>
                <input
                  type="text"
                  value={editingAi.baseUrl || ''}
                  onChange={(e) => setEditingAi({ ...editingAi, baseUrl: e.target.value })}
                  placeholder="https://api.openai.com/v1"
                  className="ui-input w-full font-mono text-xs"
                />
              </div>

              <label
                className="flex items-center justify-between gap-3 p-3 rounded-xl border cursor-pointer"
                style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-page)' }}
              >
                <span className="text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                  Jadikan AI aktif utama
                </span>
                <input
                  type="checkbox"
                  checked={editingAi.isActive}
                  onChange={(e) => setEditingAi({ ...editingAi, isActive: e.target.checked })}
                  className="w-4 h-4 accent-[#0A829E] cursor-pointer"
                />
              </label>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                <button
                  type="button"
                  onClick={() => {
                    setAiModalOpen(false);
                    setEditingAi(null);
                  }}
                  className="px-4 h-[40px] rounded-xl text-xs font-bold border cursor-pointer"
                  style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-heading)' }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-5 h-[40px] rounded-xl text-xs font-bold text-white cursor-pointer"
                  style={{ backgroundColor: 'var(--accent-teal)' }}
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Simpan AI</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
