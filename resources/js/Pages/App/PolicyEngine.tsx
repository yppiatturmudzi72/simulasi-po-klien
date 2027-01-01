import { Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { Building2, Upload } from 'lucide-react';
import AppShell from '@/Layouts/AppShell';
import type { PolicySetting, SharedProps } from '@/types';

interface Props {
  policy: PolicySetting;
  users: Array<{ id: number; name: string; email: string; role: string; title: string; initials: string }>;
}

export default function PolicyEngine({ policy, users }: Props) {
  const { auth } = usePage<SharedProps>().props;
  const canManage = auth.user?.permissions.manage_policy ?? false;

  const [step, setStep] = useState(1);
  const [companyName, setCompanyName] = useState(policy.company_name || 'PT ProcureFlow Konstruksi Nusantara');
  const [companyNpwp, setCompanyNpwp] = useState(policy.company_npwp || '');
  const [companyAddress, setCompanyAddress] = useState(policy.company_address || '');
  const [companyPhone, setCompanyPhone] = useState(policy.company_phone || '');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [selectedPreset, setSelectedPreset] = useState(policy.preset);

  const saveOnboarding = () => {
    const fd = new FormData();
    fd.append('company_name', companyName);
    fd.append('company_npwp', companyNpwp);
    fd.append('company_address', companyAddress);
    fd.append('company_phone', companyPhone);
    fd.append('preset', selectedPreset);
    if (logoFile) fd.append('company_logo', logoFile);
    router.post('/onboarding/company', fd, { forceFormData: true });
  };

  const toggles: Array<{ key: keyof PolicySetting; title: string; desc: string }> = [
    { key: 'hard_lock_rab', title: 'Hard-Lock RAB', desc: 'Tolak penerbitan PO yang melebihi sisa pagu anggaran proyek.' },
    { key: 'three_way_match', title: '3-Way Match Wajib', desc: 'Blokir pelunasan invoice vendor bila ada selisih GRN/BAST.' },
    { key: 'kyc_sbu_mandatory', title: 'KYC & SBU Wajib', desc: 'Hanya izinkan PO resmi ke vendor berstatus KYC Verified.' },
    { key: 'retention_enabled', title: 'Retensi 5% (BAST 2)', desc: 'Potong otomatis 5% untuk PO Jasa/Labour hingga BAST 2.' },
    { key: 'require_pr_before_po', title: 'Wajib PR Sebelum PO', desc: 'Pisahkan pengajuan internal (PR) sebelum PO dikirim ke vendor.' },
  ];

  return (
    <AppShell title="Onboarding, Policy Engine & RBAC">
      <Head title="Policy & RBAC" />
      <div className="space-y-6 text-xs">
        {/* 3-Step White-Label Onboarding Wizard */}
        <section className="theme-card p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[var(--outline-var)]">
            <strong className="text-sm font-display flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              <span>Wizard Onboarding 3 Langkah (Profil Perusahaan &amp; Kop Surat PDF)</span>
            </strong>
            <div className="flex gap-1.5">
              {[1, 2, 3].map((n) => (
                <button key={n} type="button" onClick={() => setStep(n)} className={`px-2.5 py-1 font-semibold border ${step === n ? 'bg-[var(--primary)] text-[var(--on-primary)] border-[var(--primary)]' : 'theme-btn-outline'}`} style={{ borderRadius: 'var(--radius-ctl)' }}>
                  Langkah {n}
                </button>
              ))}
            </div>
          </div>

          {step === 1 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input type="text" placeholder="Nama Perusahaan (PT/CV)" className="theme-input" value={companyName} onChange={(e) => setCompanyName(e.target.value)} disabled={!canManage} />
              <input type="text" placeholder="NPWP Perusahaan" className="theme-input font-mono-code" value={companyNpwp} onChange={(e) => setCompanyNpwp(e.target.value)} disabled={!canManage} />
              <input type="text" placeholder="Alamat Lengkap" className="theme-input" value={companyAddress} onChange={(e) => setCompanyAddress(e.target.value)} disabled={!canManage} />
              <input type="text" placeholder="No. Telepon" className="theme-input" value={companyPhone} onChange={(e) => setCompanyPhone(e.target.value)} disabled={!canManage} />
              <label className="sm:col-span-2 inline-flex items-center gap-2 px-3 py-2 theme-btn-outline">
                <Upload className="w-3.5 h-3.5" />
                <span>{logoFile?.name || (policy.company_logo_path ? 'Logo terpasang (klik untuk ganti)' : 'Unggah Logo Perusahaan untuk Kop Surat PDF')}</span>
                <input type="file" accept=".jpg,.jpeg,.png,.webp,.svg" className="sr-only" disabled={!canManage} onChange={(e) => setLogoFile(e.target.files?.[0] ?? null)} />
              </label>
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              {([
                ['UMKM', 'UMKM / Sederhana', 'Ringkas tanpa Hard-Lock RAB & tanpa Retensi 5%.'],
                ['KONTRAKTOR', 'Kontraktor Menengah', 'Hard-Lock RAB, 3-Way Match, KYC/SBU, & Retensi 5%.'],
                ['ENTERPRISE', 'Enterprise Proyek', 'Seluruh kontrol ketat termasuk Wajib PR Sebelum PO.'],
              ] as const).map(([key, title, desc]) => (
                <button key={key} type="button" disabled={!canManage} onClick={() => setSelectedPreset(key)} className={`text-left p-4 border ${selectedPreset === key ? 'border-[var(--primary)] bg-[var(--surface-low)] ring-1 ring-[var(--primary)]' : 'border-[var(--outline-var)]'}`} style={{ borderRadius: 'var(--radius-ctl)' }}>
                  <div className="font-bold text-sm">{title}</div>
                  <div className="text-[var(--on-surface-var)] mt-1">{desc}</div>
                </button>
              ))}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-2">
              <div className="text-[var(--on-surface-var)]">Tim RBAC aktif saat ini ({users.length} akun siap pakai):</div>
              <div className="flex flex-wrap gap-2">
                {users.map((u) => (
                  <span key={u.id} className="px-2.5 py-1 bg-[var(--surface-low)] border border-[var(--outline-var)] font-semibold" style={{ borderRadius: 'var(--radius-ctl)' }}>
                    {u.title} ({u.role})
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="flex flex-wrap justify-between gap-2 pt-2">
            <span className="text-[11px] text-[var(--on-surface-var)]">Status Onboarding: <strong>{policy.onboarding_completed ? 'Selesai' : 'Belum Selesai'}</strong></span>
            <div className="flex gap-2">
              {step < 3 && <button type="button" onClick={() => setStep(step + 1)} className="px-3.5 py-2 theme-btn-outline">Lanjut</button>}
              <button type="button" disabled={!canManage} onClick={saveOnboarding} className="px-4 py-2 theme-btn-primary">Simpan Profil &amp; Terapkan</button>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {toggles.map((t) => {
            const on = Boolean(policy[t.key]);
            return (
              <button
                key={t.key}
                type="button"
                role="switch"
                aria-checked={on}
                disabled={!canManage}
                onClick={() => router.post('/policy', { [t.key]: !on })}
                className="theme-card p-4 flex items-center justify-between gap-4 text-left"
              >
                <span>
                  <span className="block font-semibold">{t.title}</span>
                  <span className="block text-[11px] text-[var(--on-surface-var)] mt-0.5">{t.desc}</span>
                </span>
                <span className={`px-2.5 py-1 font-mono-code font-bold text-[10px] ${on ? 'bg-[var(--success-bg)] text-[var(--success)]' : 'bg-[var(--surface-low)] text-[var(--on-surface-var)]'}`} style={{ borderRadius: 'var(--radius-ctl)' }}>
                  {on ? 'AKTIF' : 'NONAKTIF'}
                </span>
              </button>
            );
          })}
        </div>

        <div className="theme-card overflow-hidden">
          <div className="p-4 border-b border-[var(--outline-var)] font-display text-lg font-bold">Daftar Akun &amp; Peran RBAC</div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[var(--surface-low)] border-b border-[var(--outline-var)]">
                <tr><th className="p-3">Nama</th><th className="p-3">Email</th><th className="p-3">Peran</th><th className="p-3">Jabatan</th></tr>
              </thead>
              <tbody className="divide-y divide-[var(--outline-var)]">
                {users.map((u) => (
                  <tr key={u.id}>
                    <td className="p-3 font-semibold">{u.name}</td>
                    <td className="p-3 font-mono-code">{u.email}</td>
                    <td className="p-3 font-mono-code">{u.role}</td>
                    <td className="p-3">{u.title}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
