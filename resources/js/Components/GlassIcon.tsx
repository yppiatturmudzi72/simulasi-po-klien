import { useId } from 'react';

export type GlassIconName = 'po-incoming' | 'rab-budget' | 'pr-requisition' | 'po-order' | 'approval-sign' | 'item-material' | 'item-service' | 'item-labour' | 'field-grn' | 'overhead-kasbon' | 'cash-bank' | 'profit-loss' | 'ledger-balance' | 'tax-efaktur' | 'vendor-catalog' | 'rbac-accounts' | 'policy-engine' | 'whatsapp-portal';

interface GlassIconDef {
  id: string;
  name: string;
  entity: string;
  cat: string;
  catLabel: string;
  palette: [string, string, string];
  back: string;
  glass: string;
  clip: string;
  glyphs: string;
  badge?: string;
}

const ICONS: GlassIconDef[] = [
      {
        id: 'po-incoming', name: 'PO Masuk / Penawaran', entity: 'ClientPO / Quotation',
        cat: 'procurement', catLabel: 'Procurement', palette: ['#10B981', '#059669', '#005D42'],
        back: '<rect x="18" y="8" width="34" height="36" rx="10" transform="rotate(8 35 26)" fill="{bg}"/>',
        glass: '<rect x="10" y="20" width="42" height="34" rx="10" fill="{glass}" stroke="{edge}" stroke-width="1.4"/>',
        clip: '<rect x="10" y="20" width="42" height="34" rx="10"/>',
        glyphs: '<path d="M10 38H22.5L25.5 43H36.5L39.5 38H52" stroke="#FFFFFF" stroke-opacity="0.92" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M31 15V31M31 31L25.5 25.5M31 31L36.5 25.5" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/><circle cx="19" cy="28" r="2" fill="#FFFFFF" fill-opacity="0.75"/><circle cx="43" cy="28" r="2" fill="#FFFFFF" fill-opacity="0.75"/>'
      },
      {
        id: 'rab-budget', name: 'RAB & Anggaran', entity: 'BudgetPlan / RAB',
        cat: 'procurement', catLabel: 'Procurement', palette: ['#34D399', '#059669', '#064E3B'],
        back: '<circle cx="42" cy="22" r="16" fill="{bg}"/><rect x="16" y="10" width="24" height="24" rx="7" fill="{bg}" opacity="0.55"/>',
        glass: '<rect x="10" y="16" width="42" height="38" rx="10" fill="{glass}" stroke="{edge}" stroke-width="1.4"/>',
        clip: '<rect x="10" y="16" width="42" height="38" rx="10"/>',
        glyphs: '<rect x="17" y="23" width="28" height="7" rx="3" fill="#FFFFFF" fill-opacity="0.88"/><rect x="17" y="34" width="12" height="5" rx="2" fill="#FFFFFF" fill-opacity="0.72"/><rect x="17" y="42" width="12" height="5" rx="2" fill="#FFFFFF" fill-opacity="0.55"/><circle cx="38" cy="40.5" r="7" fill="{bg}" stroke="#FFFFFF" stroke-width="1.8"/><path d="M38 37V40.5L40.5 42" stroke="#FFFFFF" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'
      },
      {
        id: 'pr-requisition', name: 'Purchase Request (PR)', entity: 'PurchaseRequest',
        cat: 'procurement', catLabel: 'Procurement', palette: ['#34D399', '#059669', '#065F46'],
        back: '<rect x="20" y="8" width="32" height="40" rx="9" transform="rotate(6 36 28)" fill="{bg}"/>',
        glass: '<rect x="12" y="14" width="38" height="42" rx="10" fill="{glass}" stroke="{edge}" stroke-width="1.4"/>',
        clip: '<rect x="12" y="14" width="38" height="42" rx="10"/>',
        glyphs: '<rect x="23" y="10" width="16" height="8" rx="4" fill="{bg}" stroke="#FFFFFF" stroke-width="1.5"/><path d="M20 27L22.5 29.5L27 25" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><line x1="31" y1="27.5" x2="42" y2="27.5" stroke="#FFFFFF" stroke-opacity="0.92" stroke-width="2.2" stroke-linecap="round"/><path d="M20 36L22.5 38.5L27 34" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><line x1="31" y1="36.5" x2="42" y2="36.5" stroke="#FFFFFF" stroke-opacity="0.92" stroke-width="2.2" stroke-linecap="round"/><line x1="20" y1="45.5" x2="36" y2="45.5" stroke="#FFFFFF" stroke-opacity="0.65" stroke-width="2.2" stroke-linecap="round"/>'
      },
      {
        id: 'po-order', name: 'Purchase Order / Sub-PO', entity: 'PurchaseOrder / SplitPO',
        cat: 'procurement', catLabel: 'Procurement', palette: ['#10B981', '#005D42', '#022C22'],
        back: '<rect x="22" y="8" width="30" height="38" rx="9" transform="rotate(9 37 27)" fill="{bg}"/>',
        glass: '<rect x="11" y="14" width="38" height="42" rx="10" fill="{glass}" stroke="{edge}" stroke-width="1.4"/>',
        clip: '<rect x="11" y="14" width="38" height="42" rx="10"/>',
        glyphs: '<rect x="18" y="21" width="14" height="6" rx="3" fill="{bg}" stroke="#FFFFFF" stroke-opacity="0.85" stroke-width="1.2"/><line x1="18" y1="33" x2="41" y2="33" stroke="#FFFFFF" stroke-opacity="0.92" stroke-width="2.2" stroke-linecap="round"/><line x1="18" y1="40" x2="34" y2="40" stroke="#FFFFFF" stroke-opacity="0.78" stroke-width="2.2" stroke-linecap="round"/><line x1="18" y1="47" x2="28" y2="47" stroke="#FFFFFF" stroke-opacity="0.62" stroke-width="2.2" stroke-linecap="round"/>',
        badge: '<g><circle cx="46" cy="46" r="10" fill="{bg}" stroke="#FFFFFF" stroke-width="1.8"/><path d="M42.5 46L45 48.5L50 43.5" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>'
      },
      {
        id: 'approval-sign', name: 'Persetujuan & Approval', entity: 'ApprovalWorkflow',
        cat: 'procurement', catLabel: 'Procurement', palette: ['#2DD4BF', '#0D9488', '#115E59'],
        back: '<circle cx="38" cy="24" r="17" fill="{bg}"/>',
        glass: '<path d="M31 11L49 17.5V31.5C49 42.5 41.4 50.8 31 54.5C20.6 50.8 13 42.5 13 31.5V17.5L31 11Z" fill="{glass}" stroke="{edge}" stroke-width="1.4" stroke-linejoin="round"/>',
        clip: '<path d="M31 11L49 17.5V31.5C49 42.5 41.4 50.8 31 54.5C20.6 50.8 13 42.5 13 31.5V17.5L31 11Z"/>',
        glyphs: '<circle cx="31" cy="32" r="10.5" fill="{bg}" fill-opacity="0.82" stroke="#FFFFFF" stroke-opacity="0.85" stroke-width="1.4"/><path d="M26.5 32.2L29.6 35.3L36 28.8" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>'
      },
      {
        id: 'item-material', name: 'Material & Stok', entity: 'ItemType: MATERIAL',
        cat: 'operations', catLabel: 'Operasional', palette: ['#FBBF24', '#D97706', '#92400E'],
        back: '<path d="M36 8L54 18V38L36 48L18 38V18L36 8Z" fill="{bg}"/>',
        glass: '<path d="M29 15L49 25V45L29 55L9 45V25L29 15Z" fill="{glass}" stroke="{edge}" stroke-width="1.4" stroke-linejoin="round"/>',
        clip: '<path d="M29 15L49 25V45L29 55L9 45V25L29 15Z"/>',
        glyphs: '<path d="M9.8 25.4L29 35L48.2 25.4" stroke="#FFFFFF" stroke-opacity="0.92" stroke-width="2" stroke-linejoin="round"/><line x1="29" y1="35" x2="29" y2="54.2" stroke="#FFFFFF" stroke-opacity="0.9" stroke-width="2"/><path d="M19.5 20.2L38.5 29.8" stroke="#FFFFFF" stroke-opacity="0.78" stroke-width="2" stroke-linecap="round"/>'
      },
      {
        id: 'item-service', name: 'Jasa / Service (MEP)', entity: 'ItemType: SERVICE',
        cat: 'operations', catLabel: 'Operasional', palette: ['#2DD4BF', '#0D9488', '#115E59'],
        back: '<circle cx="40" cy="24" r="16" fill="{bg}"/><rect x="14" y="34" width="22" height="18" rx="6" fill="{bg}" opacity="0.65"/>',
        glass: '<rect x="10" y="14" width="42" height="40" rx="12" fill="{glass}" stroke="{edge}" stroke-width="1.4"/>',
        clip: '<rect x="10" y="14" width="42" height="40" rx="12"/>',
        glyphs: '<path d="M36.5 22.5C34.2 20.8 30.8 21.1 28.8 23.1C27.2 24.7 26.8 27.1 27.7 29.2L20.5 36.4C19.3 37.6 19.3 39.5 20.5 40.7L21.3 41.5C22.5 42.7 24.4 42.7 25.6 41.5L32.8 34.3C34.9 35.2 37.3 34.8 38.9 33.2C40.9 31.2 41.2 27.8 39.5 25.5L36.2 28.8L33.2 25.8L36.5 22.5Z" fill="#FFFFFF" fill-opacity="0.92"/><circle cx="23" cy="39" r="1.4" fill="{c2}"/>'
      },
      {
        id: 'item-labour', name: 'Labour / Tenaga Kerja', entity: 'ItemType: LABOR',
        cat: 'operations', catLabel: 'Operasional', palette: ['#FB923C', '#EA580C', '#9A3412'],
        back: '<circle cx="38" cy="20" r="13" fill="{bg}"/><rect x="18" y="32" width="34" height="20" rx="10" fill="{bg}" opacity="0.88"/>',
        glass: '<rect x="10" y="15" width="42" height="40" rx="12" fill="{glass}" stroke="{edge}" stroke-width="1.4"/>',
        clip: '<rect x="10" y="15" width="42" height="40" rx="12"/>',
        glyphs: '<path d="M23 28C23 23.6 26.6 20 31 20C35.4 20 39 23.6 39 28H23Z" fill="#FFFFFF" fill-opacity="0.95"/><rect x="20.5" y="27.5" width="21" height="3.2" rx="1.6" fill="#FFFFFF"/><line x1="31" y1="20" x2="31" y2="27.5" stroke="{c2}" stroke-width="1.8" stroke-linecap="round"/><path d="M19 46C19 40.5 24.4 36.5 31 36.5C37.6 36.5 43 40.5 43 46" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/><circle cx="31" cy="33" r="3" fill="#FFFFFF" fill-opacity="0.85"/>'
      },
      {
        id: 'field-grn', name: 'GRN, QC & BAST Lapangan', entity: 'GoodsReceiptNote / BAST',
        cat: 'operations', catLabel: 'Operasional', palette: ['#22C55E', '#15803D', '#14532D'],
        back: '<rect x="20" y="10" width="34" height="32" rx="9" fill="{bg}"/>',
        glass: '<rect x="9" y="18" width="44" height="34" rx="10" fill="{glass}" stroke="{edge}" stroke-width="1.4"/>',
        clip: '<rect x="9" y="18" width="44" height="34" rx="10"/>',
        glyphs: '<rect x="15" y="25" width="20" height="15" rx="3" fill="#FFFFFF" fill-opacity="0.88"/><path d="M35 29H43L47 34.5V40H35V29Z" fill="#FFFFFF" fill-opacity="0.72"/><circle cx="22" cy="43" r="3.4" fill="{bg}" stroke="#FFFFFF" stroke-width="1.6"/><circle cx="41" cy="43" r="3.4" fill="{bg}" stroke="#FFFFFF" stroke-width="1.6"/><path d="M21 32.5L23.5 35L29 29.5" stroke="{c2}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
      },
      {
        id: 'overhead-kasbon', name: 'Overhead & Kasbon', entity: 'OverheadExpense',
        cat: 'operations', catLabel: 'Operasional', palette: ['#F59E0B', '#B45309', '#78350F'],
        back: '<circle cx="44" cy="22" r="14" fill="{bg}"/><rect x="18" y="8" width="26" height="34" rx="7" fill="{bg}" opacity="0.72"/>',
        glass: '<path d="M13 15C13 12.8 14.8 11 17 11H43C45.2 11 47 12.8 47 15V52L42.5 48.5L38 52L33.5 48.5L29 52L24.5 48.5L20 52L15.5 48.5L13 51V15Z" fill="{glass}" stroke="{edge}" stroke-width="1.4" stroke-linejoin="round"/>',
        clip: '<path d="M13 15C13 12.8 14.8 11 17 11H43C45.2 11 47 12.8 47 15V52L42.5 48.5L38 52L33.5 48.5L29 52L24.5 48.5L20 52L15.5 48.5L13 51V15Z"/>',
        glyphs: '<line x1="20" y1="22" x2="39" y2="22" stroke="#FFFFFF" stroke-opacity="0.92" stroke-width="2.2" stroke-linecap="round"/><line x1="20" y1="29" x2="33" y2="29" stroke="#FFFFFF" stroke-opacity="0.75" stroke-width="2.2" stroke-linecap="round"/><line x1="20" y1="36" x2="29" y2="36" stroke="#FFFFFF" stroke-opacity="0.65" stroke-width="2.2" stroke-linecap="round"/><circle cx="42" cy="40" r="8.5" fill="{bg}" stroke="#FFFFFF" stroke-width="1.6"/><text x="42" y="43.5" text-anchor="middle" fill="#FFFFFF" font-family="system-ui, sans-serif" font-size="9.5" font-weight="700">Rp</text>'
      },
      {
        id: 'cash-bank', name: 'Buku Kas & Bank', entity: 'CashBankLedger',
        cat: 'finance', catLabel: 'Keuangan', palette: ['#10B981', '#047857', '#064E3B'],
        back: '<rect x="16" y="10" width="38" height="28" rx="9" transform="rotate(-7 35 24)" fill="{bg}"/>',
        glass: '<rect x="9" y="19" width="44" height="34" rx="10" fill="{glass}" stroke="{edge}" stroke-width="1.4"/>',
        clip: '<rect x="9" y="19" width="44" height="34" rx="10"/>',
        glyphs: '<rect x="37" y="30" width="16" height="12" rx="6" fill="{bg}" stroke="#FFFFFF" stroke-width="1.6"/><circle cx="43" cy="36" r="2.2" fill="#FFFFFF"/><line x1="16" y1="28" x2="31" y2="28" stroke="#FFFFFF" stroke-opacity="0.9" stroke-width="2.2" stroke-linecap="round"/><line x1="16" y1="35" x2="27" y2="35" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="2.2" stroke-linecap="round"/><line x1="16" y1="44" x2="33" y2="44" stroke="#FFFFFF" stroke-opacity="0.55" stroke-width="2.2" stroke-linecap="round"/>'
      },
      {
        id: 'profit-loss', name: 'Laba Rugi (P&L)', entity: 'ProfitAndLossReport',
        cat: 'finance', catLabel: 'Keuangan', palette: ['#34D399', '#047857', '#064E3B'],
        back: '<rect x="18" y="8" width="36" height="36" rx="11" transform="rotate(6 36 26)" fill="{bg}"/>',
        glass: '<rect x="10" y="15" width="42" height="39" rx="10" fill="{glass}" stroke="{edge}" stroke-width="1.4"/>',
        clip: '<rect x="10" y="15" width="42" height="39" rx="10"/>',
        glyphs: '<rect x="17" y="36" width="6.5" height="11" rx="2" fill="#FFFFFF" fill-opacity="0.68"/><rect x="27.5" y="30" width="6.5" height="17" rx="2" fill="#FFFFFF" fill-opacity="0.82"/><rect x="38" y="23" width="6.5" height="24" rx="2" fill="#FFFFFF" fill-opacity="0.96"/><path d="M18 31L27 25L33 27.5L43 19.5" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M39 19.5H43V23.5" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>'
      },
      {
        id: 'ledger-balance', name: 'Jurnal Umum & Neraca', entity: 'GeneralLedger / Balance',
        cat: 'finance', catLabel: 'Keuangan', palette: ['#10B981', '#059669', '#064E3B'],
        back: '<circle cx="38" cy="22" r="16" fill="{bg}"/><rect x="14" y="30" width="34" height="20" rx="8" fill="{bg}" opacity="0.6"/>',
        glass: '<rect x="10" y="14" width="42" height="40" rx="10" fill="{glass}" stroke="{edge}" stroke-width="1.4"/>',
        clip: '<rect x="10" y="14" width="42" height="40" rx="10"/>',
        glyphs: '<line x1="31" y1="21" x2="31" y2="46" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/><line x1="23" y1="46" x2="39" y2="46" stroke="#FFFFFF" stroke-width="2.4" stroke-linecap="round"/><line x1="18" y1="26" x2="44" y2="26" stroke="#FFFFFF" stroke-width="2.2" stroke-linecap="round"/><path d="M16 35C16 37.5 18.2 39 20.5 39C22.8 39 25 37.5 25 35L20.5 26L16 35Z" fill="#FFFFFF" fill-opacity="0.88"/><path d="M37 35C37 37.5 39.2 39 41.5 39C43.8 39 46 37.5 46 35L41.5 26L37 35Z" fill="#FFFFFF" fill-opacity="0.88"/><circle cx="31" cy="22" r="2.2" fill="#FFFFFF"/>'
      },
      {
        id: 'tax-efaktur', name: 'e-Faktur DJP & Coretax', entity: 'TaxInvoice / CoretaxXML',
        cat: 'finance', catLabel: 'Pajak DJP', palette: ['#FB7185', '#E11D48', '#881337'],
        back: '<rect x="20" y="8" width="32" height="38" rx="9" transform="rotate(8 36 27)" fill="{bg}"/>',
        glass: '<rect x="10" y="15" width="40" height="40" rx="10" fill="{glass}" stroke="{edge}" stroke-width="1.4"/>',
        clip: '<rect x="10" y="15" width="40" height="40" rx="10"/>',
        glyphs: '<line x1="36" y1="24" x2="22" y2="38" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/><circle cx="23.5" cy="25.5" r="3.2" fill="#FFFFFF"/><circle cx="34.5" cy="36.5" r="3.2" fill="#FFFFFF"/><rect x="16" y="43.5" width="20" height="5.5" rx="2.75" fill="#FFFFFF" fill-opacity="0.82"/>',
        badge: '<g><rect x="35" y="39" width="20" height="14" rx="4.5" fill="{bg}" stroke="#FFFFFF" stroke-width="1.5"/><text x="45" y="48.5" text-anchor="middle" fill="#FFFFFF" font-family="ui-monospace, monospace" font-size="7.5" font-weight="700">DJP</text></g>'
      },
      {
        id: 'vendor-catalog', name: 'Vendor & Katalog SKU', entity: 'VendorKYC / CatalogItem',
        cat: 'governance', catLabel: 'Master Data', palette: ['#2DD4BF', '#0F766E', '#134E4A'],
        back: '<rect x="18" y="9" width="34" height="34" rx="10" transform="rotate(-6 35 26)" fill="{bg}"/>',
        glass: '<rect x="10" y="19" width="42" height="35" rx="10" fill="{glass}" stroke="{edge}" stroke-width="1.4"/>',
        clip: '<rect x="10" y="19" width="42" height="35" rx="10"/>',
        glyphs: '<path d="M13 24C13 20.5 15.5 18 19 18H43C46.5 18 49 20.5 49 24V27.5C49 29.7 47.2 31.5 45 31.5C43.2 31.5 41.7 30.3 41.2 28.7C40.7 30.3 39.2 31.5 37.4 31.5C35.6 31.5 34.1 30.3 33.6 28.7C33.1 30.3 31.6 31.5 29.8 31.5C28 31.5 26.5 30.3 26 28.7C25.5 30.3 24 31.5 22.2 31.5C20.4 31.5 18.9 30.3 18.4 28.7C17.9 30.3 16.4 31.5 14.6 31.5C13.7 31.5 13 30.8 13 29.9V24Z" fill="#FFFFFF" fill-opacity="0.9"/><rect x="25" y="37" width="12" height="17" rx="3" fill="{bg}" fill-opacity="0.88" stroke="#FFFFFF" stroke-width="1.4"/><rect x="15" y="37" width="7" height="8" rx="2" fill="#FFFFFF" fill-opacity="0.65"/><rect x="40" y="37" width="7" height="8" rx="2" fill="#FFFFFF" fill-opacity="0.65"/>'
      },
      {
        id: 'rbac-accounts', name: 'Manajemen Akun & RBAC', entity: 'UserAccount / 6-Role',
        cat: 'governance', catLabel: 'Akses RBAC', palette: ['#94A3B8', '#334155', '#0F172A'],
        back: '<circle cx="40" cy="22" r="15" fill="{bg}"/><rect x="16" y="32" width="32" height="20" rx="10" fill="{bg}" opacity="0.8"/>',
        glass: '<rect x="10" y="14" width="42" height="40" rx="11" fill="{glass}" stroke="{edge}" stroke-width="1.4"/>',
        clip: '<rect x="10" y="14" width="42" height="40" rx="11"/>',
        glyphs: '<circle cx="27" cy="27" r="5.8" fill="#FFFFFF" fill-opacity="0.95"/><path d="M17 44.5C17 39.5 21.5 36 27 36C32.5 36 37 39.5 37 44.5" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round"/>',
        badge: '<g><path d="M45 31L53 34V40.5C53 45.6 49.6 49.5 45 51.2C40.4 49.5 37 45.6 37 40.5V34L45 31Z" fill="{bg}" stroke="#FFFFFF" stroke-width="1.6" stroke-linejoin="round"/><circle cx="45" cy="40.5" r="2.2" fill="#FFFFFF"/></g>'
      },
      {
        id: 'policy-engine', name: 'Policy Engine & Plafon', entity: 'PolicyRules / Threshold',
        cat: 'governance', catLabel: 'Aturan', palette: ['#34D399', '#059669', '#064E3B'],
        back: '<rect x="18" y="8" width="36" height="36" rx="10" transform="rotate(-7 36 26)" fill="{bg}"/>',
        glass: '<rect x="10" y="15" width="42" height="38" rx="10" fill="{glass}" stroke="{edge}" stroke-width="1.4"/>',
        clip: '<rect x="10" y="15" width="42" height="38" rx="10"/>',
        glyphs: '<line x1="18" y1="25" x2="44" y2="25" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="2.2" stroke-linecap="round"/><circle cx="26" cy="25" r="3.8" fill="{bg}" stroke="#FFFFFF" stroke-width="1.8"/><line x1="18" y1="34" x2="44" y2="34" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="2.2" stroke-linecap="round"/><circle cx="38" cy="34" r="3.8" fill="{bg}" stroke="#FFFFFF" stroke-width="1.8"/><line x1="18" y1="43" x2="44" y2="43" stroke="#FFFFFF" stroke-opacity="0.7" stroke-width="2.2" stroke-linecap="round"/><circle cx="29" cy="43" r="3.8" fill="{bg}" stroke="#FFFFFF" stroke-width="1.8"/>'
      },
      {
        id: 'whatsapp-portal', name: 'Portal Klien & Kirim WA', entity: 'ClientPortal / WA Sync',
        cat: 'governance', catLabel: 'Kolaborasi', palette: ['#4ADE80', '#16A34A', '#14532D'],
        back: '<circle cx="39" cy="23" r="16" fill="{bg}"/>',
        glass: '<path d="M12 24C12 17.4 17.4 12 24 12H40C46.6 12 52 17.4 52 24V36C52 42.6 46.6 48 40 48H24L14 54L16.5 45.2C13.7 42.8 12 39.6 12 36V24Z" fill="{glass}" stroke="{edge}" stroke-width="1.4" stroke-linejoin="round"/>',
        clip: '<path d="M12 24C12 17.4 17.4 12 24 12H40C46.6 12 52 17.4 52 24V36C52 42.6 46.6 48 40 48H24L14 54L16.5 45.2C13.7 42.8 12 39.6 12 36V24Z"/>',
        glyphs: '<path d="M23 30.5L40 23.5L35 39L30.5 33.5L23 30.5Z" fill="#FFFFFF" fill-opacity="0.95" stroke="#FFFFFF" stroke-width="1.2" stroke-linejoin="round"/><line x1="30.5" y1="33.5" x2="39.5" y2="24" stroke="{c2}" stroke-width="1.8" stroke-linecap="round"/>'
      }
    ];

