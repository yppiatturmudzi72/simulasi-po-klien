import { Head } from '@inertiajs/react';
import AppShell from '@/Layouts/AppShell';
import { rp } from '@/lib/format';

interface Item {
  id: number;
  sku: string;
  name: string;
  item_type: string;
  uom: string;
  standard_price: number;
  default_vat_code: string;
  default_wht_code: string;
  vendor?: { name: string } | null;
}

export default function Catalog({ items }: { items: Item[] }) {
  return (
    <AppShell title="Katalog Item, Jasa & Labour">
      <Head title="Katalog Item" />
      <div className="theme-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="bg-[var(--surface-low)] border-b border-[var(--outline-var)] uppercase text-[11px] text-[var(--on-surface-var)]">
              <tr><th className="p-3">SKU</th><th className="p-3">Nama Item</th><th className="p-3">Kategori</th><th className="p-3">Satuan</th><th className="p-3 text-right">Harga Standar</th><th className="p-3">Pajak Default</th></tr>
            </thead>
            <tbody className="divide-y divide-[var(--outline-var)]">
              {items.map((it) => (
                <tr key={it.id} className="hover:bg-[var(--surface-low)]">
                  <td className="p-3 font-mono-code font-semibold">{it.sku}</td>
                  <td className="p-3 font-semibold">{it.name}</td>
                  <td className="p-3 font-mono-code">{it.item_type}</td>
                  <td className="p-3">{it.uom}</td>
                  <td className="p-3 text-right font-mono-code">{rp(it.standard_price)}</td>
                  <td className="p-3 font-mono-code">{it.default_vat_code} · {it.default_wht_code}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
