<?php

namespace Database\Seeders;

use App\Models\Approval;
use App\Models\AuditLog;
use App\Models\CashAdvance;
use App\Models\CatalogItem;
use App\Models\ClientPayment;
use App\Models\DailyLog;
use App\Models\GoodsReceipt;
use App\Models\Overhead;
use App\Models\PolicySetting;
use App\Models\Project;
use App\Models\PurchaseOrder;
use App\Models\User;
use App\Models\Vendor;
use App\Models\VendorInvoice;
use App\Services\TaxService;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $policy = PolicySetting::current();
        $tax = app(TaxService::class);

        // 1. RBAC Demo Accounts (Password: password)
        $users = [
            ['name' => 'Rizky Pratama', 'email' => 'admin@procureflow.id', 'role' => 'ADMIN', 'title' => 'System Admin', 'initials' => 'RP', 'preferred_theme' => 'emerald'],
            ['name' => 'Hendra Wijaya', 'email' => 'direktur@procureflow.id', 'role' => 'DIRECTOR', 'title' => 'Direktur Utama', 'initials' => 'HW', 'preferred_theme' => 'apex'],
            ['name' => 'Maya Lin', 'email' => 'finance@procureflow.id', 'role' => 'FINANCE', 'title' => 'Finance Controller', 'initials' => 'ML', 'preferred_theme' => 'apex'],
            ['name' => 'Budi Santoso', 'email' => 'pm@procureflow.id', 'role' => 'PM', 'title' => 'Project Manager', 'initials' => 'BS', 'preferred_theme' => 'emerald'],
            ['name' => 'Andi Kurniawan', 'email' => 'lapangan@procureflow.id', 'role' => 'FIELD_OPS', 'title' => 'Supervisor Lapangan', 'initials' => 'AK', 'preferred_theme' => 'emerald'],
            ['name' => 'Siti Rahma (Vendor)', 'email' => 'vendor@bangunjaya.id', 'role' => 'VENDOR', 'title' => 'Admin Vendor', 'initials' => 'SR', 'preferred_theme' => 'editorial'],
            ['name' => 'Dina Marlina (Klien)', 'email' => 'klien@sinarindustri.id', 'role' => 'CLIENT', 'title' => 'Klien Proyek', 'initials' => 'DM', 'preferred_theme' => 'editorial'],
        ];
        foreach ($users as $u) {
            User::firstOrCreate(['email' => $u['email']], array_merge($u, ['password' => Hash::make('password')]));
        }
        $pmUser = User::where('role', 'PM')->first();
        $fieldUser = User::where('role', 'FIELD_OPS')->first();

        // 2. Vendors (PKP & Non-PKP + SBU)
        $v1 = Vendor::firstOrCreate(['code' => 'VND-001'], [
            'name' => 'PT Bangun Jaya Perkasa', 'category' => 'Material & Besi', 'npwp' => '01.234.567.8-412.000',
            'is_pkp' => true, 'sbu_type' => 'BESAR', 'kyc_status' => 'VERIFIED', 'phone' => '6281234567890',
            'address' => 'Jl. Soekarno Hatta No. 120, Bandung', 'payment_terms_days' => 30,
        ]);
        $v2 = Vendor::firstOrCreate(['code' => 'VND-002'], [
            'name' => 'CV Karya Teknik Mandiri', 'category' => 'Jasa Subkon MEP', 'npwp' => '02.345.678.9-424.000',
            'is_pkp' => true, 'sbu_type' => 'KECIL', 'kyc_status' => 'VERIFIED', 'phone' => '6281298765432',
            'address' => 'Kawasan Industri Jababeka Blok C, Bekasi', 'payment_terms_days' => 14,
        ]);
        $v3 = Vendor::firstOrCreate(['code' => 'VND-003'], [
            'name' => 'Mandor Asep & Tim', 'category' => 'Labour / Tukang', 'npwp' => '32.730.112.2-441.000',
            'is_pkp' => false, 'sbu_type' => 'NON_SBU', 'kyc_status' => 'VERIFIED', 'phone' => '6281377889900',
            'address' => 'Jl. Kopo Sayati No. 45, Bandung', 'payment_terms_days' => 7,
        ]);
        $v4 = Vendor::firstOrCreate(['code' => 'VND-004'], [
            'name' => 'UD Sumber Pipa Nusantara', 'category' => 'Material Pipa', 'npwp' => '03.456.789.0-429.000',
            'is_pkp' => false, 'sbu_type' => 'NON_SBU', 'kyc_status' => 'PENDING', 'phone' => '6281511223344',
            'address' => 'Jl. Raya Bogor KM 28, Depok', 'payment_terms_days' => 14,
        ]);

        // 3. Catalog Items
        $catData = [
            ['sku' => 'MAT-BESI-12', 'name' => 'Besi Beton Ulir D12 (12m)', 'item_type' => 'MATERIAL', 'uom' => 'batang', 'standard_price' => 118000, 'default_vat_code' => 'PPN11', 'default_wht_code' => 'NONE', 'vendor_id' => $v1->id],
            ['sku' => 'MAT-PIPA-4IN', 'name' => 'Pipa Galvanis 4 inch SCH40', 'item_type' => 'MATERIAL', 'uom' => 'batang', 'standard_price' => 845000, 'default_vat_code' => 'PPN11', 'default_wht_code' => 'NONE', 'vendor_id' => $v1->id],
            ['sku' => 'SRV-LAS-PIPA', 'name' => 'Jasa Penyambungan & Uji Tekan Pipa', 'item_type' => 'SERVICE', 'uom' => 'titik', 'standard_price' => 450000, 'default_vat_code' => 'PPN11', 'default_wht_code' => 'PPH42_KECIL', 'vendor_id' => $v2->id],
            ['sku' => 'SRV-INST-LIST', 'name' => 'Jasa Instalasi Panel Listrik', 'item_type' => 'SERVICE', 'uom' => 'lot', 'standard_price' => 18500000, 'default_vat_code' => 'PPN11', 'default_wht_code' => 'PPH23', 'vendor_id' => $v2->id],
            ['sku' => 'LAB-TUKANG', 'name' => 'Upah Tukang Harian Terampil', 'item_type' => 'LABOR', 'uom' => 'HOK', 'standard_price' => 220000, 'default_vat_code' => 'NONE', 'default_wht_code' => 'PPH21_TER', 'vendor_id' => $v3->id],
            ['sku' => 'LAB-BORONGAN', 'name' => 'Upah Borongan Pasang Plafon', 'item_type' => 'LABOR', 'uom' => 'm2', 'standard_price' => 95000, 'default_vat_code' => 'NONE', 'default_wht_code' => 'PPH21', 'vendor_id' => $v3->id],
        ];
        foreach ($catData as $c) {
            CatalogItem::firstOrCreate(['sku' => $c['sku']], $c);
        }

        // 4. Projects (Client PO Masuk)
        $p1 = Project::firstOrCreate(['code' => 'PRJ-2026-01'], [
            'client_name' => 'PT Sinar Industri Mandiri',
            'project_name' => 'Renovasi Gudang Utama Blok B',
            'client_po_number' => 'CPO/SIM/2026/088',
            'contract_value' => 850_000_000,
            'rab_limit' => 650_000_000,
            'target_margin_pct' => 23.5,
            'start_date' => '2026-12-02',
            'end_date' => '2027-02-28',
            'status' => 'ACTIVE',
        ]);
        $p2 = Project::firstOrCreate(['code' => 'PRJ-2026-02'], [
            'client_name' => 'RS Medika Sejahtera',
            'project_name' => 'Instalasi Pipa Gas & Utilitas Lt. 3',
            'client_po_number' => 'CPO/RMS/2026/114',
            'contract_value' => 420_000_000,
            'rab_limit' => 315_000_000,
            'target_margin_pct' => 25.0,
            'start_date' => '2026-12-06',
            'end_date' => '2027-01-31',
            'status' => 'ACTIVE',
        ]);

        // 5. Client Termin Payments
        ClientPayment::firstOrCreate(['receipt_number' => 'TRM-2026-001'], [
            'project_id' => $p1->id, 'tx_date' => '2026-12-08', 'termin_label' => 'DP 30% Renovasi Gudang', 'amount' => 255_000_000, 'created_by' => $pmUser?->id,
        ]);
        ClientPayment::firstOrCreate(['receipt_number' => 'TRM-2026-002'], [
            'project_id' => $p2->id, 'tx_date' => '2026-12-10', 'termin_label' => 'DP 40% Instalasi Pipa Gas', 'amount' => 168_000_000, 'created_by' => $pmUser?->id,
        ]);

        // 6. Purchase Orders (with exact TaxService computation)
        $createSeedPo = function (array $meta, array $items, Vendor $vendor, Project $project) use ($tax, $policy, $pmUser): PurchaseOrder {
            $existing = PurchaseOrder::where('po_number', $meta['po_number'])->first();
            if ($existing) {
                return $existing;
            }
            $calc = $tax->calculatePo($items, $vendor, $policy);
            $po = PurchaseOrder::create(array_merge($meta, [
                'verification_code' => strtoupper(substr(hash('sha256', $meta['po_number'].'|PROCUREFLOW'), 0, 12)),
                'project_id' => $project->id,
                'vendor_id' => $vendor->id,
                'po_type' => $calc['po_type'],
                'subtotal_material' => $calc['subtotal_material'],
                'subtotal_service' => $calc['subtotal_service'],
                'subtotal_labor' => $calc['subtotal_labor'],
                'dpp_total' => $calc['dpp_total'],
                'dpp_nilai_lain' => $calc['dpp_nilai_lain'],
                'vat_total' => $calc['vat_total'],
                'wht_total' => $calc['wht_total'],
                'materai_amount' => $calc['materai_amount'],
                'retention_amount' => $calc['retention_amount'],
                'grand_total' => $calc['grand_total'],
                'created_by' => $pmUser?->id,
            ]));
            foreach ($calc['items'] as $ci) {
                $po->items()->create($ci);
            }

            return $po;
        };

        $po1 = $createSeedPo([
            'po_number' => 'PO-2026-0412', 'doc_kind' => 'PO', 'status' => 'ISSUED', 'issue_date' => '2026-12-10', 'due_date' => '2027-01-09',
            'qc_status' => 'PASSED', 'bast1_approved' => true, 'notes' => 'Pengiriman bertahap ke pintu barat gudang.',
        ], [
            ['item_type' => 'MATERIAL', 'description' => 'Besi Beton Ulir D12 (12m)', 'qty' => 800, 'uom' => 'batang', 'unit_price' => 118000, 'vat_code' => 'PPN11', 'wht_code' => 'NONE', 'received_qty' => 800],
            ['item_type' => 'MATERIAL', 'description' => 'Pipa Galvanis 4 inch SCH40', 'qty' => 120, 'uom' => 'batang', 'unit_price' => 845000, 'vat_code' => 'PPN11', 'wht_code' => 'NONE', 'received_qty' => 80],
        ], $v1, $p1);

        $po2 = $createSeedPo([
            'po_number' => 'PO-2026-0415', 'doc_kind' => 'PO', 'status' => 'ISSUED', 'issue_date' => '2026-12-14', 'due_date' => '2026-12-28',
            'qc_status' => 'PASSED', 'bast1_approved' => true, 'notes' => 'Termasuk uji tekan dan sertifikat kelaikan.',
        ], [
            ['item_type' => 'SERVICE', 'description' => 'Jasa Penyambungan & Uji Tekan Pipa', 'qty' => 140, 'uom' => 'titik', 'unit_price' => 450000, 'vat_code' => 'PPN11', 'wht_code' => 'PPH42_KECIL', 'received_qty' => 140],
        ], $v2, $p2);

        $po3 = $createSeedPo([
            'po_number' => 'PO-2026-0419', 'doc_kind' => 'PO', 'status' => 'ISSUED', 'issue_date' => '2026-12-17', 'due_date' => '2026-12-24',
            'qc_status' => 'PASSED', 'notes' => 'Absensi harian mandor wajib diunggah sebelum bayar.',
        ], [
            ['item_type' => 'LABOR', 'description' => 'Upah Tukang Harian Terampil (Non-PKP)', 'qty' => 40, 'uom' => 'HOK', 'unit_price' => 220000, 'vat_code' => 'NONE', 'wht_code' => 'PPH21_TER', 'received_qty' => 24],
            ['item_type' => 'LABOR', 'description' => 'Upah Mandor Pengawas Borongan', 'qty' => 1, 'uom' => 'lot', 'unit_price' => 12000000, 'vat_code' => 'NONE', 'wht_code' => 'PPH21', 'received_qty' => 1],
        ], $v3, $p1);

        $po4 = $createSeedPo([
            'po_number' => 'PO-2026-0422', 'doc_kind' => 'PO', 'status' => 'PENDING_APPROVAL', 'issue_date' => '2026-12-22', 'due_date' => '2027-01-21',
            'qc_status' => 'PASSED', 'notes' => 'Menunggu otorisasi Direktur Utama.',
        ], [
            ['item_type' => 'SERVICE', 'description' => 'Jasa Instalasi Panel Listrik', 'qty' => 2, 'uom' => 'lot', 'unit_price' => 18500000, 'vat_code' => 'PPN11', 'wht_code' => 'PPH23', 'received_qty' => 0],
        ], $v2, $p2);

        // 7. Approvals
        Approval::firstOrCreate(['doc_ref' => 'PO-2026-0422'], [
            'doc_type' => 'PO', 'purchase_order_id' => $po4->id, 'project_id' => $p2->id,
            'title' => 'PO Jasa Instalasi Panel Listrik: CV Karya Teknik Mandiri',
            'amount' => $po4->grand_total, 'tier' => 'Tier 2 · Direktur', 'sla_label' => '4 jam tersisa',
            'sla_urgent' => true, 'rab_impact_pct' => 11.7, 'rab_safe' => true, 'status' => 'PENDING',
        ]);
        Approval::firstOrCreate(['doc_ref' => 'ADD-RAB-009'], [
            'doc_type' => 'ADDENDUM_RAB', 'project_id' => $p1->id,
            'title' => 'Addendum Pagu Besi Tambahan Gudang Blok B',
            'amount' => 45_000_000, 'tier' => 'Tier 2 · Direktur', 'sla_label' => '18 jam tersisa',
            'sla_urgent' => false, 'rab_impact_pct' => 6.9, 'rab_safe' => true, 'status' => 'PENDING',
        ]);

        // 8. GRN, BAST, Daily Logs, Overhead, Kasbon, Invoices
        GoodsReceipt::firstOrCreate(['receipt_number' => 'GRN-2026-091'], [
            'receipt_type' => 'GRN', 'purchase_order_id' => $po1->id, 'received_date' => '2026-12-16',
            'received_by' => $fieldUser?->id, 'qty_summary' => '800 batang besi + 80 batang pipa diterima baik',
        ]);
        GoodsReceipt::firstOrCreate(['receipt_number' => 'BAST1-2026-034'], [
            'receipt_type' => 'BAST1', 'purchase_order_id' => $po2->id, 'received_date' => '2026-12-20',
            'received_by' => $pmUser?->id, 'qty_summary' => 'Uji tekan 140 titik lolos QC 100%',
        ]);

        DailyLog::firstOrCreate(['purchase_order_id' => $po3->id, 'log_date' => '2026-12-20'], [
            'worker_name' => 'Tim Mandor Asep', 'worker_count' => 8, 'hours_worked' => 8,
            'output_note' => 'Pemasangan rangka plafon area timur selesai 60%', 'recorded_by' => $fieldUser?->id,
        ]);

        Overhead::firstOrCreate(['code' => 'OVH-2026-001'], [
            'project_id' => $p1->id, 'tx_date' => '2026-12-15', 'category' => 'Sewa Alat',
            'description' => 'Sewa scaffolding & mobilisasi truk 1 minggu', 'amount' => 14_500_000, 'is_paid' => true, 'created_by' => $pmUser?->id,
        ]);
        CashAdvance::firstOrCreate(['num' => 'KSB-2026-011'], [
            'project_id' => $p1->id, 'tx_date' => '2026-12-18', 'category' => 'BBM',
            'merchant' => 'SPBU Pertamina 34.402', 'description' => 'BBM operasional pikap & genset lapangan', 'amount' => 1_850_000, 'status' => 'APPROVED', 'created_by' => $fieldUser?->id,
        ]);

        VendorInvoice::firstOrCreate(['inv_number' => 'INV-BJP-2026-01'], [
            'purchase_order_id' => $po1->id, 'project_id' => $p1->id, 'vendor_id' => $v1->id,
            'inv_date' => '2026-12-19', 'due_date' => '2027-01-18', 'amount' => 104_784_000, 'retention_deducted' => 0, 'net_payable' => 104_784_000,
            'match_status' => 'MATCHED', 'payment_status' => 'PAID', 'paid_at' => now(), 'nsfp_number' => '010.004-26.00000001',
        ]);
        VendorInvoice::firstOrCreate(['inv_number' => 'INV-KTM-2026-01'], [
            'purchase_order_id' => $po2->id, 'project_id' => $p2->id, 'vendor_id' => $v2->id,
            'inv_date' => '2026-12-21', 'due_date' => '2027-01-04', 'amount' => $po2->grand_total, 'retention_deducted' => $po2->retention_amount,
            'net_payable' => $po2->grand_total, 'match_status' => 'MATCHED', 'payment_status' => 'UNPAID', 'nsfp_number' => '010.004-26.00000002',
        ]);

        AuditLog::firstOrCreate(['action' => 'SEED_INIT'], [
            'entity_type' => 'System', 'entity_id' => 'v2.0', 'description' => 'Data simulasi awal ProcureFlow PO v2.0 (Laravel + PostgreSQL) dimuat.',
        ]);
    }
}
