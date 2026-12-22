import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { LandingPage } from './components/LandingPage';
import { WhatsAppFloat } from './components/WhatsAppFloat';

const LoginPage = lazy(() =>
  import('./components/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const Workspace = lazy(() =>
  import('./components/Workspace').then((m) => ({ default: m.Workspace }))
);
import {
  DEFAULT_AI_PROVIDERS,
  DEFAULT_BOT_CONFIG,
  DEFAULT_MANAGED_USERS,
  DEFAULT_SHEETS_CONFIG,
  isAccessExpired,
} from './data/adminDefaults';
import { DEFAULT_SETTINGS } from './data/tools';
import type {
  AIProviderItem,
  LecturerSettings,
  ManagedUser,
  NotificationBotConfig,
  SavedDoc,
  SheetsConfig,
  ThemeMode,
} from './types';

const STORAGE_KEYS = {
  theme: 'dosenai-theme',
  settings: 'dosenai-settings',
  docs: 'dosenai-docs',
  currentUserId: 'dosenai-current-user-id',
  users: 'dosenai-managed-users',
  aiProviders: 'dosenai-ai-providers',
  sheetsConfig: 'dosenai-sheets-config',
  botConfig: 'dosenai-bot-config',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function App() {
  const [view, setView] = useState<'landing' | 'login' | 'workspace'>('landing');
  const [initialToolId, setInitialToolId] = useState<string>('rps-obe');

  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.theme) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [settings, setSettings] = useState<LecturerSettings>(() =>
    readJson<LecturerSettings>(STORAGE_KEYS.settings, DEFAULT_SETTINGS)
  );

  const [savedDocs, setSavedDocs] = useState<SavedDoc[]>(() =>
    readJson<SavedDoc[]>(STORAGE_KEYS.docs, [])
  );

  const [managedUsers, setManagedUsers] = useState<ManagedUser[]>(() => {
    const loaded = readJson<ManagedUser[]>(STORAGE_KEYS.users, DEFAULT_MANAGED_USERS);
    return loaded.map((u) => {
      if (u.password) return u;
      return { ...u, password: u.role === 'admin' ? 'admin123' : 'user123' };
    });
  });

  const [aiProviders, setAiProviders] = useState<AIProviderItem[]>(() =>
    readJson<AIProviderItem[]>(STORAGE_KEYS.aiProviders, DEFAULT_AI_PROVIDERS)
  );

  const [sheetsConfig, setSheetsConfig] = useState<SheetsConfig>(() =>
    readJson<SheetsConfig>(STORAGE_KEYS.sheetsConfig, DEFAULT_SHEETS_CONFIG)
  );

  const [botConfig, setBotConfig] = useState<NotificationBotConfig>(() =>
    readJson<NotificationBotConfig>(STORAGE_KEYS.botConfig, DEFAULT_BOT_CONFIG)
  );

  const [currentUserId, setCurrentUserId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(STORAGE_KEYS.currentUserId);
    } catch {
      return null;
    }
  });

  const currentUser = useMemo(
    () => (currentUserId ? managedUsers.find((u) => u.id === currentUserId) || null : null),
    [currentUserId, managedUsers]
  );

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_KEYS.theme, theme);
    } catch {}
  }, [theme]);

  const postToSheets = async (payload: Record<string, unknown>) => {
    if (!sheetsConfig.autoSync || !sheetsConfig.webAppUrl.trim()) return;
    try {
      await fetch(sheetsConfig.webAppUrl.trim(), {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify(payload),
      });
    } catch {
      // Non-blocking background sync
    }
  };

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleOpenWorkspace = (toolId = 'rps-obe') => {
    setInitialToolId(toolId);
    if (currentUser) {
      setView('workspace');
    } else {
      setView('login');
    }
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleBackToLanding = () => {
    setView('landing');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleLoginSuccess = (user: ManagedUser) => {
    setCurrentUserId(user.id);
    try {
      localStorage.setItem(STORAGE_KEYS.currentUserId, user.id);
    } catch {}
    setView('workspace');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  const handleGoogleLogin = (email: string, name: string): { ok: boolean; error?: string } => {
    const normalized = email.trim().toLowerCase();
    const existing = managedUsers.find((u) => u.email.toLowerCase() === normalized);

    if (existing) {
      if (existing.status === 'suspended') {
        return { ok: false, error: 'Akun Google ini sedang disuspend oleh Admin.' };
      }
      if (isAccessExpired(existing.expiresAt)) {
        return { ok: false, error: 'Batas akses demo 1 jam untuk akun Google ini telah berakhir. Hubungi Admin untuk perpanjangan.' };
      }
      handleLoginSuccess(existing);
      return { ok: true };
    }

    // Batas akses demo login Google: 1 jam sejak login pertama
    const exp = new Date(Date.now() + 60 * 60 * 1000);
    const newUser: ManagedUser = {
      id: `usr-g-${Date.now()}`,
      name,
      email: normalized,
      password: '',
      institution: 'Google Account (Demo 1 Jam)',
      role: 'user',
      plan: 'trial',
      status: 'aktif',
      allowedCategories: ['kurikulum', 'asesmen'],
      expiresAt: exp.toISOString(),
      createdAt: new Date().toISOString().split('T')[0],
    };

    setManagedUsers((prev) => {
      const next = [newUser, ...prev];
      try {
        localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(next));
      } catch {}
      void postToSheets({ action: 'saveUsers', users: next });
      return next;
    });
    handleLoginSuccess(newUser);
    return { ok: true };
  };

  const handleLogout = () => {
    setCurrentUserId(null);
    try {
      localStorage.removeItem(STORAGE_KEYS.currentUserId);
    } catch {}
    setView('login');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  };

  // Auto-logout saat batas waktu demo (mis. Google 1 jam) berakhir
  useEffect(() => {
    if (!currentUser || !currentUser.expiresAt || !currentUser.expiresAt.includes('T')) return;
    if (isAccessExpired(currentUser.expiresAt)) {
      handleLogout();
      return;
    }
    const timer = window.setInterval(() => {
      if (isAccessExpired(currentUser.expiresAt)) {
        handleLogout();
      }
    }, 30 * 1000);
    return () => window.clearInterval(timer);
  }, [currentUser]);

  const userDocs = useMemo(() => {
    if (!currentUser) return [];
    if (currentUser.role === 'admin') return savedDocs;
    return savedDocs.filter(
      (d) => !d.userId || d.userId === currentUser.id || d.userEmail === currentUser.email
    );
  }, [savedDocs, currentUser]);

  const handleSaveSettings = (next: LecturerSettings) => {
    setSettings(next);
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(next));
      if (currentUser) {
        localStorage.setItem(`${STORAGE_KEYS.settings}-${currentUser.id}`, JSON.stringify(next));
      }
    } catch {}
    if (currentUser) {
      void postToSheets({
        action: 'saveSettings',
        userId: currentUser.id,
        userEmail: currentUser.email,
        settings: next,
      });
    }
  };

  const handleSaveDoc = (doc: SavedDoc) => {
    const scopedDoc: SavedDoc = {
      ...doc,
      userId: doc.userId || currentUser?.id,
      userEmail: doc.userEmail || currentUser?.email,
    };
    setSavedDocs((prev) => {
      const next = [scopedDoc, ...prev];
      try {
        localStorage.setItem(STORAGE_KEYS.docs, JSON.stringify(next));
      } catch {}
      return next;
    });
    void postToSheets({
      action: 'backupDocToDrive',
      userId: currentUser?.id || 'anon',
      userEmail: currentUser?.email || 'tanpa-email',
      userName: currentUser?.name || 'Dosen',
      doc: scopedDoc,
    });
  };

  const handleDeleteDoc = (id: string) => {
    setSavedDocs((prev) => {
      const next = prev.filter((d) => d.id !== id);
      try {
        localStorage.setItem(STORAGE_KEYS.docs, JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const handleSaveManagedUser = (user: ManagedUser) => {
    setManagedUsers((prev) => {
      const exists = prev.some((u) => u.id === user.id);
      const userWithPass = {
        ...user,
        password: user.password || (user.role === 'admin' ? 'admin123' : 'user123'),
      };
      const next = exists
        ? prev.map((u) => (u.id === user.id ? userWithPass : u))
        : [userWithPass, ...prev];
      try {
        localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(next));
      } catch {}
      void postToSheets({ action: 'saveUsers', users: next });
      return next;
    });
  };

  const handleDeleteManagedUser = (id: string) => {
    setManagedUsers((prev) => {
      const next = prev.filter((u) => u.id !== id);
      try {
        localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(next));
      } catch {}
      void postToSheets({ action: 'saveUsers', users: next });
      return next;
    });
    if (currentUserId === id) {
      handleLogout();
    }
  };

  const handleSaveAiProviders = (next: AIProviderItem[]) => {
    setAiProviders(next);
    try {
      localStorage.setItem(STORAGE_KEYS.aiProviders, JSON.stringify(next));
    } catch {}
    void postToSheets({ action: 'saveAIProviders', aiProviders: next });
  };

  const handleSaveSheetsConfig = (next: SheetsConfig) => {
    setSheetsConfig(next);
    try {
      localStorage.setItem(STORAGE_KEYS.sheetsConfig, JSON.stringify(next));
    } catch {}
  };

  const handleSaveBotConfig = (next: NotificationBotConfig) => {
    setBotConfig(next);
    try {
      localStorage.setItem(STORAGE_KEYS.botConfig, JSON.stringify(next));
    } catch {}
  };

  const handleSyncFromSheets = async () => {
    const url = sheetsConfig.webAppUrl.trim();
    if (!url) return;
    try {
      const sep = url.includes('?') ? '&' : '?';
      const res = await fetch(`${url}${sep}action=getAll`);
      const data = await res.json();
      if (data && data.ok) {
        if (Array.isArray(data.users) && data.users.length > 0) {
          setManagedUsers(data.users);
          try {
            localStorage.setItem(STORAGE_KEYS.users, JSON.stringify(data.users));
          } catch {}
        }
        if (Array.isArray(data.aiProviders) && data.aiProviders.length > 0) {
          setAiProviders(data.aiProviders);
          try {
            localStorage.setItem(STORAGE_KEYS.aiProviders, JSON.stringify(data.aiProviders));
          } catch {}
        }
        const updated = { ...sheetsConfig, lastSyncedAt: new Date().toISOString() };
        handleSaveSheetsConfig(updated);
      }
    } catch {
      // Handled gracefully
    }
  };

  if (view === 'login' || (view === 'workspace' && !currentUser)) {
    return (
      <>
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center text-sm font-semibold" style={{ backgroundColor: 'var(--bg-page)', color: 'var(--text-muted)' }}>
              Memuat halaman login...
            </div>
          }
        >
          <LoginPage
            theme={theme}
            onToggleTheme={handleToggleTheme}
            users={managedUsers}
            onLoginSuccess={handleLoginSuccess}
            onGoogleLogin={handleGoogleLogin}
            onBackToLanding={handleBackToLanding}
          />
        </Suspense>
        <WhatsAppFloat />
      </>
    );
  }

  if (view === 'workspace' && currentUser) {
    return (
      <>
        <Suspense
          fallback={
            <div className="min-h-screen flex items-center justify-center text-sm font-semibold" style={{ backgroundColor: 'var(--bg-page)', color: 'var(--text-muted)' }}>
              Memuat workspace Dosen AI...
            </div>
          }
        >
          <Workspace
            theme={theme}
            onToggleTheme={handleToggleTheme}
            onBackToLanding={handleBackToLanding}
            initialToolId={initialToolId}
            settings={settings}
            onSaveSettings={handleSaveSettings}
            savedDocs={userDocs}
            onSaveDoc={handleSaveDoc}
            onDeleteDoc={handleDeleteDoc}
            currentUser={currentUser}
            onLogout={handleLogout}
            managedUsers={managedUsers}
            onSaveManagedUser={handleSaveManagedUser}
            onDeleteManagedUser={handleDeleteManagedUser}
            aiProviders={aiProviders}
            onSaveAiProviders={handleSaveAiProviders}
            sheetsConfig={sheetsConfig}
            onSaveSheetsConfig={handleSaveSheetsConfig}
            onSyncFromSheets={handleSyncFromSheets}
            botConfig={botConfig}
            onSaveBotConfig={handleSaveBotConfig}
          />
        </Suspense>
        <WhatsAppFloat />
      </>
    );
  }

  return (
    <>
      <LandingPage
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onOpenWorkspace={handleOpenWorkspace}
        savedDocsCount={savedDocs.length}
      />
      <WhatsAppFloat />
    </>
  );
}

export default App;
