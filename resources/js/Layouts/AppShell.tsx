import { Link, router, usePage } from '@inertiajs/react';
import { useEffect, useState, type ReactNode } from 'react';
import {
  Building2,
  CheckSquare,
  FileSpreadsheet,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PackageCheck,
  ReceiptText,
  Settings2,
  Sun,
  Tag,
  X,
} from 'lucide-react';
import GlassIcon, { type GlassIconName } from '@/Components/GlassIcon';
import type { SharedProps, ThemeName } from '@/types';

const NAV_ITEMS: Array<{ href: string; label: string; icon: typeof LayoutDashboard; glass: GlassIconName; key: string }> = [
  { href: '/app', label: 'Ringkasan', icon: LayoutDashboard, glass: 'rab-budget', key: 'home' },
  { href: '/workspace', label: 'Workspace 5 Tahap', icon: FolderKanban, glass: 'po-incoming', key: 'workspace' },
  { href: '/purchase-orders', label: 'Purchase Orders', icon: ReceiptText, glass: 'po-order', key: 'po' },
  { href: '/approvals', label: 'Inbox Approval', icon: CheckSquare, glass: 'approval-sign', key: 'approvals' },
  { href: '/receiving', label: 'GRN & BAST', icon: PackageCheck, glass: 'field-grn', key: 'receiving' },
  { href: '/finance', label: 'Keuangan & Pajak', icon: FileSpreadsheet, glass: 'cash-bank', key: 'finance' },
  { href: '/vendors', label: 'Vendor & KYC', icon: Building2, glass: 'vendor-catalog', key: 'vendors' },
  { href: '/catalog', label: 'Katalog Item', icon: Tag, glass: 'item-material', key: 'catalog' },
  { href: '/policy', label: 'Policy & RBAC', icon: Settings2, glass: 'policy-engine', key: 'policy' },
];

const THEMES: Array<{ id: ThemeName; label: string }> = [
  { id: 'editorial', label: '01 Editorial' },
  { id: 'apex', label: '02 Apex Ledger' },
  { id: 'emerald', label: '03 Emerald' },
  { id: 'glass', label: '04 Glassmorphism' },
];

