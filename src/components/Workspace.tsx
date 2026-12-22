import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  ArrowLeft,
  Bold,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  CopyPlus,
  Cpu,
  FileDown,
  FileText,
  FolderOpen,
  Heading1,
  Heading2,
  Heading3,
  Home,
  Info,
  Italic,
  List,
  ListOrdered,
  Lock,
  LogOut,
  Mail,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Printer,
  Redo2,
  Save,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Underline,
  Undo2,
  X,
} from 'lucide-react';
import { formatShortDate, getRemainingLabel } from '../data/adminDefaults';
import { TOOLS, TOOL_CATEGORIES } from '../data/tools';
import type {
  AIProviderItem,
  LecturerSettings,
  ManagedUser,
  NotificationBotConfig,
  SavedDoc,
  SheetsConfig,
  ThemeMode,
  ToolCategory,
  ToolDefinition,
  WorkspaceSection,
} from '../types';
import { generateWithProgress } from '../utils/aiClient';
import {
  generateAcademicDocument,
  generatePromptSummary,
} from '../utils/documentGenerator';
import {
  copyRichText,
  downloadAsWordDoc,
  formatIndonesianDate,
  printDocumentAsPdf,
} from '../utils/exportHelpers';
import { CommandPalette } from './CommandPalette';
import { Logo } from './Logo';

const AdminPanel = lazy(() =>
  import('./AdminPanel').then((m) => ({ default: m.AdminPanel }))
);
import { Select } from './Select';
import { ThemeToggle } from './ThemeToggle';
import { ToolIcon } from './ToolIcon';
import { WhatsAppIcon } from './WhatsAppIcon';

interface WorkspaceProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onBackToLanding: () => void;
  initialToolId: string;
  settings: LecturerSettings;
  onSaveSettings: (next: LecturerSettings) => void;
  savedDocs: SavedDoc[];
  onSaveDoc: (doc: SavedDoc) => void;
  onDeleteDoc: (id: string) => void;
  currentUser: ManagedUser;
  onLogout: () => void;
  managedUsers: ManagedUser[];
  onSaveManagedUser: (user: ManagedUser) => void;
  onDeleteManagedUser: (id: string) => void;
  aiProviders: AIProviderItem[];
  onSaveAiProviders: (next: AIProviderItem[]) => void;
  sheetsConfig: SheetsConfig;
  onSaveSheetsConfig: (next: SheetsConfig) => void;
  onSyncFromSheets: () => Promise<void>;
  botConfig: NotificationBotConfig;
  onSaveBotConfig: (next: NotificationBotConfig) => void;
}

function buildInitialValues(tool: ToolDefinition, settings: LecturerSettings): Record<string, string> {
  const vals: Record<string, string> = {};
  for (const field of tool.fields) {
    const autoVal = field.autoFillKey ? settings[field.autoFillKey] : undefined;
    if (typeof autoVal === 'string' && autoVal) {
      vals[field.id] = autoVal;
    } else if (field.defaultValue) {
      vals[field.id] = field.defaultValue;
    } else {
      vals[field.id] = '';
    }
  }
  return vals;
}

