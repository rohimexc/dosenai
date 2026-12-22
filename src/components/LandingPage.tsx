import { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  FileDown,
  Layers,
  Menu,
  ShieldCheck,
  Sparkles,
  UserCheck,
  X,
  Zap,
} from 'lucide-react';
import { TOOLS, TOOL_CATEGORIES } from '../data/tools';
import type { ThemeMode, ToolCategory } from '../types';
import { Logo } from './Logo';
import { ThemeToggle } from './ThemeToggle';
import { ToolIcon } from './ToolIcon';

gsap.registerPlugin(ScrollTrigger);

interface LandingPageProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
  onOpenWorkspace: (toolId?: string) => void;
  savedDocsCount: number;
}

const FAQS = [
  {
    q: 'Apakah identitas dosen harus diisi ulang setiap membuat dokumen?',
    a: 'Tidak perlu. Anda cukup mengisi Nama Dosen, NIDN, Perguruan Tinggi, Fakultas, Program Studi, dan Tahun Akademik satu kali di menu Settings. Setiap kali membuka generator RPS, SAP, atau BKD, semua kolom otomatis terisi.',
  },
  {
    q: 'Apakah hasil dokumen sudah sesuai standar OBE dan format kampus Indonesia?',
    a: 'Ya. Setiap template dirancang khusus untuk ekosistem pendidikan tinggi Indonesia, lengkap dengan pemetaan CPL, CPMK, Sub-CPMK, Rencana Perkuliahan 16 Minggu, komponen bobot 100%, hingga narasi Laporan BKD untuk SISTER.',
  },
  {
    q: 'Format apa saja yang bisa diunduh setelah dokumen selesai dibuat?',
    a: 'Anda dapat langsung menyunting hasil di editor bawaan, menyimpannya ke koleksi Docs, menyalin rich-text, mengunduh sebagai file Microsoft Word (.doc), atau mencetak/menyimpan sebagai PDF siap unggah ke LMS atau arsip prodi.',
  },
  {
    q: 'Bagaimana skema biaya Rp120.000 per semester?',
    a: 'Dengan satu kali pembayaran Rp120.000 per semester (tanpa biaya tersembunyi), Anda mendapatkan akses Unlimited ke seluruh 19 AI Tools Akademik, penyimpanan Docs, dan pembaruan fitur selama satu semester penuh.',
  },
  {
    q: 'Apakah website ini nyaman digunakan di HP maupun tablet?',
    a: 'Tentu saja. Seluruh tampilan landing page hingga workspace generator dan editor dirancang sepenuhnya responsif dari layar smartphone hingga monitor desktop lebar.',
  },
];