const ICON_MAP = Object.fromEntries(ICONS.map((it) => [it.id, it])) as Record<GlassIconName, GlassIconDef>;

export default function GlassIcon({ name, size = 28, className = '' }: { name: GlassIconName; size?: number; className?: string }) {
  const rawId = useId();
  const p = 'gi-' + name + '-' + rawId.replace(/[^a-zA-Z0-9_-]/g, '');
  const it = ICON_MAP[name];
  if (!it) return null;
  const [c1, c2, c3] = it.palette;
  const rep = (s?: string) => (s || '')
    .replaceAll('{bg}', `url(#${p}-bg)`)
    .replaceAll('{glass}', `url(#${p}-glass)`)
    .replaceAll('{edge}', `url(#${p}-edge)`)
    .replaceAll('{c1}', c1)
    .replaceAll('{c2}', c2)
    .replaceAll('{c3}', c3);

  const inner = `
    <defs>
      <linearGradient id="${p}-bg" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="${c1}"/>
        <stop offset="55%" stop-color="${c2}"/>
        <stop offset="100%" stop-color="${c3}"/>
      </linearGradient>
      <linearGradient id="${p}-glass" x1="10" y1="10" x2="54" y2="56" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.72"/>
        <stop offset="45%" stop-color="#FFFFFF" stop-opacity="0.30"/>
        <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.46"/>
      </linearGradient>
      <linearGradient id="${p}-edge" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.96"/>
        <stop offset="42%" stop-color="#FFFFFF" stop-opacity="0.42"/>
        <stop offset="78%" stop-color="${c2}" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0.72"/>
      </linearGradient>
      <linearGradient id="${p}-sheen" x1="12" y1="8" x2="36" y2="38" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.52"/>
        <stop offset="100%" stop-color="#FFFFFF" stop-opacity="0"/>
      </linearGradient>
      <filter id="${p}-frost" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5.5"/></filter>
      <filter id="${p}-shadow" x="-20%" y="-15%" width="140%" height="145%"><feDropShadow dx="0" dy="4" stdDeviation="3.5" flood-color="${c3}" flood-opacity="0.24"/></filter>
      <clipPath id="${p}-clip">${it.clip}</clipPath>
    </defs>
    <g>${rep(it.back)}</g>
    <g filter="url(#${p}-shadow)">
      <g clip-path="url(#${p}-clip)">
        <rect x="0" y="0" width="64" height="64" fill="${c2}" fill-opacity="0.14"/>
        <g filter="url(#${p}-frost)" opacity="0.68">${rep(it.back)}</g>
        <path d="M4 6H44L22 36H4V6Z" fill="url(#${p}-sheen)"/>
      </g>
      ${rep(it.glass)}
    </g>
    <g>${rep(it.glyphs)}</g>
    ${rep(it.badge)}
  `;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      width={size}
      height={size}
      fill="none"
      className={`inline-block shrink-0 ${className}`}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: inner }}
    />
  );
}