export function Workspace({
  theme,
  onToggleTheme,
  onBackToLanding,
  initialToolId,
  settings,
  onSaveSettings,
  savedDocs,
  onSaveDoc,
  onDeleteDoc,
  currentUser,
  onLogout,
  managedUsers,
  onSaveManagedUser,
  onDeleteManagedUser,
  aiProviders,
  onSaveAiProviders,
  sheetsConfig,
  onSaveSheetsConfig,
  onSyncFromSheets,
  botConfig,
  onSaveBotConfig,
}: WorkspaceProps) {
  const [section, setSection] = useState<WorkspaceSection>('tools');
  const [selectedToolId, setSelectedToolId] = useState<string>(initialToolId || 'rps-obe');
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [mobilePane, setMobilePane] = useState<'form' | 'output'>('form');
  const [formCollapsed, setFormCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [docCategoryFilter, setDocCategoryFilter] = useState<ToolCategory | 'all'>('all');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const selectedTool = useMemo(
    () => TOOLS.find((t) => t.id === selectedToolId) || TOOLS[0],
    [selectedToolId]
  );

  const [formValues, setFormValues] = useState<Record<string, string>>(() =>
    buildInitialValues(selectedTool, settings)
  );
  const [isGenerating, setIsGenerating] = useState(false);
  const [genStage, setGenStage] = useState('');
  const [docTitle, setDocTitle] = useState('');
  const [docSubtitle, setDocSubtitle] = useState('');
  const [promptSummary, setPromptSummary] = useState('');
  const [summaryExpanded, setSummaryExpanded] = useState(false);
  const [outputHtml, setOutputHtml] = useState('');
  const [includeLetterhead, setIncludeLetterhead] = useState<boolean>(
    () => Boolean(settings.kopDefaultEnabled)
  );
  const [autosaveStatus, setAutosaveStatus] = useState<string | null>(null);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [lockedToolModal, setLockedToolModal] = useState<ToolDefinition | null>(null);
  const [pinnedIds, setPinnedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('dosenai-pinned-tools');
      return raw ? (JSON.parse(raw) as string[]) : ['rps-obe', 'sap'];
    } catch {
      return ['rps-obe', 'sap'];
    }
  });
  const [toast, setToast] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [draftSettings, setDraftSettings] = useState<LecturerSettings>(settings);

  const editorRef = useRef<HTMLDivElement>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  // Global Ctrl+K / Cmd+K shortcut for Command Palette
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Load saved draft (if any) when switching tools
  useEffect(() => {
    const initialVals = buildInitialValues(selectedTool, settings);
    setFormValues(initialVals);

    let restored = false;
    try {
      const draftRaw = localStorage.getItem(`dosenai-draft-${selectedTool.id}`);
      if (draftRaw) {
        const draft = JSON.parse(draftRaw) as { title?: string; subtitle?: string; html?: string; promptSummary?: string };
        if (draft.html && draft.html.trim().length > 20) {
          setDocTitle(draft.title || selectedTool.name);
          setDocSubtitle(draft.subtitle || settings.programStudi);
          setPromptSummary(draft.promptSummary || generatePromptSummary(selectedTool, initialVals));
          setOutputHtml(draft.html);
          if (editorRef.current) editorRef.current.innerHTML = draft.html;
          setAutosaveStatus('Draf dipulihkan');
          restored = true;
        }
      }
    } catch {}

    if (!restored) {
      const generated = generateAcademicDocument(selectedTool, initialVals, settings);
      setDocTitle(generated.title);
      setDocSubtitle(generated.subtitle);
      setPromptSummary(generatePromptSummary(selectedTool, initialVals));
      setOutputHtml(generated.html);
      if (editorRef.current) {
        editorRef.current.innerHTML = generated.html;
      }
      setAutosaveStatus(null);
    }
  }, [selectedTool, settings]);

  // Autosave draft on edit
  useEffect(() => {
    if (!outputHtml || isGenerating) return;
    const timer = window.setTimeout(() => {
      try {
        localStorage.setItem(
          `dosenai-draft-${selectedTool.id}`,
          JSON.stringify({
            title: docTitle,
            subtitle: docSubtitle,
            promptSummary,
            html: outputHtml,
          })
        );
        setAutosaveStatus('Tersimpan otomatis');
      } catch {}
    }, 800);
    return () => window.clearTimeout(timer);
  }, [outputHtml, docTitle, docSubtitle, promptSummary, selectedTool.id, isGenerating]);

  useEffect(() => {
    setDraftSettings(settings);
  }, [settings]);

  const togglePin = (toolId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setPinnedIds((prev) => {
      const next = prev.includes(toolId)
        ? prev.filter((id) => id !== toolId)
        : [toolId, ...prev];
      try {
        localStorage.setItem('dosenai-pinned-tools', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  const buildLetterheadHtml = () => {
    const logoImg = settings.kopLogoDataUrl
      ? `<img src="${settings.kopLogoDataUrl}" alt="Logo" style="width:64px;height:64px;object-fit:contain;" />`
      : '';
    const topLine = settings.kopBarisAtas
      ? `<div style="font-size:8.5pt;font-weight:700;letter-spacing:0.04em;text-transform:uppercase;">${settings.kopBarisAtas}</div>`
      : '';
    const addr = settings.kopAlamat
      ? `<div style="font-size:8.5pt;margin-top:2px;">${settings.kopAlamat}</div>`
      : '';
    const contact = settings.kopKontak
      ? `<div style="font-size:8pt;color:#475569;">${settings.kopKontak}</div>`
      : '';
    return `<table style="width:100%;border:none;border-bottom:3px double #142B50;margin-bottom:16px;padding-bottom:8px;">
  <tr>
    ${logoImg ? `<td style="width:76px;border:none;vertical-align:middle;padding:0 10px 8px 0;">${logoImg}</td>` : ''}
    <td style="border:none;text-align:center;vertical-align:middle;padding:0 0 8px 0;">
      ${topLine}
      <div style="font-size:13pt;font-weight:800;letter-spacing:0.03em;text-transform:uppercase;">${settings.universitas}</div>
      <div style="font-size:10.5pt;font-weight:700;">${settings.fakultas}</div>
      <div style="font-size:9.5pt;font-weight:600;">Program Studi ${settings.programStudi}</div>
      ${addr}
      ${contact}
    </td>
  </tr>
</table>`;
  };

  const handleKopLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1024 * 1024) {
      showToast('Ukuran logo maksimal 1 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setDraftSettings((prev) => ({ ...prev, kopLogoDataUrl: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  };

  const getExportHtml = () => {
    const raw = editorRef.current?.innerHTML || outputHtml;
    return includeLetterhead ? `${buildLetterheadHtml()}\n${raw}` : raw;
  };

  const isToolLocked = (tool: ToolDefinition) =>
    currentUser.role !== 'admin' && !currentUser.allowedCategories.includes(tool.category);

  const handleSelectTool = (toolId: string) => {
    const target = TOOLS.find((t) => t.id === toolId);
    if (target && isToolLocked(target)) {
      setLockedToolModal(target);
      setMobileSidebarOpen(false);
      return;
    }
    setSelectedToolId(toolId);
    setSection('tools');
    setMobileSidebarOpen(false);
    setMobilePane('form');
  };

  // Keep contentEditable editor synced whenever it remounts
  // (e.g. after generation completes, or returning from Docs / Settings / Admin)
  useEffect(() => {
    if (section !== 'tools' || isGenerating) return;
    if (editorRef.current && editorRef.current.innerHTML !== outputHtml) {
      editorRef.current.innerHTML = outputHtml;
    }
  }, [section, isGenerating, outputHtml]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsGenerating(true);
    setGenStage('Menyiapkan permintaan...');
    const currentTool = selectedTool;
    const currentValues = { ...formValues };

    const result = await generateWithProgress(
      currentTool,
      currentValues,
      settings,
      aiProviders.find((p) => p.isActive) || aiProviders[0] || null,
      sheetsConfig,
      (stage) => setGenStage(stage)
    );

    const summary = generatePromptSummary(currentTool, currentValues);
    setDocTitle(result.title);
    setDocSubtitle(result.subtitle);
    setPromptSummary(summary);
    setOutputHtml(result.html);
    if (editorRef.current) {
      editorRef.current.innerHTML = result.html;
    }
    setIsGenerating(false);
    setGenStage('');
    setMobilePane('output');
    showToast(
      result.source === 'api'
        ? `${currentTool.shortName} selesai via ${result.modelUsed}!`
        : `${currentTool.shortName} berhasil dibuat!`
    );
  };

  const execEditorCmd = (cmd: string, value?: string) => {
    if (!editorRef.current) return;
    editorRef.current.focus();
    document.execCommand(cmd, false, value);
    setOutputHtml(editorRef.current.innerHTML);
  };

  const handleSaveCurrentToDocs = () => {
    const html = editorRef.current?.innerHTML || outputHtml;
    if (!html) return;
    const now = new Date().toISOString();
    const doc: SavedDoc = {
      id: `doc-${Date.now()}`,
      toolId: selectedTool.id,
      toolName: selectedTool.shortName,
      category: selectedTool.category,
      title: docTitle || selectedTool.name,
      subtitle: docSubtitle || settings.programStudi,
      promptSummary,
      htmlContent: html,
      createdAt: now,
      updatedAt: now,
    };
    onSaveDoc(doc);
    showToast('Dokumen disimpan ke Docs!');
  };

  const handleCopy = async () => {
    const html = getExportHtml();
    const ok = await copyRichText(html, editorRef.current);
    if (ok) {
      setCopied(true);
      showToast('Dokumen disalin ke clipboard');
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownloadWord = () => {
    const html = getExportHtml();
    downloadAsWordDoc(docTitle || selectedTool.name, html);
    showToast('Mengunduh file Word (.doc)...');
  };

  const handleSendToWhatsApp = async (override?: { title: string; toolName: string; htmlContent: string }) => {
    const targetRaw = (settings.nomorWa || '').replace(/[^0-9]/g, '');
    if (!targetRaw) {
      showToast('Isi Nomor WhatsApp di menu Settings terlebih dahulu.');
      setSection('settings');
      return;
    }
    const target = targetRaw.startsWith('0') ? `62${targetRaw.slice(1)}` : targetRaw;
    const title = override?.title || docTitle || selectedTool.name;
    const toolName = override?.toolName || selectedTool.shortName;
    const htmlContent = override?.htmlContent || getExportHtml();
    const message = (botConfig.waMessageTemplate || 'Dokumen *{{judul}}* ({{tool}}) sudah siap.')
      .replace(/\{\{nama\}\}/g, settings.namaDosen || currentUser.name)
      .replace(/\{\{judul\}\}/g, title)
      .replace(/\{\{tool\}\}/g, toolName);

    if (botConfig.waEnabled && botConfig.waApiToken && sheetsConfig.webAppUrl.trim()) {
      showToast('Mengirim dokumen via WA Bot...');
      try {
        const res = await fetch(sheetsConfig.webAppUrl.trim(), {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'sendWhatsApp',
            target,
            message,
            title,
            htmlContent,
            sender: botConfig.waSenderNumber,
            provider: botConfig.waProvider,
            apiUrl: botConfig.waApiUrl,
            apiToken: botConfig.waApiToken,
            userEmail: currentUser.email,
            userName: currentUser.name,
          }),
        });
        const data = await res.json();
        if (data && data.ok) {
          showToast(`Berhasil dikirim ke WhatsApp ${settings.nomorWa}!`);
          return;
        }
      } catch {}
    }

    // Fallback: open WhatsApp Web / App with prefilled message
    window.open(`https://wa.me/${target}?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    showToast('Membuka WhatsApp dengan pesan siap kirim...');
  };

  const handleSendToEmail = async (override?: { title: string; htmlContent: string; promptSummary?: string }) => {
    const to = (settings.emailDokumen || currentUser.email || '').trim();
    if (!to) {
      showToast('Isi Email Pengiriman di menu Settings terlebih dahulu.');
      setSection('settings');
      return;
    }
    const title = override?.title || docTitle || selectedTool.name;
    const subject = `${botConfig.emailSubjectPrefix || '[Dosen AI]'} ${title}`;
    const htmlContent = override?.htmlContent || getExportHtml();
    const summaryText = override?.promptSummary ?? promptSummary;

    if (botConfig.emailEnabled && sheetsConfig.webAppUrl.trim()) {
      showToast(`Mengirim email ke ${to}...`);
      try {
        const res = await fetch(sheetsConfig.webAppUrl.trim(), {
          method: 'POST',
          headers: { 'Content-Type': 'text/plain;charset=utf-8' },
          body: JSON.stringify({
            action: 'sendEmail',
            to,
            subject,
            title,
            senderName: botConfig.emailSenderName || 'Dosen AI by DIGINUS',
            htmlContent,
          }),
        });
        const data = await res.json();
        if (data && data.ok) {
          showToast(`Email + lampiran Word terkirim ke ${to}!`);
          return;
        }
      } catch {}
    }

    // Fallback: mailto link
    const plainSummary = `${title}\n\n${summaryText || ''}`.slice(0, 600);
    window.location.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(plainSummary)}`;
    showToast(`Membuka aplikasi email untuk ${to}...`);
  };

  const handleDuplicateDoc = (doc: SavedDoc) => {
    const now = new Date().toISOString();
    const copy: SavedDoc = {
      ...doc,
      id: `doc-${Date.now()}`,
      title: `${doc.title} (Salinan)`,
      createdAt: now,
      updatedAt: now,
    };
    onSaveDoc(copy);
    showToast('Dokumen berhasil diduplikasi!');
  };

  const handlePrintPdf = () => {
    const html = getExportHtml();
    printDocumentAsPdf(docTitle || selectedTool.name, html);
    showToast('Menyiapkan pratinjau cetak / PDF...');
  };

  const handleOpenSavedDoc = (doc: SavedDoc) => {
    setSelectedToolId(doc.toolId);
    setSection('tools');
    window.setTimeout(() => {
      setDocTitle(doc.title);
      setDocSubtitle(doc.subtitle);
      setPromptSummary(doc.promptSummary);
      setOutputHtml(doc.htmlContent);
      if (editorRef.current) {
        editorRef.current.innerHTML = doc.htmlContent;
      }
      setMobilePane('output');
    }, 30);
  };

  const filteredToolsBySearch = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return TOOLS;
    return TOOLS.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.categoryLabel.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const filteredDocs = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return savedDocs.filter((d) => {
      const catOk = docCategoryFilter === 'all' || d.category === docCategoryFilter;
      const qOk =
        !q ||
        d.title.toLowerCase().includes(q) ||
        d.toolName.toLowerCase().includes(q) ||
        d.subtitle.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [savedDocs, docCategoryFilter, searchQuery]);

  const currentRole = currentUser.role;
  const remainingLabel = getRemainingLabel(currentUser.expiresAt);

  const activeModel = useMemo(
    () => aiProviders.find((p) => p.isActive) || aiProviders[0] || { id: 'default', name: 'Default AI', model: 'belum-diatur', apiKey: '', isActive: true },
    [aiProviders]
  );

  const sidebarContent = (
    <div className="flex flex-col h-full text-[#E3EFF8]" style={{ backgroundColor: 'var(--bg-sidebar)' }}>
      {/* Brand Header */}
      <div className="px-4 py-4 flex items-center justify-between border-b border-white/10">
        <Logo variant="light" onClick={onBackToLanding} />
        <button
          type="button"
          onClick={() => setMobileSidebarOpen(false)}
          className="lg:hidden p-1.5 rounded-lg hover:bg-white/10 text-white cursor-pointer"
          aria-label="Tutup sidebar"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Scrollable Navigation */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {/* Core Menu */}
        <div className="space-y-1">
          {[
            { id: 'docs' as const, label: 'Docs', icon: FolderOpen, count: savedDocs.length },
            { id: 'settings' as const, label: 'Settings', icon: Settings },
            ...(currentRole === 'admin'
              ? [{ id: 'admin' as const, label: 'Admin Panel', icon: ShieldCheck, count: managedUsers.length }]
              : []),
          ].map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setSection(item.id);
                  setMobileSidebarOpen(false);
                }}
                className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer hover:bg-white/5"
                style={{
                  backgroundColor: active ? 'var(--bg-sidebar-active)' : 'transparent',
                  color: active ? '#FFFFFF' : '#CFE3F3',
                }}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4" />
                  {item.label}
                </span>
                {typeof item.count === 'number' && (
                  <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-white/12 text-[#CFE3F3]">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Favorit / Pinned Tools */}
        {pinnedIds.length > 0 && (
          <div className="space-y-1">
            <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-[#FFBA49] mb-1.5 flex items-center gap-1.5">
              <Star className="w-3 h-3 fill-[#FFBA49]" />
              Favorit
            </p>
            {pinnedIds
              .map((id) => TOOLS.find((t) => t.id === id))
              .filter((t): t is ToolDefinition => Boolean(t))
              .map((tool) => {
                const isActive = section === 'tools' && selectedToolId === tool.id;
                const locked = isToolLocked(tool);
                return (
                  <button
                    key={`pin-${tool.id}`}
                    type="button"
                    onClick={() => handleSelectTool(tool.id)}
                    className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-[13px] text-left transition-all cursor-pointer ${
                      isActive ? 'font-semibold' : 'font-medium hover:bg-white/5'
                    }`}
                    style={{
                      backgroundColor: isActive ? 'var(--bg-sidebar-active)' : 'transparent',
                      color: isActive ? '#FFFFFF' : '#C5D7EA',
                    }}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <ToolIcon
                        name={tool.iconName}
                        className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#FFBA49]' : 'text-[#7DA4CE]'}`}
                      />
                      <span className="truncate">{tool.shortName}</span>
                    </span>
                    {locked && <Lock className="w-3 h-3 shrink-0 text-[#FFBA49]/80" />}
                  </button>
                );
              })}
          </div>
        )}

        {/* Categorized AI Tools */}
        {TOOL_CATEGORIES.map((cat) => {
          const items = filteredToolsBySearch.filter((t) => t.category === cat.id);
          if (items.length === 0) return null;
          return (
            <div key={cat.id} className="space-y-1">
              <p className="px-3 text-[10px] font-bold uppercase tracking-widest text-[#8AA5C5] mb-1.5">
                {cat.label}
              </p>
              {items.map((tool) => {
                const isActive = section === 'tools' && selectedToolId === tool.id;
                const locked = isToolLocked(tool);
                const pinned = pinnedIds.includes(tool.id);
                return (
                  <div
                    key={tool.id}
                    className={`group flex items-center rounded-xl transition-all ${
                      isActive ? 'font-semibold' : 'font-medium hover:bg-white/5'
                    }`}
                    style={{
                      backgroundColor: isActive ? 'var(--bg-sidebar-active)' : 'transparent',
                      color: isActive ? '#FFFFFF' : '#C5D7EA',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectTool(tool.id)}
                      className="flex-1 min-w-0 flex items-center gap-2.5 px-3 py-2 text-[13px] text-left cursor-pointer"
                    >
                      <ToolIcon
                        name={tool.iconName}
                        className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#FFBA49]' : locked ? 'text-[#5C7394]' : 'text-[#7DA4CE]'}`}
                      />
                      <span className={`truncate ${locked ? 'opacity-65' : ''}`}>
                        {tool.shortName}
                      </span>
                    </button>
                    {locked ? (
                      <Lock className="w-3 h-3 mr-2.5 shrink-0 text-[#FFBA49]/85" />
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => togglePin(tool.id, e)}
                        title={pinned ? 'Hapus dari favorit' : 'Sematkan ke favorit'}
                        aria-label={pinned ? 'Hapus dari favorit' : 'Sematkan ke favorit'}
                        className={`p-1.5 mr-1 rounded-lg transition-opacity cursor-pointer ${
                          pinned ? 'opacity-100 text-[#FFBA49]' : 'opacity-0 group-hover:opacity-70 text-[#8AA5C5] hover:text-[#FFBA49]'
                        }`}
                      >
                        <Star className={`w-3 h-3 ${pinned ? 'fill-[#FFBA49]' : ''}`} />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Minimal Sidebar Footer */}
      <div className="p-3 border-t border-white/10">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onBackToLanding}
            className="flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold text-[#CFE3F3] hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Beranda</span>
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center justify-center gap-1.5 py-2 rounded-xl text-xs font-semibold text-[#FFB4B4] hover:bg-red-500/15 transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: 'var(--bg-page)' }}>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[272px] shrink-0 sticky top-0 h-screen border-r border-white/10 z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileSidebarOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-[#071120]/65 backdrop-blur-sm"
            onClick={() => setMobileSidebarOpen(false)}
          />
          <aside className="relative w-[280px] max-w-[85vw] h-full shadow-2xl z-10">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Utility Header */}
        <header
          className="sticky top-0 z-20 h-[64px] px-4 sm:px-6 flex items-center justify-between gap-3 border-b"
          style={{
            backgroundColor: 'color-mix(in srgb, var(--bg-surface) 92%, transparent)',
            backdropFilter: 'blur(12px)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl border cursor-pointer shrink-0"
              style={{
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-heading)',
                backgroundColor: 'var(--bg-surface)',
              }}
              aria-label="Buka navigasi"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="relative w-full max-w-sm">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" style={{ color: 'var(--text-muted)' }} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari tool atau dokumen..."
                className="w-full pl-9 pr-16 py-2 rounded-xl text-xs sm:text-sm border outline-none transition-all focus:border-[var(--accent-brand)]"
                style={{
                  backgroundColor: 'var(--bg-page)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-heading)',
                }}
              />
              <button
                type="button"
                onClick={() => setPaletteOpen(true)}
                className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md border text-[10px] font-mono font-bold absolute right-2 top-1/2 -translate-y-1/2 cursor-pointer hover:border-[var(--accent-brand)]"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-muted)',
                }}
                title="Buka pencarian cepat (Ctrl+K)"
              >
                Ctrl+K
              </button>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {currentRole === 'admin' ? (
              <div
                className="hidden md:inline-flex items-center gap-1.5 pl-2.5 pr-1.5 h-[36px] rounded-xl border text-xs transition-colors hover:border-[var(--border-strong)]"
                style={{
                  backgroundColor: 'var(--bg-page)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-heading)',
                }}
              >
                <Cpu className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--accent-teal)' }} />
                <Select
                  variant="header"
                  fullWidth={false}
                  aria-label="Pilih AI Aktif"
                  value={activeModel.id}
                  onChange={(e) => {
                    const next = aiProviders.map((p) => ({
                      ...p,
                      isActive: p.id === e.target.value,
                    }));
                    onSaveAiProviders(next);
                    const picked = next.find((p) => p.id === e.target.value);
                    if (picked) showToast(`AI aktif: ${picked.name} (${picked.model})`);
                  }}
                >
                  {aiProviders.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </Select>
              </div>
            ) : (
              <span
                className="hidden md:inline-flex items-center gap-1.5 px-2.5 h-[36px] rounded-xl border text-[11px] font-bold"
                style={{
                  backgroundColor: 'var(--bg-page)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-heading)',
                }}
                title={`Model: ${activeModel.model}`}
              >
                <Cpu className="w-3.5 h-3.5" style={{ color: 'var(--accent-teal)' }} />
                <span>{activeModel.name}</span>
              </span>
            )}

            <button
              type="button"
              onClick={() => setSection('docs')}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors cursor-pointer"
              style={{
                backgroundColor: section === 'docs' ? 'var(--bg-muted)' : 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-heading)',
              }}
            >
              <FolderOpen className="w-3.5 h-3.5" style={{ color: 'var(--accent-teal)' }} />
              <span>Docs ({savedDocs.length})</span>
            </button>
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />

            {/* Topbar User Profile Menu */}
            <div ref={profileMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setProfileMenuOpen((v) => !v)}
                className="inline-flex items-center gap-2 pl-1.5 pr-2.5 h-[38px] rounded-xl border transition-colors cursor-pointer hover:border-[var(--border-strong)]"
                style={{
                  backgroundColor: 'var(--bg-surface)',
                  borderColor: 'var(--border-subtle)',
                  color: 'var(--text-heading)',
                }}
                aria-expanded={profileMenuOpen}
                aria-label="Menu akun pengguna"
              >
                <span
                  className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-extrabold text-white shrink-0"
                  style={{
                    background: 'linear-gradient(135deg, #1454E9 0%, #0A829E 100%)',
                  }}
                >
                  {(currentUser.name || 'U').trim().charAt(0).toUpperCase()}
                </span>
                <span className="hidden sm:inline text-xs font-bold max-w-[140px] truncate">
                  {currentUser.name}
                </span>
                <span
                  className="hidden xl:inline-flex px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase"
                  style={
                    currentRole === 'admin'
                      ? { backgroundColor: '#FFBA49', color: '#142B50' }
                      : { backgroundColor: 'rgba(20, 84, 233, 0.14)', color: 'var(--accent-brand)' }
                  }
                >
                  {currentRole === 'admin' ? 'Admin' : 'User'}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform ${profileMenuOpen ? 'rotate-180' : ''}`}
                  style={{ color: 'var(--text-muted)' }}
                />
              </button>

              {profileMenuOpen && (
                <div
                  className="absolute right-0 mt-2 w-64 rounded-2xl border shadow-xl overflow-hidden z-40"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-subtle)',
                    boxShadow: 'var(--shadow-lg)',
                  }}
                >
                  <div className="p-3.5 border-b space-y-1.5" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-page)' }}>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase"
                        style={
                          currentRole === 'admin'
                            ? { backgroundColor: '#FFBA49', color: '#142B50' }
                            : { backgroundColor: 'rgba(20, 84, 233, 0.14)', color: 'var(--accent-brand)' }
                        }
                      >
                        {currentRole === 'admin' ? 'Admin' : 'User'}
                      </span>
                      <span className="text-[10px] font-mono font-semibold" style={{ color: 'var(--text-muted)' }}>
                        {remainingLabel}
                      </span>
                    </div>
                    <p className="text-xs font-extrabold truncate" style={{ color: 'var(--text-heading)' }}>
                      {currentUser.name}
                    </p>
                    <p className="text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                      {currentUser.email}
                    </p>
                    <p className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                      Aktif s.d. {formatShortDate(currentUser.expiresAt)}
                    </p>
                  </div>

                  <div className="p-1.5 space-y-0.5 text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => {
                        setSection('settings');
                        setProfileMenuOpen(false);
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[var(--bg-muted)] cursor-pointer"
                      style={{ color: 'var(--text-heading)' }}
                    >
                      <Settings className="w-3.5 h-3.5" style={{ color: 'var(--accent-teal)' }} />
                      <span>Settings</span>
                    </button>
                    {currentRole === 'admin' && (
                      <button
                        type="button"
                        onClick={() => {
                          setSection('admin');
                          setProfileMenuOpen(false);
                        }}
                        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[var(--bg-muted)] cursor-pointer"
                        style={{ color: 'var(--text-heading)' }}
                      >
                        <ShieldCheck className="w-3.5 h-3.5" style={{ color: 'var(--accent-brand)' }} />
                        <span>Admin Panel</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setProfileMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-red-500/10 cursor-pointer text-[#DC2626]"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Keluar</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Workspace Body */}
        <main className="flex-1 p-4 sm:p-6 max-w-[1440px] w-full mx-auto">
          {/* ============ SECTION: AI TOOLS ============ */}
          {section === 'tools' && (
            <div className="space-y-5">
              {/* Tool Title & Breadcrumb */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <button
                    type="button"
                    onClick={onBackToLanding}
                    className="inline-flex items-center gap-1 text-xs font-semibold hover:underline cursor-pointer"
                    style={{ color: 'var(--accent-brand)' }}
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Kembali ke Beranda</span>
                  </button>
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                      style={{ backgroundColor: 'rgba(10, 130, 158, 0.14)', color: 'var(--accent-teal)' }}
                    >
                      <ToolIcon name={selectedTool.iconName} className="w-5 h-5" />
                    </div>
                    <div>
                      <h1 className="text-xl sm:text-2xl font-extrabold leading-tight">
                        Generator {selectedTool.name}
                      </h1>
                      <p className="text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
                        {selectedTool.categoryLabel} · {selectedTool.description}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Mobile Switcher Tabs */}
                <div className="flex xl:hidden rounded-xl p-1 border self-start" style={{ backgroundColor: 'var(--bg-muted)', borderColor: 'var(--border-subtle)' }}>
                  <button
                    type="button"
                    onClick={() => setMobilePane('form')}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
                    style={
                      mobilePane === 'form'
                        ? { backgroundColor: 'var(--bg-surface)', color: 'var(--text-heading)', boxShadow: 'var(--shadow-sm)' }
                        : { color: 'var(--text-muted)' }
                    }
                  >
                    Form Input
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobilePane('output')}
                    className="px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
                    style={
                      mobilePane === 'output'
                        ? { backgroundColor: 'var(--bg-surface)', color: 'var(--text-heading)', boxShadow: 'var(--shadow-sm)' }
                        : { color: 'var(--text-muted)' }
                    }
                  >
                    Hasil Dokumen
                  </button>
                </div>
              </div>

              {/* Split Generator Grid */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                {/* LEFT: Form Input */}
                <form
                  onSubmit={handleGenerate}
                  className={`xl:col-span-5 surface-card rounded-2xl p-5 space-y-4 ${
                    formCollapsed
                      ? 'hidden'
                      : mobilePane === 'output'
                      ? 'hidden xl:block'
                      : 'block'
                  }`}
                >
                  <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--border-subtle)' }}>
                    <h2 className="text-sm font-extrabold flex items-center gap-2">
                      <FileText className="w-4 h-4" style={{ color: 'var(--accent-brand)' }} />
                      Form Input
                    </h2>
                    <button
                      type="button"
                      onClick={() => setSection('settings')}
                      className="text-[11px] font-bold hover:underline cursor-pointer"
                      style={{ color: 'var(--accent-brand)' }}
                    >
                      Ubah Auto-fill
                    </button>
                  </div>

                  {/* Auto-fill notice banner (seen in video!) */}
                  <div
                    className="flex items-start gap-2 p-2.5 rounded-xl text-[11px] leading-snug border"
                    style={{
                      backgroundColor: 'rgba(20, 84, 233, 0.06)',
                      borderColor: 'rgba(20, 84, 233, 0.16)',
                      color: 'var(--text-body)',
                    }}
                  >
                    <Info className="w-3.5 h-3.5 shrink-0 mt-0.5" style={{ color: 'var(--accent-brand)' }} />
                    <span>
                      Beberapa field diisi otomatis dari menu{' '}
                      <button
                        type="button"
                        onClick={() => setSection('settings')}
                        className="font-bold underline decoration-dotted underline-offset-2 hover:decoration-solid cursor-pointer"
                        style={{ color: 'var(--accent-brand)' }}
                      >
                        Settings
                      </button>
                      . Cukup ubah mata kuliah atau topik untuk membuat dokumen baru.
                    </span>
                  </div>

                  <div className="space-y-3.5 max-h-[62vh] overflow-y-auto pr-1">
                    {selectedTool.fields.map((field) => (
                      <div key={field.id} className="space-y-1.5">
                        <label
                          htmlFor={`field-${field.id}`}
                          className="block text-xs font-bold"
                          style={{ color: 'var(--text-heading)' }}
                        >
                          {field.label}
                          {field.required && <span className="text-[#E04F5F] ml-0.5">*</span>}
                        </label>
                        {field.type === 'textarea' ? (
                          <textarea
                            id={`field-${field.id}`}
                            rows={field.rows || 3}
                            required={field.required}
                            value={formValues[field.id] || ''}
                            placeholder={field.placeholder}
                            onChange={(e) =>
                              setFormValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                            }
                            className="w-full px-3.5 py-2.5 rounded-xl text-xs sm:text-sm border outline-none transition-all focus:border-[var(--accent-brand)] resize-y"
                            style={{
                              backgroundColor: 'var(--bg-page)',
                              borderColor: 'var(--border-subtle)',
                              color: 'var(--text-heading)',
                            }}
                          />
                        ) : field.type === 'select' ? (
                          <Select
                            id={`field-${field.id}`}
                            required={field.required}
                            value={formValues[field.id] || ''}
                            onChange={(e) =>
                              setFormValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                            }
                          >
                            <option value="">Pilih...</option>
                            {(field.options || []).map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </Select>
                        ) : (
                          <input
                            id={`field-${field.id}`}
                            type="text"
                            required={field.required}
                            value={formValues[field.id] || ''}
                            placeholder={field.placeholder}
                            onChange={(e) =>
                              setFormValues((prev) => ({ ...prev, [field.id]: e.target.value }))
                            }
                            className="ui-input w-full"
                          />
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Primary Action Button (Teal Blue #0A829E) */}
                  <button
                    type="submit"
                    disabled={isGenerating}
                    className="w-full py-3 px-4 rounded-xl text-sm font-extrabold text-white inline-flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer disabled:opacity-70 hover:-translate-y-0.5"
                    style={{
                      backgroundColor: 'var(--accent-teal)',
                      boxShadow: 'var(--shadow-glow-teal)',
                    }}
                  >
                    <Sparkles className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
                    <span>{isGenerating ? 'Menyusun Dokumen...' : selectedTool.buttonLabel}</span>
                  </button>
                </form>

                {/* RIGHT: Rich Document Editor & Export */}
                <div
                  className={`${
                    formCollapsed ? 'xl:col-span-12' : 'xl:col-span-7'
                  } surface-card rounded-2xl overflow-hidden flex flex-col ${
                    mobilePane === 'form' ? 'hidden xl:flex' : 'flex'
                  }`}
                >
                  {/* Prompt Summary Header (clean clamp + expand, zero vertical clipping) */}
                  {promptSummary && (
                    <div
                      className="px-4 py-3 border-b"
                      style={{
                        backgroundColor: 'var(--bg-muted)',
                        borderColor: 'var(--border-subtle)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <p
                          className={`text-[11px] sm:text-xs leading-relaxed ${
                            summaryExpanded ? '' : 'line-clamp-2'
                          }`}
                        >
                          <strong style={{ color: 'var(--text-heading)' }}>Ringkasan Input:</strong>{' '}
                          {promptSummary}
                        </p>
                        <button
                          type="button"
                          onClick={() => setSummaryExpanded((v) => !v)}
                          className="shrink-0 inline-flex items-center gap-1 text-[11px] font-bold px-2 py-1 rounded-lg transition-colors cursor-pointer hover:bg-black/5 dark:hover:bg-white/10"
                          style={{ color: 'var(--accent-brand)' }}
                          aria-expanded={summaryExpanded}
                        >
                          <span>{summaryExpanded ? 'Ringkas' : 'Detail'}</span>
                          {summaryExpanded ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Output Action Bar */}
                  <div
                    className="px-4 py-3 flex flex-wrap items-center justify-between gap-2 border-b"
                    style={{ borderColor: 'var(--border-subtle)' }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <button
                        type="button"
                        onClick={() => setFormCollapsed((v) => !v)}
                        className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer hover:bg-[var(--bg-muted)] shrink-0"
                        style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-heading)' }}
                        title={formCollapsed ? 'Tampilkan Form Input' : 'Sembunyikan Form Input'}
                      >
                        {formCollapsed ? (
                          <>
                            <PanelLeftOpen className="w-3.5 h-3.5" style={{ color: 'var(--accent-brand)' }} />
                            <span>Tampilkan Form</span>
                          </>
                        ) : (
                          <>
                            <PanelLeftClose className="w-3.5 h-3.5" style={{ color: 'var(--text-muted)' }} />
                            <span>Hide Form</span>
                          </>
                        )}
                      </button>
                      <ToolIcon name={selectedTool.iconName} className="w-4 h-4 shrink-0 text-[var(--accent-teal)]" />
                      <span className="text-xs sm:text-sm font-extrabold truncate" style={{ color: 'var(--text-heading)' }}>
                        {selectedTool.shortName}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setIncludeLetterhead((v) => !v)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer transition-colors"
                        style={
                          includeLetterhead
                            ? {
                                backgroundColor: 'rgba(10, 130, 158, 0.14)',
                                borderColor: 'var(--accent-teal)',
                                color: 'var(--accent-teal)',
                              }
                            : {
                                borderColor: 'var(--border-subtle)',
                                color: 'var(--text-heading)',
                              }
                        }
                        title="Sertakan Kop Surat Kampus otomatis saat pratinjau & export"
                      >
                        <span>Kop Surat</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveCurrentToDocs}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white cursor-pointer transition-opacity hover:opacity-90"
                        style={{ backgroundColor: 'var(--accent-brand)' }}
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>Simpan ke Docs</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadWord}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer hover:bg-[var(--bg-muted)]"
                        style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-heading)' }}
                        title="Unduh Word (.doc)"
                      >
                        <FileDown className="w-3.5 h-3.5 text-[var(--accent-teal)]" />
                        <span>Word</span>
                      </button>
                      <button
                        type="button"
                        onClick={handlePrintPdf}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer hover:bg-[var(--bg-muted)]"
                        style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-heading)' }}
                        title="Cetak / Simpan PDF"
                      >
                        <Printer className="w-3.5 h-3.5" />
                        <span>PDF</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSendToWhatsApp()}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer hover:bg-[#16A34A]/10"
                        style={{ borderColor: 'rgba(22, 163, 74, 0.35)', color: '#15803D' }}
                        title="Kirim ringkasan dokumen ke WhatsApp"
                      >
                        <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>WA</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSendToEmail()}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer hover:bg-[var(--bg-muted)]"
                        style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-heading)' }}
                        title="Kirim dokumen ke Email"
                      >
                        <Mail className="w-3.5 h-3.5" style={{ color: 'var(--accent-brand)' }} />
                        <span>Email</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCopy}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold border cursor-pointer hover:bg-[var(--bg-muted)]"
                        style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-heading)' }}
                        title="Salin"
                      >
                        {copied ? <Check className="w-3.5 h-3.5 text-[#16A34A]" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* WYSIWYG Formatting Toolbar (mirrors video editor toolbar) */}
                  <div
                    className="px-3 py-2 flex items-center gap-0.5 overflow-x-auto border-b"
                    style={{
                      backgroundColor: 'var(--bg-page)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    {[
                      { icon: Undo2, label: 'Undo', cmd: 'undo' },
                      { icon: Redo2, label: 'Redo', cmd: 'redo' },
                      { icon: Heading1, label: 'H1', cmd: 'formatBlock', val: '<h1>' },
                      { icon: Heading2, label: 'H2', cmd: 'formatBlock', val: '<h2>' },
                      { icon: Heading3, label: 'H3', cmd: 'formatBlock', val: '<h3>' },
                      { icon: Bold, label: 'Bold', cmd: 'bold' },
                      { icon: Italic, label: 'Italic', cmd: 'italic' },
                      { icon: Underline, label: 'Underline', cmd: 'underline' },
                      { icon: AlignLeft, label: 'Rata Kiri', cmd: 'justifyLeft' },
                      { icon: AlignCenter, label: 'Rata Tengah', cmd: 'justifyCenter' },
                      { icon: List, label: 'Bullet List', cmd: 'insertUnorderedList' },
                      { icon: ListOrdered, label: 'Numbered List', cmd: 'insertOrderedList' },
                    ].map((btn) => {
                      const Icon = btn.icon;
                      return (
                        <button
                          key={btn.label}
                          type="button"
                          onMouseDown={(e) => {
                            e.preventDefault();
                            execEditorCmd(btn.cmd, btn.val);
                          }}
                          title={btn.label}
                          aria-label={btn.label}
                          className="p-1.5 rounded-lg hover:bg-[var(--bg-muted)] transition-colors cursor-pointer shrink-0"
                          style={{ color: 'var(--text-heading)' }}
                        >
                          <Icon className="w-3.5 h-3.5" />
                        </button>
                      );
                    })}
                    <span className="ml-auto text-[10px] font-mono px-2 hidden sm:inline" style={{ color: 'var(--text-muted)' }}>
                      {autosaveStatus ? autosaveStatus : 'Klik teks untuk mengedit langsung'}
                    </span>
                  </div>

                  {/* Editable Academic Document Paper */}
                  <div className="p-4 sm:p-6 overflow-x-auto max-h-[70vh] overflow-y-auto" style={{ backgroundColor: theme === 'dark' ? '#0C1A30' : '#FFFFFF' }}>
                    {isGenerating ? (
                      <div className="py-20 text-center space-y-3">
                        <Sparkles className="w-8 h-8 mx-auto animate-pulse" style={{ color: 'var(--accent-teal)' }} />
                        <p className="text-sm font-bold" style={{ color: 'var(--text-heading)' }}>
                          {genStage || `Menyusun struktur dokumen ${selectedTool.shortName}...`}
                        </p>
                        <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                          Mengintegrasikan CPL, CPMK, dan data profil dosen Anda.
                        </p>
                      </div>
                    ) : (
                      <>
                        {includeLetterhead && (
                          <div
                            className="flex items-center gap-4 pb-3 mb-4 border-b-[3px] border-double"
                            style={{ borderColor: theme === 'dark' ? '#4D86FF' : '#142B50', color: theme === 'dark' ? '#F0F7FC' : '#142B50' }}
                          >
                            {settings.kopLogoDataUrl && (
                              <img
                                src={settings.kopLogoDataUrl}
                                alt="Logo Kampus"
                                className="w-14 h-14 sm:w-16 sm:h-16 object-contain shrink-0"
                              />
                            )}
                            <div className="flex-1 text-center leading-snug">
                              {settings.kopBarisAtas && (
                                <p className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider opacity-85">
                                  {settings.kopBarisAtas}
                                </p>
                              )}
                              <p className="text-sm sm:text-base font-extrabold uppercase tracking-wide">
                                {settings.universitas}
                              </p>
                              <p className="text-xs font-bold">{settings.fakultas}</p>
                              <p className="text-[11px] font-semibold">Program Studi {settings.programStudi}</p>
                              {settings.kopAlamat && (
                                <p className="text-[10px] opacity-80 mt-0.5">{settings.kopAlamat}</p>
                              )}
                              {settings.kopKontak && (
                                <p className="text-[10px] opacity-75">{settings.kopKontak}</p>
                              )}
                            </div>
                          </div>
                        )}
                        <div
                          ref={editorRef}
                          contentEditable
                          suppressContentEditableWarning
                          onInput={(e) => setOutputHtml(e.currentTarget.innerHTML)}
                          className="academic-doc outline-none min-h-[420px]"
                        />
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ============ SECTION: DOCS LIBRARY ============ */}
          {section === 'docs' && (
            <div className="space-y-6">
              <div className="space-y-4">
                <div>
                  <h1 className="text-2xl font-extrabold">Koleksi Dokumen (Docs)</h1>
                  <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                    Semua RPS, SAP, soal ujian, dan laporan BKD yang Anda simpan tersimpan aman di browser ini.
                  </p>
                </div>
                <div className="overflow-x-auto pb-1 -mx-1 px-1">
                  <div
                    className="inline-flex items-center gap-1.5 p-1.5 rounded-2xl border min-w-max"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-subtle)',
                      boxShadow: 'var(--shadow-sm)',
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => setDocCategoryFilter('all')}
                      className="px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer"
                      style={
                        docCategoryFilter === 'all'
                          ? { backgroundColor: 'var(--accent-brand)', color: '#FFFFFF' }
                          : { color: 'var(--text-body)' }
                      }
                    >
                      Semua ({savedDocs.length})
                    </button>
                    {TOOL_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setDocCategoryFilter(cat.id)}
                        className="px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer hover:bg-[var(--bg-muted)]"
                        style={
                          docCategoryFilter === cat.id
                            ? { backgroundColor: 'var(--accent-brand)', color: '#FFFFFF' }
                            : { color: 'var(--text-body)' }
                        }
                      >
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {filteredDocs.length === 0 ? (
                <div className="surface-card rounded-2xl p-12 text-center space-y-3">
                  <FolderOpen className="w-10 h-10 mx-auto opacity-40" style={{ color: 'var(--accent-teal)' }} />
                  <h3 className="text-base font-extrabold">Belum ada dokumen tersimpan</h3>
                  <p className="text-xs sm:text-sm max-w-md mx-auto" style={{ color: 'var(--text-muted)' }}>
                    Hasilkan dokumen di menu AI Tools lalu klik <strong>Simpan ke Docs</strong> untuk mengarsipkannya di sini.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSection('tools')}
                    className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs font-bold text-white cursor-pointer"
                    style={{ backgroundColor: 'var(--accent-teal)' }}
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>Buat Dokumen Pertama</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredDocs.map((doc) => (
                    <div key={doc.id} className="surface-card rounded-2xl p-5 flex flex-col justify-between gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className="px-2.5 py-0.5 rounded-full text-[10px] font-bold"
                            style={{ backgroundColor: 'rgba(10, 130, 158, 0.14)', color: 'var(--accent-teal)' }}
                          >
                            {doc.toolName}
                          </span>
                          <span className="text-[11px] font-mono" style={{ color: 'var(--text-muted)' }}>
                            {formatIndonesianDate(doc.updatedAt)}
                          </span>
                        </div>
                        <h3 className="text-sm sm:text-base font-extrabold line-clamp-2">{doc.title}</h3>
                        <p className="text-xs truncate" style={{ color: 'var(--text-muted)' }}>{doc.subtitle}</p>
                      </div>
                      <div className="flex items-center gap-2 pt-3 border-t" style={{ borderColor: 'var(--border-subtle)' }}>
                        <button
                          type="button"
                          onClick={() => handleOpenSavedDoc(doc)}
                          className="flex-1 py-2 rounded-xl text-xs font-bold text-white cursor-pointer"
                          style={{ backgroundColor: 'var(--accent-brand)' }}
                        >
                          Buka &amp; Edit
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleSendToWhatsApp({
                              title: doc.title,
                              toolName: doc.toolName,
                              htmlContent: doc.htmlContent,
                            })
                          }
                          className="p-2 rounded-xl border cursor-pointer hover:bg-[#16A34A]/10"
                          style={{ borderColor: 'rgba(22, 163, 74, 0.35)', color: '#15803D' }}
                          title="Kirim ke WhatsApp"
                          aria-label="Kirim ke WhatsApp"
                        >
                          <WhatsAppIcon className="w-4 h-4 shrink-0" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleSendToEmail({
                              title: doc.title,
                              htmlContent: doc.htmlContent,
                              promptSummary: doc.promptSummary,
                            })
                          }
                          className="p-2 rounded-xl border cursor-pointer hover:bg-[var(--bg-muted)]"
                          style={{ borderColor: 'var(--border-subtle)', color: 'var(--accent-brand)' }}
                          title="Kirim ke Email"
                          aria-label="Kirim ke Email"
                        >
                          <Mail className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDuplicateDoc(doc)}
                          className="p-2 rounded-xl border cursor-pointer hover:bg-[var(--bg-muted)]"
                          style={{ borderColor: 'var(--border-subtle)' }}
                          title="Duplikasi sebagai template"
                        >
                          <CopyPlus className="w-4 h-4" style={{ color: 'var(--accent-brand)' }} />
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadAsWordDoc(doc.title, doc.htmlContent)}
                          className="p-2 rounded-xl border cursor-pointer hover:bg-[var(--bg-muted)]"
                          style={{ borderColor: 'var(--border-subtle)' }}
                          title="Unduh Word"
                        >
                          <FileDown className="w-4 h-4 text-[var(--accent-teal)]" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteDoc(doc.id);
                            showToast('Dokumen dihapus');
                          }}
                          className="p-2 rounded-xl border cursor-pointer hover:bg-red-500/10"
                          style={{ borderColor: 'var(--border-subtle)' }}
                          title="Hapus"
                        >
                          <Trash2 className="w-4 h-4 text-[#E04F5F]" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ============ SECTION: SETTINGS ============ */}
          {section === 'settings' && (
            <div className="max-w-3xl space-y-6">
              <div>
                <h1 className="text-2xl font-extrabold">Pengaturan Identitas Dosen</h1>
                <p className="text-sm mt-1" style={{ color: 'var(--text-muted)' }}>
                  Cukup isi sekali. Semua kolom seperti Nama Dosen, Prodi, Jenjang, dan Tahun Akademik akan otomatis terisi di seluruh AI Tools.
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSaveSettings(draftSettings);
                  setIncludeLetterhead(Boolean(draftSettings.kopDefaultEnabled));
                  showToast('Pengaturan identitas & kop surat berhasil disimpan!');
                }}
                className="space-y-5"
              >
                <div className="surface-card rounded-2xl p-6 space-y-5">
                  <h2 className="text-base font-extrabold">Identitas Dosen &amp; Default Akademik</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      { key: 'namaDosen' as const, label: 'Nama Dosen & Gelar' },
                      { key: 'nidn' as const, label: 'NIDN / NUPTK' },
                      { key: 'universitas' as const, label: 'Nama Perguruan Tinggi' },
                      { key: 'fakultas' as const, label: 'Fakultas' },
                      { key: 'programStudi' as const, label: 'Program Studi' },
                      { key: 'tahunAkademik' as const, label: 'Tahun Akademik Default' },
                      { key: 'jenjangDefault' as const, label: 'Jenjang Default' },
                      { key: 'semesterDefault' as const, label: 'Semester Default' },
                      { key: 'nomorWa' as const, label: 'Nomor WhatsApp (Kirim Dokumen)' },
                      { key: 'emailDokumen' as const, label: 'Email Pengiriman Dokumen' },
                    ].map((field) => (
                      <div key={field.key} className="space-y-1.5">
                        <label className="block text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                          {field.label}
                        </label>
                        <input
                          type="text"
                          value={draftSettings[field.key]}
                          onChange={(e) =>
                            setDraftSettings((prev) => ({ ...prev, [field.key]: e.target.value }))
                          }
                          className="ui-input w-full"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Pengaturan Kop Surat Kampus */}
                <div className="surface-card rounded-2xl p-6 space-y-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-extrabold">Kop Surat Kampus Otomatis</h2>
                      <p className="text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                        Digunakan otomatis pada pratinjau dokumen, salin, export Word (.doc), dan cetak PDF.
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-bold cursor-pointer shrink-0" style={{ color: 'var(--text-heading)' }}>
                      <input
                        type="checkbox"
                        checked={Boolean(draftSettings.kopDefaultEnabled)}
                        onChange={(e) =>
                          setDraftSettings((prev) => ({ ...prev, kopDefaultEnabled: e.target.checked }))
                        }
                        className="w-4 h-4 accent-[#0A829E] cursor-pointer"
                      />
                      <span>Aktifkan default</span>
                    </label>
                  </div>

                  {/* Logo Upload */}
                  <div className="flex flex-wrap items-center gap-4">
                    <div
                      className="w-16 h-16 rounded-xl border flex items-center justify-center overflow-hidden bg-white shrink-0"
                      style={{ borderColor: 'var(--border-subtle)' }}
                    >
                      {draftSettings.kopLogoDataUrl ? (
                        <img
                          src={draftSettings.kopLogoDataUrl}
                          alt="Preview Logo Kop"
                          className="w-full h-full object-contain p-1"
                        />
                      ) : (
                        <span className="text-[10px] font-semibold text-[#587191] text-center px-1">
                          Tanpa Logo
                        </span>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap gap-2">
                        <label
                          className="inline-flex items-center px-3.5 h-[36px] rounded-xl text-xs font-bold border cursor-pointer hover:bg-[var(--bg-muted)]"
                          style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-heading)' }}
                        >
                          <span>Upload Logo Kampus</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/svg+xml,image/webp"
                            onChange={handleKopLogoUpload}
                            className="hidden"
                          />
                        </label>
                        {draftSettings.kopLogoDataUrl && (
                          <button
                            type="button"
                            onClick={() => setDraftSettings((prev) => ({ ...prev, kopLogoDataUrl: '' }))}
                            className="px-3 h-[36px] rounded-xl text-xs font-bold border cursor-pointer text-[#DC2626] hover:bg-red-500/10"
                            style={{ borderColor: 'var(--border-subtle)' }}
                          >
                            Hapus Logo
                          </button>
                        )}
                      </div>
                      <p className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                        Format PNG, JPG, SVG, atau WebP (maks. 1 MB).
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                        Baris Atas Kop Surat (Opsional)
                      </label>
                      <input
                        type="text"
                        value={draftSettings.kopBarisAtas || ''}
                        onChange={(e) =>
                          setDraftSettings((prev) => ({ ...prev, kopBarisAtas: e.target.value }))
                        }
                        placeholder="KEMENTERIAN PENDIDIKAN TINGGI, SAINS, DAN TEKNOLOGI"
                        className="ui-input w-full"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                        Alamat Kampus
                      </label>
                      <input
                        type="text"
                        value={draftSettings.kopAlamat || ''}
                        onChange={(e) =>
                          setDraftSettings((prev) => ({ ...prev, kopAlamat: e.target.value }))
                        }
                        placeholder="Jl. Pendidikan No. 123, Kota..."
                        className="ui-input w-full"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="block text-xs font-bold" style={{ color: 'var(--text-heading)' }}>
                        Telepon / Email / Website
                      </label>
                      <input
                        type="text"
                        value={draftSettings.kopKontak || ''}
                        onChange={(e) =>
                          setDraftSettings((prev) => ({ ...prev, kopKontak: e.target.value }))
                        }
                        placeholder="Telp. (021) 555-0199 | Email: info@kampus.ac.id"
                        className="ui-input w-full"
                      />
                    </div>
                  </div>

                  {/* Live Preview Kop Surat */}
                  <div className="space-y-2 pt-2">
                    <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--text-muted)' }}>
                      Pratinjau Kop Surat
                    </p>
                    <div className="rounded-xl border p-4 sm:p-5 bg-white text-[#142B50]" style={{ borderColor: 'var(--border-subtle)' }}>
                      <div className="flex items-center gap-3.5 pb-2.5 border-b-[3px] border-double border-[#142B50]">
                        {draftSettings.kopLogoDataUrl && (
                          <img
                            src={draftSettings.kopLogoDataUrl}
                            alt="Logo"
                            className="w-12 h-12 sm:w-14 sm:h-14 object-contain shrink-0"
                          />
                        )}
                        <div className="flex-1 text-center leading-snug">
                          {draftSettings.kopBarisAtas && (
                            <p className="text-[9px] sm:text-[10px] font-bold uppercase tracking-wider">
                              {draftSettings.kopBarisAtas}
                            </p>
                          )}
                          <p className="text-xs sm:text-sm font-extrabold uppercase">
                            {draftSettings.universitas || 'Nama Perguruan Tinggi'}
                          </p>
                          <p className="text-[11px] font-bold">
                            {draftSettings.fakultas || 'Fakultas'}
                          </p>
                          <p className="text-[10px] font-semibold">
                            Program Studi {draftSettings.programStudi || '...'}
                          </p>
                          {draftSettings.kopAlamat && (
                            <p className="text-[9.5px] opacity-80 mt-0.5">{draftSettings.kopAlamat}</p>
                          )}
                          {draftSettings.kopKontak && (
                            <p className="text-[9px] opacity-75">{draftSettings.kopKontak}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => setSection('tools')}
                    className="px-4 h-[42px] rounded-xl text-sm font-bold border cursor-pointer"
                    style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-heading)' }}
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-5 h-[42px] rounded-xl text-sm font-bold text-white cursor-pointer"
                    style={{ backgroundColor: 'var(--accent-teal)' }}
                  >
                    <Save className="w-4 h-4" />
                    <span>Simpan Pengaturan</span>
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* ============ SECTION: ADMIN PANEL ============ */}
          {section === 'admin' && currentRole === 'admin' && (
            <Suspense
              fallback={
                <div className="surface-card rounded-2xl p-12 text-center text-sm font-semibold" style={{ color: 'var(--text-muted)' }}>
                  Memuat Admin Panel...
                </div>
              }
            >
              <AdminPanel
                users={managedUsers}
                onSaveUser={onSaveManagedUser}
                onDeleteUser={onDeleteManagedUser}
                aiProviders={aiProviders}
                onSaveAiProviders={onSaveAiProviders}
                sheetsConfig={sheetsConfig}
                onSaveSheetsConfig={onSaveSheetsConfig}
                onSyncFromSheets={onSyncFromSheets}
                botConfig={botConfig}
                onSaveBotConfig={onSaveBotConfig}
                onNotify={showToast}
              />
            </Suspense>
          )}
        </main>
      </div>

      {/* Command Palette (Ctrl + K) */}
      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        allowedCategories={currentUser.allowedCategories}
        isAdmin={currentRole === 'admin'}
        savedDocs={savedDocs}
        onSelectTool={handleSelectTool}
        onSelectDoc={handleOpenSavedDoc}
        onNavigate={(sec) => {
          setSection(sec);
          setMobileSidebarOpen(false);
        }}
      />

      {/* Access Locked Upgrade Modal */}
      {lockedToolModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#071120]/65 backdrop-blur-sm"
          onClick={() => setLockedToolModal(null)}
        >
          <div
            className="surface-card rounded-2xl w-full max-w-md p-6 space-y-4 text-center shadow-2xl"
            style={{ backgroundColor: 'var(--bg-surface)' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center"
              style={{ backgroundColor: 'rgba(255, 186, 73, 0.2)', color: '#D97706' }}
            >
              <Lock className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-extrabold" style={{ color: 'var(--text-heading)' }}>
                Akses Kategori Terkunci
              </h3>
              <p className="text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                Tool <strong>{lockedToolModal.name}</strong> ({lockedToolModal.categoryLabel}) belum aktif untuk akun Anda. Hubungi Admin atau upgrade ke paket <strong>Unlimited (Rp120.000 / semester)</strong>.
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
              <a
                href="https://diginusstore.vercel.app/index.html?cari=Dosen%20AI&ref=ROHIM"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center px-5 h-[40px] rounded-xl text-xs font-extrabold cursor-pointer transition-transform hover:-translate-y-0.5"
                style={{ backgroundColor: '#FFBA49', color: '#142B50' }}
              >
                Beli Paket Unlimited
              </a>
              <button
                type="button"
                onClick={() => setLockedToolModal(null)}
                className="px-5 h-[40px] rounded-xl text-xs font-bold border cursor-pointer"
                style={{ borderColor: 'var(--border-subtle)', color: 'var(--text-heading)' }}
              >
                Nanti Saja
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-22 right-5 z-50 px-4 py-3 rounded-xl text-xs sm:text-sm font-bold text-white shadow-xl flex items-center gap-2"
          style={{ backgroundColor: '#142B50', border: '1px solid #FFBA49' }}
        >
          <Check className="w-4 h-4 text-[#FFBA49]" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
