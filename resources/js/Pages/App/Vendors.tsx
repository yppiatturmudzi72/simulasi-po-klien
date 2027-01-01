import { Head, useForm } from '@inertiajs/react';
import AppShell from '@/Layouts/AppShell';
import type { Vendor } from '@/types';

export default function Vendors({ vendors }: { vendors: Vendor[] }) {
  const form = useForm({
    name: '',
    category: 'Material & Besi',
    npwp: '',
    is_pkp: true,
    sbu_type: 'MENENGAH',
    kyc_status: 'VERIFIED',
    phone: '',
    payment_terms_days: 30,
  });

  return (
    <AppShell title="Vendor, PKP & KYC/SBU">
      <Head title="Vendor" />
      <div className="space-y-5">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            form.post('/vendors', { onSuccess: () => form.reset() });
          }}
          className="theme-card p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs"
        >
          <input type="text" placeholder="Nama Vendor" className="theme-input" value={form.data.name} onChange={(e) => form.setData('name', e.target.value)} required />
          <input type="text" placeholder="NPWP (opsional)" className="theme-input" value={form.data.npwp} onChange={(e) => form.setData('npwp', e.target.value)} />
          <select className="theme-input" value={form.data.is_pkp ? '1' : '0'} onChange={(e) => form.setData('is_pkp', e.target.value === '1')}>
            <option value="1">PKP (Wajib PPN 11%)</option>
            <option value="0">Non-PKP (PPN 0%)</option>
          </select>
          <select className="theme-input" value={form.data.sbu_type} onChange={(e) => form.setData('sbu_type', e.target.value)}>
            <option value="KECIL">SBU Kecil (1,75%)</option>
            <option value="MENENGAH">SBU Menengah (2,65%)</option>
            <option value="BESAR">SBU Besar (2,65%)</option>
            <option value="NON_SBU">Non-SBU (4%)</option>
          </select>
          <button type="submit" disabled={form.processing} className="sm:col-span-2 lg:col-span-4 py-2 theme-btn-primary">
            Tambah Vendor Baru
          </button>
        </form>

        <div className="theme-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="bg-[var(--surface-low)] border-b border-[var(--outline-var)] uppercase text-[11px] text-[var(--on-surface-var)]">
                <tr><th className="p-3">Kode</th><th className="p-3">Nama Vendor</th><th className="p-3">NPWP</th><th className="p-3">Status PKP</th><th className="p-3">SBU</th><th className="p-3">KYC</th></tr>
              </thead>
              <tbody className="divide-y divide-[var(--outline-var)]">
                {vendors.map((v) => (
                  <tr key={v.id} className="hover:bg-[var(--surface-low)]">
                    <td className="p-3 font-mono-code font-semibold">{v.code}</td>
                    <td className="p-3 font-semibold">{v.name}</td>
                    <td className="p-3 font-mono-code">{v.npwp || '-'}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 font-semibold ${v.is_pkp ? 'bg-[var(--success-bg)] text-[var(--success)]' : 'bg-[var(--warning-bg)] text-[var(--warning)]'}`} style={{ borderRadius: 'var(--radius-ctl)' }}>
                        {v.is_pkp ? 'PKP' : 'Non-PKP'}
                      </span>
                    </td>
                    <td className="p-3 font-mono-code">{v.sbu_type}</td>
                    <td className="p-3">{v.kyc_status}</td>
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
