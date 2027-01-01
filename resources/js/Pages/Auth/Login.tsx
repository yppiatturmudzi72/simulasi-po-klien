import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import { useEffect } from 'react';
import { ArrowLeft, LogIn } from 'lucide-react';
import type { SharedProps } from '@/types';

interface DemoUser {
  id: number;
  name: string;
  email: string;
  role: string;
  title: string;
  initials: string;
}

export default function Login({ demoUsers }: { demoUsers: DemoUser[] }) {
  const { ui } = usePage<SharedProps>().props;
  const form = useForm({ email: 'pm@procureflow.id', password: 'password' });

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', ui.theme);
    document.documentElement.setAttribute('data-mode', ui.theme === 'editorial' ? 'light' : ui.mode);
  }, [ui.theme, ui.mode]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Head title="Masuk" />
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 theme-card overflow-hidden">
        <div className="md:col-span-6 p-6 sm:p-8 space-y-6">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-[var(--on-surface-var)] hover:text-[var(--on-surface)]">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Beranda</span>
          </Link>
          <div>
            <h1 className="font-display text-3xl font-bold tracking-tight">Masuk ke ProcureFlow</h1>
            <p className="text-xs text-[var(--on-surface-var)] mt-1">Gunakan akun email atau pilih peran demo di panel kanan.</p>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              form.post('/login');
            }}
            className="space-y-4"
          >
            <label className="block space-y-1.5">
              <span className="text-xs font-semibold">Email Perusahaan</span>
              <input
                type="email"
                value={form.data.email}
                onChange={(e) => form.setData('email', e.target.value)}
                className="w-full theme-input"
                required
              />
              {form.errors.email && <span className="text-xs text-[var(--error)]">{form.errors.email}</span>}
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-semibold">Kata Sandi</span>
              <input
                type="password"
                value={form.data.password}
                onChange={(e) => form.setData('password', e.target.value)}
                className="w-full theme-input"
                required
              />
            </label>

            <button
              type="submit"
              disabled={form.processing}
              className="w-full py-2.5 px-4 text-xs theme-btn-primary inline-flex items-center justify-center gap-2"
            >
              <LogIn className="w-4 h-4" />
              <span>{form.processing ? 'Memproses...' : 'Masuk ke Aplikasi'}</span>
            </button>
          </form>
        </div>

        <div className="md:col-span-6 p-6 sm:p-8 bg-[var(--surface-low)] border-t md:border-t-0 md:border-l border-[var(--outline-var)] space-y-4">
          <h2 className="font-display text-xl font-bold">Pilih Peran RBAC Instan</h2>
          <div className="space-y-2">
            {demoUsers.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => router.post('/demo-login', { role: u.role })}
                className="w-full text-left p-2.5 bg-[var(--surface-card)] border border-[var(--outline-var)] hover:border-[var(--primary)] flex items-center justify-between gap-2 text-xs transition-colors"
                style={{ borderRadius: 'var(--radius-ctl)' }}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className="w-7 h-7 inline-flex items-center justify-center text-[11px] font-bold bg-[var(--secondary-container)] text-[var(--secondary)] shrink-0" style={{ borderRadius: 'var(--radius-ctl)' }}>
                    {u.initials}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold truncate">{u.title}</span>
                    <span className="block text-[11px] text-[var(--on-surface-var)] truncate">{u.email}</span>
                  </span>
                </span>
                <span className="text-[11px] font-mono-code text-[var(--on-surface-var)]">Masuk</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
