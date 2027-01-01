export function rp(value: number | null | undefined): string {
  if (value === null || value === undefined) return 'Disembunyikan (RBAC)';
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(Math.round(value));
  return `${sign}Rp\u00A0${abs.toLocaleString('id-ID')}`;
}

export function rpCompact(value: number | null | undefined): { prefix: string; main: string; full: string } {
  if (value === null || value === undefined) {
    return { prefix: '', main: 'Tersembunyi', full: 'Disembunyikan oleh RBAC' };
  }
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(Math.round(value));
  const full = rp(value);
  if (abs >= 1_000_000_000) {
    return { prefix: `${sign}Rp`, main: `${(abs / 1_000_000_000).toFixed(2).replace('.', ',')} M`, full };
  }
  if (abs >= 100_000_000) {
    return { prefix: `${sign}Rp`, main: `${(abs / 1_000_000).toFixed(1).replace('.', ',')} jt`, full };
  }
  return { prefix: `${sign}Rp`, main: abs.toLocaleString('id-ID'), full };
}

export function fmtDate(iso?: string | null): string {
  if (!iso) return '-';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function pph21TerRate(dailyWage: number): number {
  if (dailyWage <= 450_000) return 0;
  if (dailyWage <= 2_500_000) return 0.5;
  return 2.5;
}

export function calcDraftTax(
  items: Array<{ item_type: string; qty: number; unit_price: number; vat_code: string; wht_code: string }>,
  isPkp: boolean,
  retentionEnabled: boolean
) {
  let subMat = 0, subSrv = 0, subLab = 0, dppVat11 = 0, vat = 0, wht = 0;
  for (const it of items) {
    const base = Math.round((Number(it.qty) || 0) * (Number(it.unit_price) || 0));
    if (it.item_type === 'MATERIAL') subMat += base;
    else if (it.item_type === 'SERVICE') subSrv += base;
    else subLab += base;

    const vRate = isPkp ? (it.vat_code === 'PPN11' ? 11 : it.vat_code === 'PPN12' ? 12 : 0) : 0;
    if (vRate === 11) dppVat11 += base;
    vat += Math.round(base * (vRate / 100));

    let wRate = 0;
    if (it.wht_code === 'PPH21_TER') wRate = pph21TerRate(Number(it.unit_price) || 0);
    else if (it.wht_code === 'PPH21') wRate = 2.5;
    else if (it.wht_code === 'PPH23') wRate = 2.0;
    else if (it.wht_code === 'PPH42_KECIL') wRate = 1.75;
    else if (it.wht_code === 'PPH42_MENENGAH' || it.wht_code === 'PPH42_BESAR') wRate = 2.65;
    else if (it.wht_code === 'PPH42_NONSBU') wRate = 4.0;
    wht += Math.round(base * (wRate / 100));
  }
  const dpp = subMat + subSrv + subLab;
  const dppNilaiLain = Math.round(dppVat11 * (11 / 12));
  const materai = dpp + vat > 5_000_000 ? 10_000 : 0;
  const retention = retentionEnabled && subSrv + subLab > 0 ? Math.round(dpp * 0.05) : 0;
  const grandTotal = dpp + vat - wht + materai - retention;
  return { subMat, subSrv, subLab, dpp, dppNilaiLain, vat, wht, materai, retention, grandTotal };
}