export default function AppShell({ title, children }: { title: string; children: ReactNode }) {
  const { auth, ui, flash } = usePage<SharedProps>().props;
  const [drawerOpen, setDrawerOpen] = useState(false);

  const theme = ui.theme;
  const mode = theme === 'editorial' ? 'light' : ui.mode;
  const currentUrl = typeof window !== 'undefined' ? window.location.pathname : '/app';

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-mode', mode);
  }, [theme, mode]);

  const switchTheme = (nextTheme: ThemeName) => {
    router.post('/theme', { theme: nextTheme, mode: nextTheme === 'editorial' ? 'light' : mode }, { preserveScroll: true });
  };

  const toggleMode = () => {
    if (theme === 'editorial') return;
    router.post('/theme', { theme, mode: mode === 'dark' ? 'light' : 'dark' }, { preserveScroll: true });
  };

  const switchRole = (role: string) => {
    router.post('/demo-login', { role });
  };

  const isEditorial = theme === 'editorial';

  const brandMark = (
    <Link href="/app" className="flex items-center gap-2.5 text-[var(--on-surface)]">
      {theme === 'glass' ? (
        <GlassIcon name="po-order" size={38} />
      ) : (
        <span
          className="w-8 h-8 inline-flex items-center justify-center shrink-0"
          style={{ background: 'var(--primary)', color: 'var(--on-primary)', borderRadius: 'var(--radius-ctl)' }}
        >
          <ReceiptText className="w-4 h-4" aria-hidden="true" />
        </span>
      )}
      <span className="leading-tight">
        <span className="block font-display font-bold text-base tracking-tight">
          {theme === 'editorial' ? 'LedgerFlow' : theme === 'apex' ? 'Apex Ledger' : theme === 'glass' ? 'Prism Glass' : 'ProcureFlow'}
        </span>
        <span className="block text-[10px] font-mono-code text-[var(--on-surface-var)] uppercase">
          Laravel · React · PostgreSQL
        </span>
      </span>
    </Link>
  );

  const themeBar = (
    <div className="bg-[var(--surface-card)] border-b border-[var(--outline-var)] px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
      <div className="flex items-center gap-1.5 flex-wrap">
        <span className="text-[11px] font-semibold text-[var(--on-surface-var)] mr-1">Desain:</span>
        {THEMES.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => switchTheme(t.id)}
            className={`px-2.5 py-1 text-[11px] font-semibold border transition-colors ${
              theme === t.id
                ? 'border-[var(--primary)] bg-[var(--primary)] text-[var(--on-primary)]'
                : 'border-[var(--outline-var)] bg-[var(--surface-low)] text-[var(--on-surface)] hover:border-[var(--outline)]'
            }`}
            style={{ borderRadius: 'var(--radius-ctl)' }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        {theme !== 'editorial' && (
          <button
            type="button"
            onClick={toggleMode}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold theme-btn-outline"
            aria-label={mode === 'dark' ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
          >
            {mode === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span>{mode === 'dark' ? 'Light' : 'Dark'}</span>
          </button>
        )}

        {auth.user && (
          <label className="inline-flex items-center gap-1.5 text-[11px]">
            <span className="text-[var(--on-surface-var)] hidden sm:inline">Peran:</span>
            <select
              aria-label="Ganti peran RBAC simulasi"
              value={auth.user.role}
              onChange={(e) => switchRole(e.target.value)}
              className="theme-input py-1 px-2 text-[11px] font-semibold"
            >
              <option value="ADMIN">Admin Sistem</option>
              <option value="DIRECTOR">Direktur Utama</option>
              <option value="FINANCE">Finance Controller</option>
              <option value="PM">Project Manager</option>
              <option value="FIELD_OPS">Supervisor Lapangan</option>
              <option value="VENDOR">Vendor Eksternal</option>
              <option value="CLIENT">Klien Proyek</option>
            </select>
          </label>
        )}
      </div>
    </div>
  );

  const navLinks = (onNavigate?: () => void) => (
    <div className="flex flex-col gap-1">
      {NAV_ITEMS.map((item) => {
        const Icon = item.icon;
        const active = currentUrl === item.href || (item.href === '/app' && currentUrl === '/');
        return (
          <Link
            key={item.key}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? 'page' : undefined}
            className={`flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium transition-colors ${
              active
                ? 'bg-[var(--primary)] text-[var(--on-primary)] font-semibold'
                : 'text-[var(--on-surface-var)] hover:bg-[var(--surface-high)] hover:text-[var(--on-surface)]'
            }`}
            style={{ borderRadius: 'var(--radius-ctl)' }}
          >
            <span className="flex items-center gap-2.5">
              {theme === 'glass' ? (
                <GlassIcon name={item.glass} size={26} />
              ) : (
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{item.label}</span>
            </span>
            {item.key === 'approvals' && ui.pendingApprovals > 0 && (
              <span
                className={`px-1.5 py-0.5 text-[10px] font-mono-code font-bold ${
                  active ? 'bg-white/20 text-white' : 'bg-[var(--warning-bg)] text-[var(--warning)]'
                }`}
                style={{ borderRadius: 'var(--radius-ctl)' }}
              >
                {ui.pendingApprovals}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );

  const flashBanner = (flash.success || flash.error) && (
    <div
      role="status"
      aria-live="polite"
      className={`mb-4 px-4 py-2.5 text-xs font-medium border ${
        flash.error
          ? 'bg-[var(--error-bg)] text-[var(--error)] border-[var(--error)]/30'
          : 'bg-[var(--success-bg)] text-[var(--success)] border-[var(--success)]/30'
      }`}
      style={{ borderRadius: 'var(--radius-ctl)' }}
    >
      {flash.error || flash.success}
    </div>
  );

  // DESAIN 01: Editorial uses a sharp Top Horizontal Navigation Bar (no left sidebar)
  if (isEditorial) {
    return (
      <div className="min-h-screen flex flex-col">
        <a href="#mainContent" className="skip-link">Lewati ke konten utama</a>
        {themeBar}
        <header className="sticky top-0 z-30 bg-[var(--surface-card)] border-b-2 border-[var(--outline)]">
          <div className="max-w-7xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
            {brandMark}
            <nav aria-label="Navigasi utama" className="hidden lg:flex items-center gap-1 overflow-x-auto">
              {NAV_ITEMS.slice(0, 7).map((item) => {
                const active = currentUrl === item.href;
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    aria-current={active ? 'page' : undefined}
                    className={`px-3 py-2 text-xs font-semibold border-b-2 whitespace-nowrap ${
                      active
                        ? 'border-[var(--primary)] text-[var(--on-surface)]'
                        : 'border-transparent text-[var(--on-surface-var)] hover:text-[var(--on-surface)]'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="lg:hidden p-2 theme-btn-outline"
                aria-label="Buka menu navigasi"
              >
                <Menu className="w-4 h-4" />
              </button>
              <Link
                href="/logout"
                method="post"
                as="button"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs theme-btn-outline"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </Link>
            </div>
          </div>
        </header>

        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-black/50" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
            <aside className="relative w-64 max-w-[85vw] bg-[var(--surface-card)] border-r border-[var(--outline)] p-4 flex flex-col gap-4 z-10">
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-sm">Menu</span>
                <button type="button" onClick={() => setDrawerOpen(false)} className="p-2 theme-btn-outline" aria-label="Tutup menu">
                  <X className="w-4 h-4" />
                </button>
              </div>
              {navLinks(() => setDrawerOpen(false))}
            </aside>
          </div>
        )}

        <main id="mainContent" tabIndex={-1} className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6">
          <div className="mb-4 pb-3 border-b border-[var(--outline-var)]">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">{title}</h1>
          </div>
          {flashBanner}
          {children}
        </main>
      </div>
    );
  }

  // DESAIN 02 (Apex Ledger) & DESAIN 03 (Emerald): Persistent 240px Sidebar + Mobile Drawer
  return (
    <div className="min-h-screen flex flex-col">
      <a href="#mainContent" className="skip-link">Lewati ke konten utama</a>
      {themeBar}
      <div className="flex-1 flex">
        <aside className="hidden lg:flex w-60 shrink-0 flex-col justify-between bg-[var(--surface-card)] border-r border-[var(--outline-var)] p-4">
          <div className="space-y-6">
            {brandMark}
            <nav aria-label="Navigasi utama">{navLinks()}</nav>
          </div>
          {auth.user && (
            <div className="pt-4 border-t border-[var(--outline-var)] space-y-3">
              <div className="flex items-center gap-2.5">
                <span
                  className="w-8 h-8 inline-flex items-center justify-center text-xs font-bold shrink-0"
                  style={{ background: 'var(--secondary-container)', color: 'var(--secondary)', borderRadius: 'var(--radius-ctl)' }}
                >
                  {auth.user.initials}
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{auth.user.name}</div>
                  <div className="text-[11px] text-[var(--on-surface-var)] truncate">{auth.user.title}</div>
                </div>
              </div>
              <Link
                href="/logout"
                method="post"
                as="button"
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs theme-btn-outline"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </Link>
            </div>
          )}
        </aside>

        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex">
            <div className="fixed inset-0 bg-black/50" onClick={() => setDrawerOpen(false)} aria-hidden="true" />
            <aside className="relative w-64 max-w-[85vw] bg-[var(--surface-card)] border-r border-[var(--outline-var)] p-4 flex flex-col justify-between z-10">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  {brandMark}
                  <button type="button" onClick={() => setDrawerOpen(false)} className="p-2 theme-btn-outline" aria-label="Tutup menu">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                {navLinks(() => setDrawerOpen(false))}
              </div>
              <Link href="/logout" method="post" as="button" className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs theme-btn-outline">
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </Link>
            </aside>
          </div>
        )}

        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 px-4 sm:px-6 bg-[var(--surface-card)] border-b border-[var(--outline-var)] flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setDrawerOpen(true)}
                className="lg:hidden p-2 theme-btn-outline"
                aria-label="Buka menu navigasi"
              >
                <Menu className="w-4 h-4" />
              </button>
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight truncate">{title}</h1>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-mono-code bg-[var(--surface-low)] border border-[var(--outline-var)] text-[var(--on-surface-var)]" style={{ borderRadius: 'var(--radius-ctl)' }}>
              PostgreSQL · ACID Ready
            </span>
          </header>

          <main id="mainContent" tabIndex={-1} className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">
            {flashBanner}
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
