import { Head, Link, router, usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import { ArrowRight, CheckCircle2, Layers, ShieldCheck } from 'lucide-react';
import type { SharedProps, ThemeName } from '@/types';

interface DemoUser {
  id: number;
  name: string;
  email: string;
  role: string;
  title: string;
  initials: string;
}

export default function Landing({ demoUsers }: { demoUsers: DemoUser[] }) {
  const { ui } = usePage<SharedProps>().props;
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', ui.theme);
    document.documentElement.setAttribute('data-mode', ui.theme === 'editorial' ? 'light' : ui.mode);
  }, [ui.theme, ui.mode]);

  const enterWithTheme = (theme: ThemeName) => {
    router.post('/theme', { theme, mode: theme === 'editorial' ? 'light' : ui.mode }, {
      onSuccess: () => router.post('/demo-login', { role: 'PM' }),
    });
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Head title="Beranda" />
      <header className="bg-[var(--surface-card)] border-b border-[var(--outline-var)]">
        <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-8 h-8 inline-flex items-center justify-center" style={{ background: 'var(--primary)', color: 'var(--on-primary)', borderRadius: 'var(--radius-ctl)' }}>
              <Layers className="w-4 h-4" />
            </span>
            <span className="font-display font-bold text-lg tracking-tight">ProcureFlow PO v2.0</span>
          </div>
          <Link href="/login" className="px-4 py-2 text-xs theme-btn-primary inline-flex items-center gap-1.5">
            <span>Masuk Aplikasi</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-12 space-y-12">
        <section className="max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 text-xs font-mono-code bg-[var(--secondary-container)] text-[var(--secondary)]" style={{ borderRadius: 'var(--radius-ctl)' }}>
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Laravel 13 · Inertia.js · React TypeScript · PostgreSQL 16</span>
          </div>
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight leading-tight">
            Platform Purchase Order, Proyek, Akuntansi &amp; Pajak DJP
          </h1>
          <p className="text-sm sm:text-base text-[var(--on-surface-var)] leading-relaxed">
            Satu backend Laravel dan skema database PostgreSQL presisi (`BIGINT` anti selisih) yang mendukung 3 konsep desain sekaligus: LedgerFlow Editorial, Apex Ledger (Light &amp; Dark), dan ProcureFlow Emerald Workspace 5 Tahap.
          </p>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { id: 'editorial' as ThemeName, num: '01', name: 'LedgerFlow Editorial', desc: 'Monokrom tajam 0px dengan navigasi top bar horizontal. Cocok untuk tim eksekutif yang suka ketegasan laporan.', tag: 'Top Bar · Light' },
            { id: 'apex' as ThemeName, num: '02', name: 'Apex Ledger', desc: 'ERP finansial dengan sidebar kiri 240px dan paritas penuh Light & Dark Mode.', tag: 'Sidebar · Light/Dark' },
            { id: 'emerald' as ThemeName, num: '03', name: 'ProcureFlow Emerald', desc: 'Workspace berbasis perusahaan/proyek dengan progress bar 5 tahap tanpa pindah-pindah menu.', tag: '5 Tahap · Light/Dark' },
            { id: 'glass' as ThemeName, num: '04', name: 'Prism Glass', desc: 'Isian lengkap sama seperti Desain 03 dalam balutan frosted glassmorphism modern & kontras AA.', tag: 'Baru · Glassmorphism' },
          ].map((tpl) => (
            <article key={tpl.id} className="theme-card p-6 flex flex-col justify-between gap-5">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono-code font-bold text-[var(--on-surface-var)]">DESAIN {tpl.num}</span>
                  <span className="px-2 py-0.5 text-[11px] font-semibold bg-[var(--success-bg)] text-[var(--success)]" style={{ borderRadius: 'var(--radius-ctl)' }}>{tpl.tag}</span>
                </div>
                <h2 className="font-display text-2xl font-bold">{tpl.name}</h2>
                <p className="text-xs text-[var(--on-surface-var)] leading-relaxed">{tpl.desc}</p>
              </div>
              <button type="button" onClick={() => enterWithTheme(tpl.id)} className="w-full py-2.5 px-4 text-xs theme-btn-primary inline-flex items-center justify-center gap-2">
                <span>Buka dengan {tpl.name}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </article>
          ))}
        </section>

        <section className="theme-card p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold">Masuk Cepat Berdasarkan Peran RBAC</h2>
              <p className="text-xs text-[var(--on-surface-var)]">Seluruh 7 peran terhubung langsung ke otorisasi server Laravel &amp; privasi data lapangan.</p>
            </div>
            <span className="text-[11px] font-mono-code text-[var(--on-surface-var)]">Password manual: password</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {demoUsers.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => router.post('/demo-login', { role: u.role })}
                className="text-left p-3.5 theme-btn-outline flex items-center gap-3"
              >
                <span className="w-9 h-9 inline-flex items-center justify-center text-xs font-bold shrink-0 bg-[var(--secondary-container)] text-[var(--secondary)]" style={{ borderRadius: 'var(--radius-ctl)' }}>
                  {u.initials}
                </span>
                <span className="min-w-0">
                  <span className="block text-xs font-semibold truncate">{u.title}</span>
                  <span className="block text-[11px] text-[var(--on-surface-var)] truncate">{u.name}</span>
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          {[
            'Pajak DJP Lengkap: PMK 131/2024 (DPP 11/12), Non-PKP 0%, PPh 21 TER, PPh 23, Final SBU, Bea Materai',
            'Akuntansi Double-Entry: Buku Kas, Laba Rugi, Jurnal Umum & Neraca dihitung dari satu sumber kebenaran',
            '6 Ekspor Siap Upload: XML Coretax, e-Faktur FM CSV, e-Bupot CSV, Accurate CSV, Mekari CSV, Buku Kas',
          ].map((item) => (
            <div key={item} className="flex items-start gap-2.5 p-4 theme-card">
              <CheckCircle2 className="w-4 h-4 shrink-0 text-[var(--success)] mt-0.5" />
              <span className="text-[var(--on-surface-var)] leading-relaxed">{item}</span>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
