export type ThemeName = 'editorial' | 'apex' | 'emerald' | 'glass';
export type ColorMode = 'light' | 'dark';

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: string;
  title: string;
  initials: string;
  permissions: {
    view_financials: boolean;
    approve: boolean;
    manage_policy: boolean;
    pay_invoice: boolean;
    create_po: boolean;
    receive_goods: boolean;
    is_external: boolean;
  };
}

export interface PolicySetting {
  id: number;
  preset: 'UMKM' | 'KONTRAKTOR' | 'ENTERPRISE';
  company_name?: string;
  company_npwp?: string | null;
  company_address?: string | null;
  company_phone?: string | null;
  company_logo_path?: string | null;
  onboarding_completed?: boolean;
  hard_lock_rab: boolean;
  three_way_match: boolean;
  kyc_sbu_mandatory: boolean;
  retention_enabled: boolean;
  require_pr_before_po: boolean;
  opening_cash: number;
  nsfp_prefix: string;
  conn_coretax: boolean;
  conn_accurate: boolean;
  conn_mekari: boolean;
}

export interface SharedProps {
  auth: { user: AuthUser | null };
  ui: { theme: ThemeName; mode: ColorMode; pendingApprovals: number };
  policy: PolicySetting | null;
  flash: { success: string | null; error: string | null };
  [key: string]: unknown;
}

export interface Vendor {
  id: number;
  code: string;
  name: string;
  category: string;
  npwp: string | null;
  is_pkp: boolean;
  sbu_type: string;
  kyc_status: string;
  phone: string | null;
  payment_terms_days: number;
  purchase_orders_count?: number;
}

export interface Project {
  id: number;
  code: string;
  client_name: string;
  project_name: string;
  client_po_number: string | null;
  contract_value: number;
  rab_limit: number;
  target_margin_pct: number;
  status: string;
  purchase_orders_count?: number;
}

export interface PurchaseOrderItem {
  id?: number;
  item_type: 'MATERIAL' | 'SERVICE' | 'LABOR';
  description: string;
  qty: number;
  uom: string;
  unit_price: number | null;
  vat_code: string;
  wht_code: string;
  line_subtotal?: number | null;
  line_vat?: number | null;
  line_wht?: number | null;
  received_qty?: number;
}

export interface PurchaseOrder {
  id: number;
  po_number: string;
  version?: number;
  revised_from_id?: number | null;
  revision_reason?: string | null;
  doc_kind: 'PR' | 'PO';
  po_type: string;
  project_id: number;
  vendor_id: number;
  status: string;
  issue_date: string;
  dpp_total: number | null;
  dpp_nilai_lain: number | null;
  vat_total: number | null;
  wht_total: number | null;
  materai_amount: number | null;
  retention_amount: number | null;
  grand_total: number | null;
  bast1_approved: boolean;
  bast2_approved: boolean;
  notes?: string | null;
  vendor?: Vendor;
  project?: Project;
  items?: PurchaseOrderItem[];
  receipts?: Array<{
    id: number;
    receipt_number: string;
    receipt_type: string;
    received_date: string;
    qty_summary: string;
    attachment_name?: string | null;
    attachment_path?: string | null;
    attachment_mime?: string | null;
    location_note?: string | null;
  }>;
  daily_logs?: Array<{
    id: number;
    log_date: string;
    worker_name: string;
    worker_count: number;
    hours_worked: number;
    output_note: string;
    attachment_name?: string | null;
    attachment_path?: string | null;
    attachment_mime?: string | null;
  }>;
}

export interface Approval {
  id: number;
  doc_type: string;
  doc_ref: string;
  title: string;
  amount: number;
  tier: string;
  sla_label: string;
  sla_urgent: boolean;
  rab_impact_pct: number;
  rab_safe: boolean;
  status: 'PENDING' | 'APPROVED' | 'REVISION';
  note?: string | null;
  project?: Project | null;
}

export interface FinanceSnapshot {
  opening_cash: number;
  cash_rows: Array<{ date: string; ref: string; project: string; desc: string; cash_in: number; cash_out: number; balance: number }>;
  total_cash_in: number;
  total_cash_out: number;
  ending_cash: number;
  aging_ap: {
    due_0_7: number;
    due_8_30: number;
    overdue: number;
    items: Array<{
      id: number;
      inv_number: string;
      vendor: string;
      phone: string;
      due_date: string;
      days_left: number;
      bucket: 'OVERDUE' | 'DUE_0_7' | 'DUE_8_30';
      amount: number;
    }>;
  };
  pnl: {
    revenue: number;
    hpp_material: number;
    hpp_service: number;
    hpp_labor: number;
    total_hpp: number;
    gross_profit: number;
    overhead: number;
    kasbon: number;
    materai: number;
    net_profit: number;
    gross_margin_pct: number;
    net_margin_pct: number;
  };
  journals: Array<{
    date: string;
    ref: string;
    project: string;
    desc: string;
    lines: Array<{ code: string; account: string; debit: number; credit: number }>;
  }>;
  sum_debit: number;
  sum_credit: number;
  is_journal_balanced: boolean;
  balance_sheet: {
    cash: number;
    receivable: number;
    vat_input: number;
    total_assets: number;
    payable: number;
    tax_payable: number;
    retention_payable: number;
    capital: number;
    retained_earnings: number;
    total_liab_eq: number;
    is_balanced: boolean;
  };
  tax: {
    total_ppn: number;
    total_pph21: number;
    total_pph23: number;
    total_pph_final: number;
    ppn_rows: Array<{ date: string; po_number: string; vendor: string; npwp: string; dpp: number; dpp_nilai_lain: number; vat: number; nsfp: string }>;
    wht_rows: Array<{ date: string; po_number: string; vendor: string; npwp: string; tax_type: string; dpp: number; wht: number }>;
  };
}