export function LandingPage({
  theme,
  onToggleTheme,
  onOpenWorkspace,
  savedDocsCount,
}: LandingPageProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeCategory, setActiveCategory] = useState<ToolCategory | 'all'>('all');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [previewTab, setPreviewTab] = useState<'rps' | 'hots' | 'bkd'>('rps');

  useEffect(() => {
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        // Hero entrance (clean, fast, zero layout shift)
        gsap.from('.hero-stagger', {
          y: 24,
          opacity: 0,
          duration: 0.72,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });

        // Subtle floating hero preview parallax on scroll
        gsap.to('.hero-mockup-frame', {
          y: -18,
          ease: 'none',
          scrollTrigger: {
            trigger: '.hero-section',
            start: 'top top',
            end: 'bottom top',
            scrub: 0.8,
          },
        });

        // Stats counter cards reveal
        gsap.from('.stat-card', {
          y: 22,
          opacity: 0,
          duration: 0.6,
          stagger: 0.08,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.stats-section',
            start: 'top 85%',
            once: true,
          },
        });

        // Workflow steps reveal
        gsap.from('.step-card', {
          y: 28,
          opacity: 0,
          duration: 0.65,
          stagger: 0.12,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.workflow-section',
            start: 'top 82%',
            once: true,
          },
        });

        // Pricing card pop
        gsap.from('.pricing-card', {
          y: 26,
          opacity: 0,
          duration: 0.65,
          stagger: 0.12,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: '.pricing-section',
            start: 'top 82%',
            once: true,
          },
        });
      });

      return () => mm.revert();
    }, rootRef);

    return () => ctx.revert();
  }, []);

  const filteredTools =
    activeCategory === 'all'
      ? TOOLS
      : TOOLS.filter((t) => t.category === activeCategory);

  return (
    <div ref={rootRef} className="min-h-screen flex flex-col">
      {/* Sticky Navigation */}
      <header className="glass-nav sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-4">
          <Logo onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} />

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold">
            <a href="#fitur" className="hover:text-[var(--accent-brand)] transition-colors">
              Fitur AI Tools
            </a>
            <a href="#cara-kerja" className="hover:text-[var(--accent-brand)] transition-colors">
              Cara Kerja
            </a>
            <a href="#harga" className="hover:text-[var(--accent-brand)] transition-colors">
              Harga
            </a>
            <a href="#faq" className="hover:text-[var(--accent-brand)] transition-colors">
              FAQ
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle theme={theme} onToggle={onToggleTheme} />
            <button
              type="button"
              onClick={() => onOpenWorkspace('rps-obe')}
              className="hidden sm:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold text-white transition-all duration-200 cursor-pointer hover:-translate-y-0.5"
              style={{
                backgroundColor: 'var(--accent-teal)',
                boxShadow: 'var(--shadow-glow-teal)',
              }}
            >
              <span>Buka Workspace</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-xl border cursor-pointer"
              style={{
                backgroundColor: 'var(--bg-surface)',
                borderColor: 'var(--border-subtle)',
                color: 'var(--text-heading)',
              }}
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div
            className="md:hidden border-t px-4 py-4 space-y-2"
            style={{
              backgroundColor: 'var(--bg-surface)',
              borderColor: 'var(--border-subtle)',
            }}
          >
            {[
              { href: '#fitur', label: 'Fitur AI Tools' },
              { href: '#cara-kerja', label: 'Cara Kerja' },
              { href: '#harga', label: 'Harga' },
              { href: '#faq', label: 'FAQ' },
            ].map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-2.5 px-3 rounded-lg text-sm font-semibold hover:bg-[var(--bg-muted)]"
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenWorkspace('rps-obe');
              }}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-bold text-white"
              style={{ backgroundColor: 'var(--accent-teal)' }}
            >
              <span>Buka Workspace</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* HERO SECTION (Soft Sky Blue #CFE3F3) */}
        <section
          className="hero-section hero-grid-bg relative overflow-x-clip border-b"
          style={{
            backgroundColor: 'var(--bg-hero)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          {/* Ambient color glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-32 right-0 w-[520px] h-[520px] rounded-full opacity-35 blur-3xl"
            style={{
              background: 'radial-gradient(circle, #1454E9 0%, transparent 70%)',
            }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 -left-24 w-[420px] h-[420px] rounded-full opacity-25 blur-3xl"
            style={{
              background: 'radial-gradient(circle, #0A829E 0%, transparent 70%)',
            }}
          />

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-16 sm:pt-16 sm:pb-20 lg:pt-20 lg:pb-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
              {/* Left Copy */}
              <div className="lg:col-span-6 space-y-6">
                <div className="hero-stagger inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-extrabold tracking-wide shadow-sm"
                  style={{
                    backgroundColor: 'var(--accent-gold)',
                    color: 'var(--accent-gold-text)',
                  }}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>TERBARU UNTUK DOSEN INDONESIA</span>
                </div>

                <h1 className="hero-stagger text-3xl sm:text-5xl lg:text-[3.35rem] font-extrabold leading-[1.1] tracking-tight">
                  Buat RPS, SAP, Soal HOTS &amp; Laporan BKD{' '}
                  <span style={{ color: 'var(--accent-brand)' }}>5 Menit Jadi.</span>
                </h1>

                <p className="hero-stagger text-base sm:text-lg leading-relaxed max-w-xl" style={{ color: 'var(--text-body)' }}>
                  Semester baru tidak perlu lagi menyusun dokumen dari nol. Isi identitas dosen cukup
                  sekali di <strong>Settings</strong>, ganti mata kuliah &amp; semester, lalu unduh
                  dokumen akademik berbasis OBE siap pakai.
                </p>

                <div className="hero-stagger flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenWorkspace('rps-obe')}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2.5 h-[50px] px-6 rounded-xl text-sm sm:text-base font-bold text-white transition-all duration-200 cursor-pointer hover:-translate-y-0.5"
                    style={{
                      backgroundColor: 'var(--accent-teal)',
                      boxShadow: 'var(--shadow-glow-teal)',
                    }}
                  >
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>Coba Generator Sekarang</span>
                  </button>

                  <a
                    href="#harga"
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-[50px] px-5 rounded-xl text-sm sm:text-base font-bold border transition-all duration-200 hover:-translate-y-0.5"
                    style={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-strong)',
                      color: 'var(--text-heading)',
                    }}
                  >
                    <span>Rp120.000 / Semester</span>
                    <ArrowRight className="w-4 h-4 shrink-0" style={{ color: 'var(--accent-brand)' }} />
                  </a>
                </div>

                <div className="hero-stagger flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs sm:text-sm font-semibold" style={{ color: 'var(--text-heading)' }}>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" style={{ color: 'var(--accent-teal)' }} />
                    Format OBE &amp; SISTER
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" style={{ color: 'var(--accent-teal)' }} />
                    Edit Langsung &amp; Export Word/PDF
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" style={{ color: 'var(--accent-teal)' }} />
                    {savedDocsCount > 0 ? `${savedDocsCount} Dokumen Tersimpan` : 'Unlimited Akses'}
                  </span>
                </div>
              </div>

              {/* Right Interactive Workspace Preview (mirrors the video UI) */}
              <div className="lg:col-span-6 hero-stagger">
                <div
                  className="hero-mockup-frame rounded-2xl overflow-hidden border"
                  style={{
                    backgroundColor: 'var(--bg-surface)',
                    borderColor: 'var(--border-strong)',
                    boxShadow: 'var(--shadow-lg)',
                  }}
                >
                  {/* Fake App Chrome */}
                  <div
                    className="px-4 py-3 flex items-center justify-between border-b"
                    style={{
                      backgroundColor: '#142B50',
                      borderColor: 'rgba(255,255,255,0.1)',
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#FF6B6B]" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#FFBA49]" />
                      <span className="w-2.5 h-2.5 rounded-full bg-[#2ECC71]" />
                      <span className="ml-2 text-xs font-mono text-[#CFE3F3]/80">
                        workspace.dosenai.id
                      </span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-[#FFBA49] text-[#142B50]">
                      Unlimited
                    </span>
                  </div>

                  {/* Interactive Preview Tabs */}
                  <div
                    className="flex items-center gap-1 p-2 border-b overflow-x-auto"
                    style={{
                      backgroundColor: 'var(--bg-muted)',
                      borderColor: 'var(--border-subtle)',
                    }}
                  >
                    {[
                      { id: 'rps' as const, label: 'RPS / Silabus OBE' },
                      { id: 'hots' as const, label: 'Bank Soal HOTS' },
                      { id: 'bkd' as const, label: 'Narasi BKD SISTER' },
                    ].map((tab) => (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setPreviewTab(tab.id)}
                        className="px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer"
                        style={
                          previewTab === tab.id
                            ? {
                                backgroundColor: 'var(--accent-brand)',
                                color: '#FFFFFF',
                              }
                            : {
                                color: 'var(--text-body)',
                              }
                        }
                      >
                        {tab.label}
                      </button>
                    ))}
                  </div>

                  {/* Preview Body */}
                  <div className="p-4 sm:p-5 space-y-4">
                    {previewTab === 'rps' && (
                      <>
                        <div className="flex items-center justify-between gap-2 pb-2 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                          <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-teal)' }}>
                              Output Dokumen · Auto-Filled
                            </p>
                            <h3 className="text-sm sm:text-base font-extrabold">
                              Rencana Pembelajaran Semester (RPS)
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenWorkspace('rps-obe')}
                            className="text-xs font-bold px-3 py-1.5 rounded-lg text-white cursor-pointer shrink-0"
                            style={{ backgroundColor: 'var(--accent-teal)' }}
                          >
                            Buka Editor
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5 text-xs">
                          <div className="p-2.5 rounded-xl border" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-page)' }}>
                            <span className="block text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>Mata Kuliah</span>
                            <span className="font-bold" style={{ color: 'var(--text-heading)' }}>Teknologi Pembelajaran Digital</span>
                          </div>
                          <div className="p-2.5 rounded-xl border" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-page)' }}>
                            <span className="block text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>Jenjang &amp; SKS</span>
                            <span className="font-bold font-mono" style={{ color: 'var(--text-heading)' }}>S2 · 3 SKS (PjBL)</span>
                          </div>
                        </div>

                        <div className="rounded-xl border overflow-hidden text-[11px]" style={{ borderColor: 'var(--border-subtle)' }}>
                          <div className="grid grid-cols-12 font-bold px-3 py-2" style={{ backgroundColor: 'var(--bg-muted)', color: 'var(--text-heading)' }}>
                            <span className="col-span-2">Mg</span>
                            <span className="col-span-4">Sub-CPMK</span>
                            <span className="col-span-4">Materi Pokok</span>
                            <span className="col-span-2 text-right">Bobot</span>
                          </div>
                          {[
                            ['1', 'Sub-CPMK-1', 'Pengantar & Konsep OBE', '5%'],
                            ['8', 'Sub-CPMK 1–7', 'UTS: Studi Kasus HOTS', '20%'],
                            ['16', 'Sub-CPMK 8–14', 'UAS: Proyek Final', '25%'],
                          ].map(([mg, sub, mat, bobot]) => (
                            <div key={mg} className="grid grid-cols-12 px-3 py-2 border-t items-center" style={{ borderColor: 'var(--border-subtle)' }}>
                              <span className="col-span-2 font-mono font-bold" style={{ color: 'var(--accent-brand)' }}>{mg}</span>
                              <span className="col-span-4 font-medium">{sub}</span>
                              <span className="col-span-4 truncate">{mat}</span>
                              <span className="col-span-2 text-right font-mono font-bold">{bobot}</span>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {previewTab === 'hots' && (
                      <>
                        <div className="flex items-center justify-between gap-2 pb-2 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                          <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-teal)' }}>
                              Asesmen C4 – C6
                            </p>
                            <h3 className="text-sm sm:text-base font-extrabold">
                              Bank Soal UAS Level HOTS + Kisi-Kisi
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenWorkspace('bank-soal-hots')}
                            className="text-xs font-bold px-3 py-1.5 rounded-lg text-white cursor-pointer shrink-0"
                            style={{ backgroundColor: 'var(--accent-teal)' }}
                          >
                            Buat Soal
                          </button>
                        </div>
                        <div className="space-y-2.5 text-xs">
                          <div className="p-3 rounded-xl border" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-page)' }}>
                            <span className="inline-block px-2 py-0.5 rounded font-mono text-[10px] font-bold mb-1.5 text-white" style={{ backgroundColor: 'var(--accent-brand)' }}>C4 · Analisis · 25 Poin</span>
                            <p className="font-medium leading-relaxed">Analisislah tiga akar penyebab peningkatan nilai kuis sebesar 18% namun stagnannya kualitas esai kritis mahasiswa saat mengadopsi AI adaptif.</p>
                          </div>
                          <div className="p-3 rounded-xl border" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-page)' }}>
                            <span className="inline-block px-2 py-0.5 rounded font-mono text-[10px] font-bold mb-1.5 text-[#142B50]" style={{ backgroundColor: 'var(--accent-gold)' }}>C6 · Kreasi · 30 Poin</span>
                            <p className="font-medium leading-relaxed">Rancanglah kerangka asesmen autentik tahan plagiarisme AI generatif lengkap dengan 3 tahap pelaksanaan dan rubrik penilaian.</p>
                          </div>
                        </div>
                      </>
                    )}

                    {previewTab === 'bkd' && (
                      <>
                        <div className="flex items-center justify-between gap-2 pb-2 border-b" style={{ borderColor: 'var(--border-subtle)' }}>
                          <div>
                            <p className="text-[11px] font-bold uppercase tracking-wider" style={{ color: 'var(--accent-teal)' }}>
                              Tri Dharma · SISTER Ready
                            </p>
                            <h3 className="text-sm sm:text-base font-extrabold">
                              Narasi Laporan BKD Semester Ganjil
                            </h3>
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenWorkspace('narasi-bkd')}
                            className="text-xs font-bold px-3 py-1.5 rounded-lg text-white cursor-pointer shrink-0"
                            style={{ backgroundColor: 'var(--accent-teal)' }}
                          >
                            Buat Narasi
                          </button>
                        </div>
                        <div className="p-3.5 rounded-xl border text-xs leading-relaxed space-y-2" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-page)' }}>
                          <div className="flex items-center justify-between">
                            <span className="font-bold" style={{ color: 'var(--text-heading)' }}>Dr. Demo Dosen, M.Pd.</span>
                            <span className="font-mono font-bold px-2 py-0.5 rounded-full text-[10px]" style={{ backgroundColor: 'rgba(10, 130, 158, 0.14)', color: 'var(--accent-teal)' }}>
                              Status: Memenuhi (14,5 SKS)
                            </span>
                          </div>
                          <p>Pada periode Semester Ganjil 2025/2026, dosen telah melaksanakan pengajaran berbasis OBE sebanyak 9 SKS, menerbitkan 1 artikel jurnal SINTA 2, dan menyelenggarakan workshop AI bagi 45 guru mitra.</p>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* STATS BAND */}
        <section className="stats-section max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 -mt-8 relative z-10">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
            {[
              { value: '19', label: 'AI Tools Akademik', sub: 'Kurikulum, Asesmen, Tri Dharma' },
              { value: '5 Menit', label: 'Waktu Penyusunan', sub: 'Dari nol hingga siap unduh' },
              { value: '100%', label: 'Berbasis OBE & SISTER', sub: 'CPL, CPMK, 16 Minggu, BKD' },
              { value: 'Rp120rb', label: 'Per Semester', sub: 'Akses Unlimited tanpa ribet' },
            ].map((item) => (
              <div
                key={item.label}
                className="stat-card surface-card rounded-2xl p-4 sm:p-5"
              >
                <p className="text-2xl sm:text-3xl font-extrabold font-mono tracking-tight" style={{ color: 'var(--accent-brand)' }}>
                  {item.value}
                </p>
                <p className="text-xs sm:text-sm font-bold mt-1" style={{ color: 'var(--text-heading)' }}>
                  {item.label}
                </p>
                <p className="text-[11px] sm:text-xs mt-0.5" style={{ color: 'var(--text-muted)' }}>
                  {item.sub}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* TOOLS / FITUR SECTION */}
        <section id="fitur" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-24">
          <div className="space-y-6 mb-10">
            <div className="max-w-2xl space-y-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest" style={{ color: 'var(--accent-teal)' }}>
                <Layers className="w-4 h-4" />
                Ekosistem Lengkap Tri Dharma
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight">
                Semua perangkat ajar &amp; laporan dalam satu workspace cerdas.
              </h2>
              <p className="text-sm sm:text-base" style={{ color: 'var(--text-muted)' }}>
                Pilih salah satu tool di bawah untuk langsung mencoba generator dan melihat pratinjau dokumennya secara instan.
              </p>
            </div>

            {/* Category Filter Pills (single clean row, zero orphan wrap) */}
            <div className="overflow-x-auto pb-1 -mx-4 px-4 sm:mx-0 sm:px-0">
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
                  onClick={() => setActiveCategory('all')}
                  className="px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer"
                  style={
                    activeCategory === 'all'
                      ? { backgroundColor: 'var(--accent-brand)', color: '#FFFFFF' }
                      : { color: 'var(--text-body)' }
                  }
                >
                  Semua ({TOOLS.length})
                </button>
                {TOOL_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className="px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer hover:bg-[var(--bg-muted)]"
                    style={
                      activeCategory === cat.id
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredTools.map((tool) => (
              <button
                key={tool.id}
                type="button"
                onClick={() => onOpenWorkspace(tool.id)}
                className="group surface-card rounded-2xl p-5 text-left flex flex-col justify-between gap-4 cursor-pointer hover:-translate-y-1 hover:shadow-md"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105"
                      style={{
                        backgroundColor: 'rgba(10, 130, 158, 0.12)',
                        color: 'var(--accent-teal)',
                      }}
                    >
                      <ToolIcon name={tool.iconName} className="w-5 h-5" />
                    </div>
                    {tool.badge && (
                      <span
                        className="px-2.5 py-1 rounded-full text-[10px] font-extrabold tracking-wide uppercase"
                        style={
                          tool.badge === 'Populer' || tool.badge === 'Favorit'
                            ? { backgroundColor: 'var(--accent-gold)', color: 'var(--accent-gold-text)' }
                            : { backgroundColor: 'rgba(20, 84, 233, 0.12)', color: 'var(--accent-brand)' }
                        }
                      >
                        {tool.badge}
                      </span>
                    )}
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider mb-1" style={{ color: 'var(--text-muted)' }}>
                      {tool.categoryLabel}
                    </p>
                    <h3 className="text-base font-extrabold group-hover:text-[var(--accent-brand)] transition-colors">
                      {tool.name}
                    </h3>
                    <p className="text-xs sm:text-sm mt-1.5 leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                      {tool.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t text-xs font-bold" style={{ borderColor: 'var(--border-subtle)' }}>
                  <span className="font-mono" style={{ color: 'var(--text-muted)' }}>{tool.estimatedTime}</span>
                  <span className="inline-flex items-center gap-1 transition-transform group-hover:translate-x-1" style={{ color: 'var(--accent-brand)' }}>
                    Gunakan Tool <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* WORKFLOW 3 LANGKAH */}
        <section
          id="cara-kerja"
          className="workflow-section border-y py-20 sm:py-24"
          style={{
            backgroundColor: 'var(--bg-hero)',
            borderColor: 'var(--border-subtle)',
          }}
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center max-w-2xl mx-auto mb-14 space-y-3">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest" style={{ color: 'var(--accent-brand)' }}>
                <Zap className="w-4 h-4" />
                Alur Kerja Super Cepat
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold">
                Dari identitas dosen hingga dokumen siap cetak dalam 3 langkah.
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                {
                  step: '01',
                  icon: UserCheck,
                  title: 'Isi Identitas Sekali Saja',
                  desc: 'Simpan nama dosen, NIDN, perguruan tinggi, fakultas, prodi, dan tahun akademik di menu Settings. Otomatis mengisi semua formulir.',
                },
                {
                  step: '02',
                  icon: Sparkles,
                  title: 'Pilih Tool & Masukkan Mata Kuliah',
                  desc: 'Cukup ubah nama mata kuliah, SKS, CPMK, atau metode pembelajaran seperti PjBL/PBL. AI menyusun struktur dokumen dalam detik.',
                },
                {
                  step: '03',
                  icon: FileDown,
                  title: 'Sunting, Simpan & Unduh',
                  desc: 'Sempurnakan teks di editor WYSIWYG, simpan ke arsip Docs pribadi, lalu ekspor ke Word (.doc) atau cetak PDF siap unggah.',
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.step}
                    className="step-card surface-card rounded-2xl p-6 sm:p-7 space-y-4"
                  >
                    <div className="flex items-center justify-between">
                      <div
                        className="w-12 h-12 rounded-2xl flex items-center justify-center text-white"
                        style={{ backgroundColor: 'var(--accent-teal)' }}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-3xl font-extrabold font-mono opacity-25" style={{ color: 'var(--text-heading)' }}>
                        {item.step}
                      </span>
                    </div>
                    <h3 className="text-lg font-extrabold">{item.title}</h3>
                    <p className="text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* PRICING SECTION */}
        <section id="harga" className="pricing-section max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-24">
          <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest" style={{ color: 'var(--accent-teal)' }}>
              <ShieldCheck className="w-4 h-4" />
              Harga Transparan &amp; Bersahabat
            </span>
            <h2 className="text-2xl sm:text-4xl font-extrabold">
              Investasi ringan untuk menghemat puluhan jam setiap semester.
            </h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-4xl mx-auto items-stretch">
            {/* Highlighted Promo Plan (Rp120.000 / Semester) */}
            <div
              className="pricing-card relative rounded-3xl p-7 sm:p-8 border-2 flex flex-col justify-between gap-6"
              style={{
                backgroundColor: '#142B50',
                borderColor: '#FFBA49',
                boxShadow: 'var(--shadow-lg)',
                color: '#FFFFFF',
              }}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-[#CFE3F3]">Paket Semester Dosen</span>
                  <span
                    className="px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wide"
                    style={{ backgroundColor: '#FFBA49', color: '#142B50' }}
                  >
                    Paling Diminati
                  </span>
                </div>

                <div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-4xl sm:text-5xl font-extrabold font-mono text-white">
                      Rp120.000
                    </span>
                    <span className="text-sm text-[#CFE3F3]/80">/ semester</span>
                  </div>
                  <p className="text-xs text-[#CFE3F3]/75 mt-2">
                    Sekali bayar langsung aktif 1 semester penuh. Tanpa perpanjangan otomatis diam-diam.
                  </p>
                </div>

                <ul className="space-y-3 pt-2 text-sm text-[#F0F7FC]">
                  {[
                    'Akses Unlimited ke seluruh 19 AI Tools Akademik',
                    'Auto-fill identitas dosen permanen di menu Settings',
                    'Generator RPS OBE 16 Minggu, SAP, Modul & Bank Soal HOTS',
                    'Narasi Laporan BKD siap tempel untuk SISTER',
                    'Editor dokumen lengkap + Export Word (.doc) & PDF',
                    'Simpan riwayat dokumen tanpa batas di tab Docs',
                  ].map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 text-[#FFBA49] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <a
                href="https://diginusstore.vercel.app/index.html?cari=Dosen%20AI&ref=ROHIM"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 px-6 rounded-xl font-extrabold text-sm sm:text-base text-center transition-all duration-200 cursor-pointer hover:-translate-y-0.5 block"
                style={{
                  backgroundColor: '#FFBA49',
                  color: '#142B50',
                  boxShadow: 'var(--shadow-glow-gold)',
                }}
              >
                Beli Paket Semester Sekarang
              </a>
            </div>

            {/* Institutional / Campus Plan */}
            <div className="pricing-card surface-card rounded-3xl p-7 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold" style={{ color: 'var(--text-muted)' }}>Lisensi Program Studi / Kampus</span>
                  <span
                    className="px-3 py-1 rounded-full text-[11px] font-bold"
                    style={{ backgroundColor: 'rgba(10, 130, 158, 0.12)', color: 'var(--accent-teal)' }}
                  >
                    Tim &amp; Fakultas
                  </span>
                </div>

                <div>
                  <span className="text-3xl sm:text-4xl font-extrabold" style={{ color: 'var(--text-heading)' }}>
                    Kustom Institusi
                  </span>
                  <p className="text-xs mt-2" style={{ color: 'var(--text-muted)' }}>
                    Ideal untuk akreditasi prodi, standarisasi format RPS OBE fakultas, dan pelatihan dosen massal.
                  </p>
                </div>

                <ul className="space-y-3 pt-2 text-sm">
                  {[
                    'Template RPS & Rubrik sesuai standar SPMI kampus',
                    'Akun kolektif untuk seluruh dosen dalam satu prodi/fakultas',
                    'Sesi workshop & onboarding langsung bersama tim kami',
                    'Dukungan prioritas untuk kebutuhan akreditasi LAM / BAN-PT',
                  ].map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" style={{ color: 'var(--accent-teal)' }} />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                onClick={() => onOpenWorkspace('narasi-bkd')}
                className="w-full py-3.5 px-6 rounded-xl font-bold text-sm sm:text-base border transition-all duration-200 cursor-pointer hover:-translate-y-0.5"
                style={{
                  borderColor: 'var(--accent-teal)',
                  color: 'var(--accent-teal)',
                  backgroundColor: 'transparent',
                }}
              >
                Jelajahi Demo Workspace
              </button>
            </div>
          </div>
        </section>

        {/* FAQ ACCORDION */}
        <section id="faq" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 sm:pb-24">
          <div className="text-center mb-10 space-y-2">
            <h2 className="text-2xl sm:text-3xl font-extrabold">Pertanyaan yang Sering Diajukan</h2>
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              Semua hal penting sebelum Anda memulai bersama Dosen AI.
            </p>
          </div>

          <div className="space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="surface-card rounded-2xl overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left font-bold text-sm sm:text-base cursor-pointer"
                    aria-expanded={isOpen}
                  >
                    <span style={{ color: 'var(--text-heading)' }}>{item.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                      style={{ color: 'var(--accent-brand)' }}
                    />
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 text-xs sm:text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>

      {/* DEEP NAVY FOOTER (#142B50) */}
      <footer style={{ backgroundColor: '#142B50', color: '#CFE3F3' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8 pb-8 border-b border-white/10">
            <div className="space-y-3 max-w-md">
              <Logo variant="light" />
              <p className="text-xs sm:text-sm text-[#CFE3F3]/80 leading-relaxed">
                Platform asisten AI modern untuk membantu dosen Indonesia menyusun RPS OBE, SAP, asesmen HOTS, dan laporan BKD lebih cepat, rapi, dan bermakna.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onOpenWorkspace('rps-obe')}
                className="px-5 py-2.5 rounded-xl text-sm font-bold text-[#142B50] cursor-pointer transition-transform hover:-translate-y-0.5"
                style={{ backgroundColor: '#FFBA49' }}
              >
                Buka Workspace AI
              </button>
              <a
                href="#fitur"
                className="px-5 py-2.5 rounded-xl text-sm font-semibold border border-white/20 text-white hover:bg-white/10 transition-colors"
              >
                Lihat Semua Tools
              </a>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#CFE3F3]/70">
            <p>© 2026 Dosen AI | AI Untuk Dosen Indonesia. All rights reserved.</p>
            <p>Dirancang dengan fokus kecepatan, aksesibilitas &amp; kualitas akademik.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
