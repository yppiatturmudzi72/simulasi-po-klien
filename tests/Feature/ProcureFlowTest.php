<?php

namespace Tests\Feature;

use App\Models\Approval;
use App\Models\GoodsReceipt;
use App\Models\PolicySetting;
use App\Models\Project;
use App\Models\PurchaseOrder;
use App\Models\ReminderLog;
use App\Models\User;
use App\Models\Vendor;
use App\Services\AccountingService;
use App\Services\TaxService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ProcureFlowTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_landing_and_login_pages_render(): void
    {
        $this->get('/')->assertOk();
        $this->get('/login')->assertOk();
    }

    public function test_tax_service_enforces_pmk131_non_pkp_ter_and_materai(): void
    {
        $tax = app(TaxService::class);
        $policy = PolicySetting::current();

        $pkpVendor = Vendor::where('is_pkp', true)->firstOrFail();
        $nonPkpVendor = Vendor::where('is_pkp', false)->firstOrFail();

        $pkpCalc = $tax->calculatePo([
            ['item_type' => 'MATERIAL', 'description' => 'Besi', 'qty' => 10, 'uom' => 'batang', 'unit_price' => 1_000_000, 'vat_code' => 'PPN11', 'wht_code' => 'NONE'],
        ], $pkpVendor, $policy);

        $this->assertSame(10_000_000, $pkpCalc['dpp_total']);
        $this->assertSame((int) round(10_000_000 * 11 / 12), $pkpCalc['dpp_nilai_lain']);
        $this->assertSame(1_100_000, $pkpCalc['vat_total']);
        $this->assertSame(10_000, $pkpCalc['materai_amount']);

        $nonPkpCalc = $tax->calculatePo([
            ['item_type' => 'LABOR', 'description' => 'Tukang', 'qty' => 1, 'uom' => 'HOK', 'unit_price' => 400_000, 'vat_code' => 'PPN11', 'wht_code' => 'PPH21_TER'],
        ], $nonPkpVendor, $policy);

        $this->assertSame(0, $nonPkpCalc['vat_total']);
        $this->assertSame(0, $nonPkpCalc['wht_total']);
        $this->assertSame(0, $nonPkpCalc['materai_amount']);

        $this->assertSame(0.0, $tax->pph21TerDailyRate(450_000));
        $this->assertSame(0.5, $tax->pph21TerDailyRate(1_000_000));
        $this->assertSame(2.5, $tax->pph21TerDailyRate(3_000_000));
    }

    public function test_accounting_double_entry_and_balance_sheet_balance(): void
    {
        $snap = app(AccountingService::class)->snapshot();

        $this->assertTrue($snap['is_journal_balanced'], "Journal unbalanced: D={$snap['sum_debit']} K={$snap['sum_credit']}");
        $this->assertTrue($snap['balance_sheet']['is_balanced'], "BS unbalanced: A={$snap['balance_sheet']['total_assets']} LE={$snap['balance_sheet']['total_liab_eq']}");
        $this->assertGreaterThan(0, $snap['sum_debit']);
    }

    public function test_all_three_themes_persist_and_all_routes_load(): void
    {
        $admin = User::where('role', 'ADMIN')->firstOrFail();

        foreach (['editorial', 'apex', 'emerald', 'glass'] as $theme) {
            $this->actingAs($admin)->post('/theme', ['theme' => $theme, 'mode' => $theme === 'editorial' ? 'light' : 'dark'])->assertRedirect();
            $this->assertSame($theme, $admin->fresh()->preferred_theme);
            $this->actingAs($admin)->get('/app')->assertOk();
        }

        foreach (['/workspace', '/purchase-orders', '/approvals', '/receiving', '/finance', '/vendors', '/catalog', '/policy'] as $route) {
            $this->actingAs($admin)->get($route)->assertOk();
        }
    }

    public function test_rbac_blocks_field_ops_from_finance_exports(): void
    {
        $field = User::where('role', 'FIELD_OPS')->firstOrFail();
        $finance = User::where('role', 'FINANCE')->firstOrFail();

        $this->actingAs($field)->get('/exports/coretax-xml')->assertForbidden();

        foreach (['coretax-xml', 'efaktur-csv', 'ebupot-csv', 'cashbook-csv', 'accurate-csv', 'mekari-csv'] as $exp) {
            $res = $this->actingAs($finance)->get("/exports/{$exp}")->assertOk();
            if ($exp === 'coretax-xml') {
                $this->assertStringContainsString('PMK-131-2024', $res->getContent());
                $this->assertStringContainsString('<OtherTaxBase>', $res->getContent());
            }
        }
    }

    public function test_po_creation_and_approval_workflow(): void
    {
        $pm = User::where('role', 'PM')->firstOrFail();
        $director = User::where('role', 'DIRECTOR')->firstOrFail();
        $project = Project::firstOrFail();
        $vendor = Vendor::where('is_pkp', true)->where('kyc_status', 'VERIFIED')->firstOrFail();

        $this->actingAs($pm)->post('/purchase-orders', [
            'doc_kind' => 'PO',
            'project_id' => $project->id,
            'vendor_id' => $vendor->id,
            'issue_date' => '2026-12-30',
            'items' => [
                ['item_type' => 'MATERIAL', 'description' => 'Semen Portland 50kg', 'qty' => 20, 'uom' => 'zak', 'unit_price' => 75_000, 'vat_code' => 'PPN11', 'wht_code' => 'NONE'],
            ],
        ])->assertRedirect();

        $approval = Approval::where('status', 'PENDING')->latest('id')->firstOrFail();
        $this->actingAs($director)->post("/approvals/{$approval->id}/decide", ['decision' => 'APPROVED'])->assertRedirect();
        $this->assertSame('APPROVED', $approval->fresh()->status);
    }

    public function test_receipt_real_file_upload_stores_evidence(): void
    {
        Storage::fake('public');
        $field = User::where('role', 'FIELD_OPS')->firstOrFail();
        $po = PurchaseOrder::firstOrFail();

        $file = UploadedFile::fake()->image('bukti-barang.jpg', 640, 480);
        $this->actingAs($field)->post("/purchase-orders/{$po->id}/receipts", [
            'receipt_type' => 'GRN',
            'qty_summary' => 'Material diterima lengkap sesuai surat jalan',
            'location_note' => 'Gudang Blok B',
            'attachment' => $file,
        ])->assertRedirect();

        $receipt = GoodsReceipt::where('qty_summary', 'Material diterima lengkap sesuai surat jalan')->firstOrFail();
        $this->assertNotNull($receipt->attachment_path);
        $this->assertSame('Gudang Blok B', $receipt->location_note);
        Storage::disk('public')->assertExists($receipt->attachment_path);
    }

    public function test_printable_po_bast_and_public_qr_verification(): void
    {
        $pm = User::where('role', 'PM')->firstOrFail();
        $po = PurchaseOrder::firstOrFail();
        $receipt = GoodsReceipt::firstOrFail();

        $this->actingAs($pm)->get("/purchase-orders/{$po->id}/print")
            ->assertOk()
            ->assertSee($po->po_number)
            ->assertSee('<svg', false);

        $this->actingAs($pm)->get("/receipts/{$receipt->id}/print")
            ->assertOk()
            ->assertSee($receipt->receipt_number);

        $this->get("/verify/{$po->fresh()->verification_code}")
            ->assertOk()
            ->assertSee('DOKUMEN RESMI TERVERIFIKASI');

        $this->get('/verify/INVALIDCODE99')->assertNotFound();
    }

    public function test_ap_aging_and_reminder_log(): void
    {
        $finance = User::where('role', 'FINANCE')->firstOrFail();
        $snap = app(AccountingService::class)->snapshot();

        $this->assertArrayHasKey('aging_ap', $snap);
        $this->assertNotEmpty($snap['aging_ap']['items']);

        $this->actingAs($finance)->post('/reminders', [
            'channel' => 'WHATSAPP',
            'entity_type' => 'VendorInvoice',
            'entity_ref' => 'INV-KTM-2026-01',
            'recipient' => 'CV Karya Teknik Mandiri',
            'message' => 'Pengingat jatuh tempo pembayaran invoice.',
        ])->assertRedirect();

        $this->assertSame(1, ReminderLog::where('entity_ref', 'INV-KTM-2026-01')->count());
    }

    public function test_duplicate_convert_pr_and_revise_po_preserve_history(): void
    {
        $pm = User::where('role', 'PM')->firstOrFail();
        $po = PurchaseOrder::where('doc_kind', 'PO')->firstOrFail();
        $oldCount = PurchaseOrder::count();

        // 1-Click Duplicate PO
        $this->actingAs($pm)->post("/purchase-orders/{$po->id}/duplicate")->assertRedirect();
        $this->assertSame($oldCount + 1, PurchaseOrder::count());

        // Create PR and Convert 1-Click to PO
        $project = Project::firstOrFail();
        $vendor = Vendor::where('is_pkp', true)->where('kyc_status', 'VERIFIED')->firstOrFail();
        $this->actingAs($pm)->post('/purchase-orders', [
            'doc_kind' => 'PR',
            'project_id' => $project->id,
            'vendor_id' => $vendor->id,
            'issue_date' => '2026-12-31',
            'items' => [
                ['item_type' => 'MATERIAL', 'description' => 'Cat Tembok 20kg', 'qty' => 2, 'uom' => 'pcs', 'unit_price' => 450_000, 'vat_code' => 'PPN11', 'wht_code' => 'NONE'],
            ],
        ])->assertRedirect();
        $pr = PurchaseOrder::where('doc_kind', 'PR')->latest('id')->firstOrFail();
        $this->actingAs($pm)->post("/purchase-orders/{$pr->id}/convert-to-po")->assertRedirect();
        $this->assertSame('PO', $pr->fresh()->doc_kind);

        // Revise PO (v1 -> v2 preserving v1 intact)
        $this->actingAs($pm)->post("/purchase-orders/{$po->id}/revise", [
            'revision_reason' => 'Tambahan volume pekerjaan 10%',
            'multiplier' => 1.1,
        ])->assertRedirect();
        $rev = PurchaseOrder::where('revised_from_id', $po->id)->firstOrFail();
        $this->assertSame(2, $rev->version);
        $this->assertGreaterThan($po->grand_total, $rev->grand_total);
    }

    public function test_ocr_scan_and_kasbon_receipt_upload(): void
    {
        Storage::fake('public');
        $field = User::where('role', 'FIELD_OPS')->firstOrFail();
        $project = Project::firstOrFail();

        $txtReceipt = UploadedFile::fake()->createWithContent('spbu_pertamina_350000.txt', "SPBU Pertamina 34.402\nTotal Rp 350.000\nSolar Pikap");
        $ocr = $this->actingAs($field)->postJson('/receipts/scan-ocr', ['receipt' => $txtReceipt])->assertOk();
        $this->assertSame('BBM', $ocr->json('category'));
        $this->assertSame(350000, $ocr->json('amount'));

        $img = UploadedFile::fake()->image('struk-bbm.jpg', 400, 600);
        $this->actingAs($field)->post('/cash-advances', [
            'project_id' => $project->id,
            'tx_date' => '2026-12-31',
            'category' => 'BBM',
            'merchant' => 'SPBU Pertamina 34.402',
            'description' => 'BBM operasional',
            'amount' => 350000,
            'receipt' => $img,
        ])->assertRedirect();
    }

    public function test_white_label_onboarding_and_pwa_manifest(): void
    {
        Storage::fake('public');
        $admin = User::where('role', 'ADMIN')->firstOrFail();
        $logo = UploadedFile::fake()->image('logo-pt.png', 200, 80);

        $this->actingAs($admin)->post('/onboarding/company', [
            'company_name' => 'PT Maju Karya Bersama',
            'company_npwp' => '02.888.777.6-412.000',
            'company_address' => 'Jl. Sudirman No. 10, Jakarta',
            'company_phone' => '021-5551234',
            'preset' => 'ENTERPRISE',
            'company_logo' => $logo,
        ])->assertRedirect();

        $policy = PolicySetting::current();
        $this->assertTrue($policy->onboarding_completed);
        $this->assertSame('PT Maju Karya Bersama', $policy->company_name);
        $this->assertSame('ENTERPRISE', $policy->preset);
        Storage::disk('public')->assertExists($policy->company_logo_path);

        $po = PurchaseOrder::firstOrFail();
        $this->actingAs($admin)->get("/purchase-orders/{$po->id}/print")
            ->assertOk()
            ->assertSee('PT Maju Karya Bersama');

        $this->assertFileExists(public_path('manifest.webmanifest'));
        $this->assertFileExists(public_path('sw.js'));
    }
}
