import { useEffect, useMemo, useRef, useState } from 'react';
import {
  FileText,
  FolderOpen,
  Lock,
  Search,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react';
import { TOOLS } from '../data/tools';
import type { SavedDoc, ToolCategory } from '../types';
import { ToolIcon } from './ToolIcon';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  allowedCategories: ToolCategory[];
  isAdmin: boolean;
  savedDocs: SavedDoc[];
  onSelectTool: (toolId: string) => void;
  onSelectDoc: (doc: SavedDoc) => void;
  onNavigate: (section: 'docs' | 'settings' | 'admin') => void;
}

export function CommandPalette({
  open,
  onClose,
  allowedCategories,
  isAdmin,
  savedDocs,
  onSelectTool,
  onSelectDoc,
  onNavigate,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const matchingTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return TOOLS.slice(0, 8);
    return TOOLS.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.shortName.toLowerCase().includes(q) ||
        t.categoryLabel.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q)
    );
  }, [query]);

  const matchingDocs = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return savedDocs.slice(0, 3);
    return savedDocs.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.toolName.toLowerCase().includes(q)
    );
  }, [query, savedDocs]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-[#071120]/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="surface-card rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl"
        style={{ backgroundColor: 'var(--bg-surface)', boxShadow: 'var(--shadow-lg)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="flex items-center gap-3 px-4 h-[54px] border-b"
          style={{ borderColor: 'var(--border-subtle)' }}
        >
          <Search className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-brand)' }} />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari 19 AI Tools, dokumen tersimpan, atau menu..."
            className="flex-1 bg-transparent text-sm outline-none"
            style={{ color: 'var(--text-heading)' }}
          />
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-[var(--bg-muted)] cursor-pointer"
            aria-label="Tutup pencarian cepat"
          >
            <X className="w-4 h-4" style={{ color: 'var(--text-muted)' }} />
          </button>
        </div>

        <div className="max-h-[58vh] overflow-y-auto p-2 space-y-3">
          {/* Quick Navigation */}
          <div>
            <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
              Navigasi Cepat
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1">
              <button
                type="button"
                onClick={() => {
                  onNavigate('docs');
                  onClose();
                }}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold hover:bg-[var(--bg-muted)] cursor-pointer"
                style={{ color: 'var(--text-heading)' }}
              >
                <FolderOpen className="w-3.5 h-3.5" style={{ color: 'var(--accent-teal)' }} />
                <span>Docs ({savedDocs.length})</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onNavigate('settings');
                  onClose();
                }}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold hover:bg-[var(--bg-muted)] cursor-pointer"
                style={{ color: 'var(--text-heading)' }}
              >
                <Settings className="w-3.5 h-3.5" style={{ color: 'var(--accent-teal)' }} />
                <span>Settings</span>
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('admin');
                    onClose();
                  }}
                  className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold hover:bg-[var(--bg-muted)] cursor-pointer"
                  style={{ color: 'var(--text-heading)' }}
                >
                  <ShieldCheck className="w-3.5 h-3.5" style={{ color: 'var(--accent-brand)' }} />
                  <span>Admin Panel</span>
                </button>
              )}
            </div>
          </div>

          {/* Tools */}
          {matchingTools.length > 0 && (
            <div>
              <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                AI Tools ({matchingTools.length})
              </p>
              <div className="space-y-0.5">
                {matchingTools.map((tool) => {
                  const locked = !isAdmin && !allowedCategories.includes(tool.category);
                  return (
                    <button
                      key={tool.id}
                      type="button"
                      onClick={() => {
                        onSelectTool(tool.id);
                        onClose();
                      }}
                      className="w-full flex items-center justify-between gap-3 px-3 py-2 rounded-xl text-left hover:bg-[var(--bg-muted)] cursor-pointer"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <ToolIcon name={tool.iconName} className="w-4 h-4 shrink-0 text-[var(--accent-teal)]" />
                        <span className="min-w-0">
                          <span className="block text-xs font-bold truncate" style={{ color: 'var(--text-heading)' }}>
                            {tool.name}
                          </span>
                          <span className="block text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                            {tool.categoryLabel}
                          </span>
                        </span>
                      </span>
                      {locked && <Lock className="w-3.5 h-3.5 shrink-0 text-[#D97706]" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Docs */}
          {matchingDocs.length > 0 && (
            <div>
              <p className="px-3 py-1 text-[10px] font-bold uppercase tracking-widest" style={{ color: 'var(--text-muted)' }}>
                Dokumen Tersimpan
              </p>
              <div className="space-y-0.5">
                {matchingDocs.map((doc) => (
                  <button
                    key={doc.id}
                    type="button"
                    onClick={() => {
                      onSelectDoc(doc);
                      onClose();
                    }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-left hover:bg-[var(--bg-muted)] cursor-pointer"
                  >
                    <FileText className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-brand)' }} />
                    <span className="min-w-0">
                      <span className="block text-xs font-bold truncate" style={{ color: 'var(--text-heading)' }}>
                        {doc.title}
                      </span>
                      <span className="block text-[11px] truncate" style={{ color: 'var(--text-muted)' }}>
                        {doc.toolName}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchingTools.length === 0 && matchingDocs.length === 0 && (
            <p className="py-8 text-center text-xs" style={{ color: 'var(--text-muted)' }}>
              Tidak ditemukan hasil untuk &ldquo;{query}&rdquo;.
            </p>
          )}
        </div>

        <div
          className="px-4 py-2 border-t flex items-center justify-between text-[10px] font-mono"
          style={{
            backgroundColor: 'var(--bg-page)',
            borderColor: 'var(--border-subtle)',
            color: 'var(--text-muted)',
          }}
        >
          <span>Tekan ESC untuk menutup</span>
          <span>Shortcut: Ctrl + K</span>
        </div>
      </div>
    </div>
  );
}
