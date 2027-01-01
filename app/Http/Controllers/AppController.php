<?php

namespace App\Http\Controllers;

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
use App\Models\ReminderLog;
use App\Models\User;
use App\Models\Vendor;
use App\Models\VendorInvoice;
use App\Services\AccountingService;
use App\Services\TaxService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class AppController extends Controller
{
    public function updateTheme(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'theme' => ['nullable', 'in:editorial,apex,emerald,glass'],
            'mode' => ['nullable', 'in:light,dark'],
        ]);

        $user = $request->user();
        $theme = $data['theme'] ?? ($user?->preferred_theme ?? $request->session()->get('theme', 'emerald'));
        $mode = $data['mode'] ?? ($user?->preferred_mode ?? $request->session()->get('mode', 'light'));
        if ($theme === 'editorial') {
            $mode = 'light';
        }

        $request->session()->put('theme', $theme);
        $request->session()->put('mode', $mode);

        if ($user) {
            $user->update(['preferred_theme' => $theme, 'preferred_mode' => $mode]);
        }

        return back();
    }

    public function dashboard(Request $request, AccountingService $accounting): Response
    {
        $user = $request->user();
        $theme = $user->preferred_theme ?? 'emerald';

        // Desain 03 (Emerald) & Desain 04 (Glassmorphism) share the Project-Centric 5-Stage Workspace
        if (in_array($theme, ['emerald', 'glass'], true) && ! $request->boolean('classic')) {
            return $this->workspace($request, $accounting);
        }

        $projects = Project::withCount('purchaseOrders')->orderBy('id')->get();
        $pos = PurchaseOrder::with(['vendor', 'project', 'items'])->orderByDesc('id')->get();
        $approvals = Approval::orderByRaw("CASE WHEN status='PENDING' THEN 0 ELSE 1 END")->orderByDesc('id')->get();
        $finance = $user->canViewFinancials() ? $accounting->snapshot() : null;

        return Inertia::render('App/Dashboard', [
            'projects' => $projects,
            'purchaseOrders' => $this->maskFinancialsIfNeeded($pos, $user),
            'approvals' => $approvals,
            'finance' => $finance,
            'vendors' => Vendor::orderBy('name')->get(),
            'catalogItems' => CatalogItem::orderBy('name')->get(),
            'auditLogs' => AuditLog::with('user:id,name,role')->latest()->limit(15)->get(),
        ]);
    }

    public function workspace(Request $request, AccountingService $accounting): Response
    {
        $user = $request->user();
        $projects = Project::orderBy('id')->get();
        $activeProjectId = (int) ($request->query('project') ?: ($projects->first()?->id ?? 0));
        $activeProject = $projects->firstWhere('id', $activeProjectId) ?? $projects->first();

        $pos = PurchaseOrder::with(['vendor', 'items', 'receipts', 'dailyLogs', 'invoices'])
            ->where('project_id', $activeProject?->id)
            ->orderByDesc('id')
            ->get();

        $approvals = Approval::where(function ($q) use ($activeProject) {
            $q->where('project_id', $activeProject?->id)->orWhereNull('project_id');
        })->orderByRaw("CASE WHEN status='PENDING' THEN 0 ELSE 1 END")->orderByDesc('id')->get();

        return Inertia::render('App/Workspace', [
            'projects' => $projects,
            'activeProject' => $activeProject,
            'purchaseOrders' => $this->maskFinancialsIfNeeded($pos, $user),
            'approvals' => $approvals,
            'overheads' => $activeProject ? Overhead::where('project_id', $activeProject->id)->latest()->get() : [],
            'cashAdvances' => $activeProject ? CashAdvance::where('project_id', $activeProject->id)->latest()->get() : [],
            'clientPayments' => $activeProject ? ClientPayment::where('project_id', $activeProject->id)->latest()->get() : [],
            'vendors' => Vendor::orderBy('name')->get(),
            'catalogItems' => CatalogItem::orderBy('name')->get(),
            'finance' => $user->canViewFinancials() ? $accounting->snapshot($activeProject?->id) : null,
            'auditLogs' => AuditLog::with('user:id,name,role')->latest()->limit(12)->get(),
        ]);
    }

    public function purchaseOrders(Request $request): Response
    {
        $user = $request->user();
        $pos = PurchaseOrder::with(['vendor', 'project', 'items', 'invoices'])->orderByDesc('id')->get();

        return Inertia::render('App/PurchaseOrders', [
            'purchaseOrders' => $this->maskFinancialsIfNeeded($pos, $user),
            'projects' => Project::orderBy('id')->get(),
            'vendors' => Vendor::orderBy('name')->get(),
            'catalogItems' => CatalogItem::orderBy('name')->get(),
        ]);
    }

    public function storePurchaseOrder(Request $request, TaxService $tax): RedirectResponse
    {
        $user = $request->user();
        if (! $user->canCreatePO()) {
            return back()->with('error', 'Akses RBAC ditolak: peran Anda tidak dapat membuat PR/PO.');
        }

        $validated = $request->validate([
            'doc_kind' => ['required', 'in:PR,PO'],
            'project_id' => ['required', 'exists:projects,id'],
            'vendor_id' => ['required', 'exists:vendors,id'],
            'issue_date' => ['required', 'date'],
            'notes' => ['nullable', 'string', 'max:500'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.item_type' => ['required', 'in:MATERIAL,SERVICE,LABOR'],
            'items.*.description' => ['required', 'string', 'max:255'],
            'items.*.qty' => ['required', 'numeric', 'gt:0'],
            'items.*.uom' => ['required', 'string', 'max:24'],
            'items.*.unit_price' => ['required', 'integer', 'min:0'],
            'items.*.vat_code' => ['required', 'in:PPN11,PPN12,NONE'],
            'items.*.wht_code' => ['required', 'string', 'max:24'],
        ]);

        $policy = PolicySetting::current();
        $vendor = Vendor::findOrFail($validated['vendor_id']);
        $project = Project::findOrFail($validated['project_id']);

        if ($policy->kyc_sbu_mandatory && $vendor->kyc_status !== 'VERIFIED' && $validated['doc_kind'] === 'PO') {
            return back()->with('error', 'Kebijakan KYC/SBU aktif: Vendor '.$vendor->name.' belum terverifikasi KYC.');
        }

        $calc = $tax->calculatePo($validated['items'], $vendor, $policy);

        if ($policy->hard_lock_rab && $validated['doc_kind'] === 'PO') {
            $usedDpp = (int) PurchaseOrder::where('project_id', $project->id)
                ->where('doc_kind', 'PO')
                ->whereNotIn('status', ['REJECTED'])
                ->sum('dpp_total');
            if (($usedDpp + $calc['dpp_total']) > (int) $project->rab_limit) {
                return back()->with('error', 'Hard-Lock RAB aktif: total PO melebihi sisa pagu RAB proyek.');
            }
        }

        DB::transaction(function () use ($validated, $calc, $vendor, $project, $user): void {
            $seq = PurchaseOrder::count() + 423;
            $prefix = $validated['doc_kind'] === 'PR' ? 'PR' : 'PO';
            $num = $prefix.'-2026-'.str_pad((string) $seq, 4, '0', STR_PAD_LEFT);

            $po = PurchaseOrder::create([
                'po_number' => $num,
                'doc_kind' => $validated['doc_kind'],
                'po_type' => $calc['po_type'],
                'project_id' => $project->id,
                'vendor_id' => $vendor->id,
                'status' => 'PENDING_APPROVAL',
                'issue_date' => $validated['issue_date'],
                'due_date' => now()->addDays($vendor->payment_terms_days)->format('Y-m-d'),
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
                'notes' => $validated['notes'] ?? null,
                'created_by' => $user->id,
            ]);

            foreach ($calc['items'] as $ci) {
                $po->items()->create($ci);
            }

            $impact = $project->rab_limit > 0 ? round(($calc['dpp_total'] / $project->rab_limit) * 100, 1) : 0;
            Approval::create([
                'doc_type' => $validated['doc_kind'],
                'doc_ref' => $num,
                'purchase_order_id' => $po->id,
                'project_id' => $project->id,
                'title' => $prefix.' '.$calc['po_type'].': '.$vendor->name,
                'amount' => $calc['grand_total'],
                'tier' => $calc['grand_total'] >= 25_000_000 ? 'Tier 2 · Direktur' : 'Tier 1 · PM',
                'sla_label' => '24 jam tersisa',
                'sla_urgent' => $calc['grand_total'] >= 50_000_000,
                'rab_impact_pct' => $impact,
                'rab_safe' => $impact <= 100,
                'status' => 'PENDING',
            ]);

            AuditLog::record('CREATE_'.$prefix, 'PurchaseOrder', $num, 'Membuat '.$prefix.' ke '.$vendor->name.' (DPP Rp '.number_format($calc['dpp_total'], 0, ',', '.').')');
        });

        return back()->with('success', $validated['doc_kind'].' berhasil dibuat dan masuk antrean Approval.');
    }

    public function approvals(): Response
    {
        return Inertia::render('App/Approvals', [
            'approvals' => Approval::with(['project', 'purchaseOrder.vendor', 'decider:id,name,title'])
                ->orderByRaw("CASE WHEN status='PENDING' THEN 0 ELSE 1 END")
                ->orderByDesc('id')
                ->get(),
        ]);
    }

    public function decideApproval(Request $request, Approval $approval): RedirectResponse
    {
        $user = $request->user();
        if (! $user->canApprove()) {
            return back()->with('error', 'Akses RBAC ditolak: peran Anda tidak memiliki wewenang approval.');
        }

        $data = $request->validate([
            'decision' => ['required', 'in:APPROVED,REVISION'],
            'note' => ['nullable', 'string', 'max:500'],
        ]);

        DB::transaction(function () use ($approval, $data, $user): void {
            $approval->update([
                'status' => $data['decision'],
                'decided_by' => $user->id,
                'decided_at' => now(),
                'note' => $data['note'] ?? null,
            ]);

            if ($approval->purchase_order_id) {
                $newPoStatus = $data['decision'] === 'APPROVED' ? 'ISSUED' : 'REJECTED';
                PurchaseOrder::where('id', $approval->purchase_order_id)->update(['status' => $newPoStatus]);
            }

            AuditLog::record('APPROVAL_'.$data['decision'], 'Approval', $approval->doc_ref, 'Keputusan '.$data['decision'].' untuk '.$approval->doc_ref);
        });

        return back()->with('success', 'Dokumen '.$approval->doc_ref.' telah diperbarui menjadi '.$data['decision'].'.');
    }

    public function receiving(): Response
    {
        return Inertia::render('App/Receiving', [
            'purchaseOrders' => PurchaseOrder::with(['vendor', 'project', 'items', 'receipts', 'dailyLogs'])
                ->where('doc_kind', 'PO')
                ->orderByDesc('id')
                ->get(),
            'projects' => Project::orderBy('id')->get(['id', 'code', 'client_name', 'project_name']),
            'cashAdvances' => CashAdvance::with('project:id,client_name')->latest()->limit(8)->get(),
        ]);
    }

    public function storeReceipt(Request $request, PurchaseOrder $purchaseOrder): RedirectResponse
    {
        if (! $request->user()->canReceiveGoods()) {
            return back()->with('error', 'Akses RBAC ditolak: hanya PM, Lapangan, atau Klien yang dapat mencatat GRN/BAST.');
        }

        $data = $request->validate([
            'receipt_type' => ['required', 'in:GRN,BAST1,BAST2'],
            'qty_summary' => ['required', 'string', 'max:255'],
            'notes' => ['nullable', 'string', 'max:500'],
            'location_note' => ['nullable', 'string', 'max:120'],
            'attachment' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp,pdf', 'max:5120'],
        ]);

        $fileMeta = ['attachment_name' => null, 'attachment_path' => null, 'attachment_mime' => null, 'attachment_size' => null, 'captured_at' => null];
        if ($request->hasFile('attachment')) {
            $file = $request->file('attachment');
            $path = $file->store('evidence/receipts', 'public');
            $fileMeta = [
                'attachment_name' => $file->getClientOriginalName(),
                'attachment_path' => $path,
                'attachment_mime' => $file->getClientMimeType(),
                'attachment_size' => $file->getSize(),
                'captured_at' => now(),
            ];
        }

        DB::transaction(function () use ($data, $fileMeta, $purchaseOrder, $request): void {
            $num = $data['receipt_type'].'-2026-'.str_pad((string) (GoodsReceipt::count() + 100), 3, '0', STR_PAD_LEFT);
            GoodsReceipt::create(array_merge([
                'receipt_number' => $num,
                'receipt_type' => $data['receipt_type'],
                'purchase_order_id' => $purchaseOrder->id,
                'received_date' => now()->format('Y-m-d'),
                'received_by' => $request->user()->id,
                'qty_summary' => $data['qty_summary'],
                'notes' => $data['notes'] ?? null,
                'location_note' => $data['location_note'] ?? null,
            ], $fileMeta));

            if ($data['receipt_type'] === 'BAST1') {
                $purchaseOrder->update(['bast1_approved' => true]);
            } elseif ($data['receipt_type'] === 'BAST2') {
                $purchaseOrder->update(['bast2_approved' => true, 'retention_released' => true, 'status' => 'COMPLETED']);
            } else {
                $purchaseOrder->update(['status' => 'PARTIAL']);
            }

            AuditLog::record($data['receipt_type'], 'PurchaseOrder', $purchaseOrder->po_number, 'Mencatat '.$num.': '.$data['qty_summary'].($fileMeta['attachment_name'] ? ' (bukti: '.$fileMeta['attachment_name'].')' : ''));
        });

        return back()->with('success', $data['receipt_type'].' dan bukti berhasil disimpan untuk '.$purchaseOrder->po_number.'.');
    }

    public function storeDailyLog(Request $request, PurchaseOrder $purchaseOrder): RedirectResponse
    {
        if (! $request->user()->canReceiveGoods()) {
            return back()->with('error', 'Akses RBAC ditolak.');
        }

        $data = $request->validate([
            'worker_name' => ['required', 'string', 'max:120'],
            'worker_count' => ['required', 'integer', 'min:1'],
            'hours_worked' => ['required', 'numeric', 'min:1', 'max:24'],
            'output_note' => ['required', 'string', 'max:255'],
            'attachment' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp,pdf', 'max:5120'],
        ]);

        $fileMeta = ['attachment_name' => null, 'attachment_path' => null, 'attachment_mime' => null, 'attachment_size' => null];
        if ($request->hasFile('attachment')) {
            $file = $request->file('attachment');
            $path = $file->store('evidence/logs', 'public');
            $fileMeta = [
                'attachment_name' => $file->getClientOriginalName(),
                'attachment_path' => $path,
                'attachment_mime' => $file->getClientMimeType(),
                'attachment_size' => $file->getSize(),
            ];
        }

        DailyLog::create(array_merge([
            'worker_name' => $data['worker_name'],
            'worker_count' => $data['worker_count'],
            'hours_worked' => $data['hours_worked'],
            'output_note' => $data['output_note'],
            'purchase_order_id' => $purchaseOrder->id,
            'log_date' => now()->format('Y-m-d'),
            'recorded_by' => $request->user()->id,
        ], $fileMeta));

        AuditLog::record('DAILY_LOG', 'PurchaseOrder', $purchaseOrder->po_number, 'Log kerja '.$data['worker_name'].' ('.$data['worker_count'].' orang)');

        return back()->with('success', 'Log kerja harian berhasil disimpan.');
    }

    public function sendReminder(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'channel' => ['required', 'in:WHATSAPP,EMAIL'],
            'entity_type' => ['required', 'string', 'max:40'],
            'entity_ref' => ['required', 'string', 'max:64'],
            'recipient' => ['required', 'string', 'max:120'],
            'message' => ['required', 'string', 'max:1000'],
        ]);

        ReminderLog::create(array_merge($data, [
            'status' => 'SENT_LOGGED',
            'sent_by' => $request->user()->id,
        ]));

        AuditLog::record('REMINDER_'.$data['channel'], $data['entity_type'], $data['entity_ref'], 'Mengirim pengingat '.$data['channel'].' ke '.$data['recipient']);

        return back()->with('success', 'Pengingat '.$data['channel'].' untuk '.$data['entity_ref'].' tercatat.');
    }

    public function finance(Request $request, AccountingService $accounting): Response
    {
        $user = $request->user();
        $projectId = $request->query('project') ? (int) $request->query('project') : null;

        return Inertia::render('App/FinanceTax', [
            'snapshot' => $user->canViewFinancials() ? $accounting->snapshot($projectId) : null,
            'projects' => Project::orderBy('id')->get(),
            'invoices' => VendorInvoice::with(['vendor', 'project', 'purchaseOrder'])->orderByDesc('id')->get(),
            'reminders' => ReminderLog::with('sender:id,name')->latest()->limit(10)->get(),
            'selectedProjectId' => $projectId,
            'canEdit' => $user->canPayInvoice() || $user->canManagePolicy(),
        ]);
    }

    public function payInvoice(Request $request, VendorInvoice $invoice): RedirectResponse
    {
        if (! $request->user()->canPayInvoice()) {
            return back()->with('error', 'Akses RBAC ditolak: pelunasan invoice khusus Finance/Admin.');
        }

        $policy = PolicySetting::current();
        if ($policy->three_way_match && $invoice->match_status !== 'MATCHED') {
            return back()->with('error', '3-Way Match memblokir pembayaran karena ada selisih GRN/BAST.');
        }

        $invoice->update(['payment_status' => 'PAID', 'paid_at' => now()]);
        AuditLog::record('PAY_INVOICE', 'VendorInvoice', $invoice->inv_number, 'Melunasi invoice Rp '.number_format($invoice->net_payable, 0, ',', '.'));

        return back()->with('success', 'Invoice '.$invoice->inv_number.' ditandai Lunas dan jurnal kas diperbarui.');
    }

    public function vendors(): Response
    {
        return Inertia::render('App/Vendors', [
            'vendors' => Vendor::withCount('purchaseOrders')->orderBy('name')->get(),
        ]);
    }

    public function storeVendor(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'category' => ['required', 'string', 'max:64'],
            'npwp' => ['nullable', 'string', 'max:32'],
            'is_pkp' => ['required', 'boolean'],
            'sbu_type' => ['required', 'in:KECIL,MENENGAH,BESAR,NON_SBU'],
            'kyc_status' => ['required', 'in:VERIFIED,PENDING'],
            'phone' => ['nullable', 'string', 'max:32'],
            'payment_terms_days' => ['required', 'integer', 'min:0', 'max:180'],
        ]);

        $code = 'VND-'.str_pad((string) (Vendor::count() + 1), 3, '0', STR_PAD_LEFT);
        Vendor::create(array_merge($data, ['code' => $code]));
        AuditLog::record('CREATE_VENDOR', 'Vendor', $code, 'Menambahkan vendor '.$data['name']);

        return back()->with('success', 'Vendor '.$data['name'].' berhasil disimpan.');
    }

    public function catalog(): Response
    {
        return Inertia::render('App/Catalog', [
            'items' => CatalogItem::with('vendor:id,name')->orderBy('name')->get(),
            'vendors' => Vendor::orderBy('name')->get(['id', 'name']),
        ]);
    }

    public function policy(Request $request): Response
    {
        return Inertia::render('App/PolicyEngine', [
            'policy' => PolicySetting::current(),
            'users' => User::orderBy('id')->get(['id', 'name', 'email', 'role', 'title', 'initials']),
            'auditLogs' => AuditLog::with('user:id,name,role')->latest()->limit(25)->get(),
        ]);
    }

    public function updatePolicy(Request $request): RedirectResponse
    {
        if (! $request->user()->canManagePolicy() && ! $request->user()->canPayInvoice()) {
            return back()->with('error', 'Akses RBAC ditolak: pengaturan kebijakan khusus Admin/Direktur.');
        }

        $policy = PolicySetting::current();
        $data = $request->validate([
            'preset' => ['nullable', 'in:UMKM,KONTRAKTOR,ENTERPRISE'],
            'hard_lock_rab' => ['nullable', 'boolean'],
            'three_way_match' => ['nullable', 'boolean'],
            'kyc_sbu_mandatory' => ['nullable', 'boolean'],
            'retention_enabled' => ['nullable', 'boolean'],
            'require_pr_before_po' => ['nullable', 'boolean'],
            'opening_cash' => ['nullable', 'integer', 'min:0'],
            'nsfp_prefix' => ['nullable', 'string', 'max:32'],
            'conn_coretax' => ['nullable', 'boolean'],
            'conn_accurate' => ['nullable', 'boolean'],
            'conn_mekari' => ['nullable', 'boolean'],
        ]);

        if (! empty($data['preset']) && count($data) === 1) {
            $presetDefaults = match ($data['preset']) {
                'UMKM' => ['hard_lock_rab' => false, 'three_way_match' => false, 'kyc_sbu_mandatory' => false, 'retention_enabled' => false, 'require_pr_before_po' => false],
                'ENTERPRISE' => ['hard_lock_rab' => true, 'three_way_match' => true, 'kyc_sbu_mandatory' => true, 'retention_enabled' => true, 'require_pr_before_po' => true],
                default => ['hard_lock_rab' => true, 'three_way_match' => true, 'kyc_sbu_mandatory' => true, 'retention_enabled' => true, 'require_pr_before_po' => false],
            };
            $data = array_merge($data, $presetDefaults);
        }

        $policy->update($data);
        AuditLog::record('UPDATE_POLICY', 'PolicySetting', '1', 'Memperbarui kebijakan Policy Engine');

        return back()->with('success', 'Pengaturan Policy Engine berhasil diperbarui.');
    }

    public function updateCompanyProfile(Request $request): RedirectResponse
    {
        if (! $request->user()->canManagePolicy()) {
            return back()->with('error', 'Akses RBAC ditolak: profil perusahaan khusus Admin/Direktur.');
        }

        $data = $request->validate([
            'company_name' => ['required', 'string', 'max:255'],
            'company_npwp' => ['nullable', 'string', 'max:32'],
            'company_address' => ['nullable', 'string', 'max:255'],
            'company_phone' => ['nullable', 'string', 'max:32'],
            'company_logo' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp,svg', 'max:2048'],
            'preset' => ['nullable', 'in:UMKM,KONTRAKTOR,ENTERPRISE'],
        ]);

        $policy = PolicySetting::current();
        $payload = [
            'company_name' => $data['company_name'],
            'company_npwp' => $data['company_npwp'] ?? $policy->company_npwp,
            'company_address' => $data['company_address'] ?? $policy->company_address,
            'company_phone' => $data['company_phone'] ?? $policy->company_phone,
            'onboarding_completed' => true,
        ];

        if ($request->hasFile('company_logo')) {
            $payload['company_logo_path'] = $request->file('company_logo')->store('company', 'public');
        }

        if (! empty($data['preset'])) {
            $payload['preset'] = $data['preset'];
            $presetDefaults = match ($data['preset']) {
                'UMKM' => ['hard_lock_rab' => false, 'three_way_match' => false, 'kyc_sbu_mandatory' => false, 'retention_enabled' => false, 'require_pr_before_po' => false],
                'ENTERPRISE' => ['hard_lock_rab' => true, 'three_way_match' => true, 'kyc_sbu_mandatory' => true, 'retention_enabled' => true, 'require_pr_before_po' => true],
                default => ['hard_lock_rab' => true, 'three_way_match' => true, 'kyc_sbu_mandatory' => true, 'retention_enabled' => true, 'require_pr_before_po' => false],
            };
            $payload = array_merge($payload, $presetDefaults);
        }

        $policy->update($payload);
        AuditLog::record('UPDATE_COMPANY_PROFILE', 'PolicySetting', '1', 'Memperbarui profil perusahaan & kop surat PDF: '.$data['company_name']);

        return back()->with('success', 'Profil perusahaan & kop surat PDF berhasil diperbarui.');
    }

    public function duplicatePurchaseOrder(Request $request, PurchaseOrder $purchaseOrder): RedirectResponse
    {
        if (! $request->user()->canCreatePO()) {
            return back()->with('error', 'Akses RBAC ditolak.');
        }

        $newNumber = DB::transaction(function () use ($purchaseOrder, $request): string {
            $purchaseOrder->load('items');
            $seq = PurchaseOrder::count() + 423;
            $prefix = $purchaseOrder->doc_kind === 'PR' ? 'PR' : 'PO';
            $num = $prefix.'-2026-'.str_pad((string) $seq, 4, '0', STR_PAD_LEFT);

            $clone = $purchaseOrder->replicate(['po_number', 'verification_code', 'status', 'bast1_approved', 'bast2_approved', 'retention_released', 'version', 'revised_from_id', 'revision_reason']);
            $clone->po_number = $num;
            $clone->verification_code = strtoupper(substr(hash('sha256', $num.'|PROCUREFLOW'), 0, 12));
            $clone->status = 'PENDING_APPROVAL';
            $clone->version = 1;
            $clone->bast1_approved = false;
            $clone->bast2_approved = false;
            $clone->retention_released = false;
            $clone->issue_date = now()->format('Y-m-d');
            $clone->created_by = $request->user()->id;
            $clone->save();

            foreach ($purchaseOrder->items as $it) {
                $itemClone = $it->replicate(['purchase_order_id', 'received_qty']);
                $itemClone->purchase_order_id = $clone->id;
                $itemClone->received_qty = 0;
                $itemClone->save();
            }

            Approval::create([
                'doc_type' => $clone->doc_kind,
                'doc_ref' => $num,
                'purchase_order_id' => $clone->id,
                'project_id' => $clone->project_id,
                'title' => 'Duplikat '.$prefix.' dari '.$purchaseOrder->po_number,
                'amount' => $clone->grand_total,
                'tier' => $clone->grand_total >= 25_000_000 ? 'Tier 2 · Direktur' : 'Tier 1 · PM',
                'sla_label' => '24 jam tersisa',
                'sla_urgent' => false,
                'rab_impact_pct' => 0,
                'rab_safe' => true,
                'status' => 'PENDING',
            ]);

            AuditLog::record('DUPLICATE_PO', 'PurchaseOrder', $num, 'Menduplikasi '.$purchaseOrder->po_number.' menjadi '.$num);

            return $num;
        });

        return back()->with('success', 'Dokumen berhasil diduplikasi menjadi '.$newNumber.'.');
    }

    public function convertPrToPo(Request $request, PurchaseOrder $purchaseOrder): RedirectResponse
    {
        if (! $request->user()->canCreatePO()) {
            return back()->with('error', 'Akses RBAC ditolak.');
        }

        if ($purchaseOrder->doc_kind !== 'PR') {
            return back()->with('error', 'Dokumen ini sudah berstatus PO resmi.');
        }

        $policy = PolicySetting::current();
        $vendor = $purchaseOrder->vendor;
        if ($policy->kyc_sbu_mandatory && $vendor && $vendor->kyc_status !== 'VERIFIED') {
            return back()->with('error', 'Kebijakan KYC/SBU aktif: vendor belum terverifikasi.');
        }

        $poNum = DB::transaction(function () use ($purchaseOrder, $request): string {
            $seq = PurchaseOrder::count() + 423;
            $num = 'PO-2026-'.str_pad((string) $seq, 4, '0', STR_PAD_LEFT);
            $oldNum = $purchaseOrder->po_number;

            $purchaseOrder->update([
                'doc_kind' => 'PO',
                'po_number' => $num,
                'verification_code' => strtoupper(substr(hash('sha256', $num.'|PROCUREFLOW'), 0, 12)),
                'status' => 'PENDING_APPROVAL',
                'notes' => trim(($purchaseOrder->notes ?? '').' (Dikonversi dari '.$oldNum.')'),
                'created_by' => $request->user()->id,
            ]);

            Approval::create([
                'doc_type' => 'PO',
                'doc_ref' => $num,
                'purchase_order_id' => $purchaseOrder->id,
                'project_id' => $purchaseOrder->project_id,
                'title' => 'Konversi '.$oldNum.' ke PO Resmi',
                'amount' => $purchaseOrder->grand_total,
                'tier' => $purchaseOrder->grand_total >= 25_000_000 ? 'Tier 2 · Direktur' : 'Tier 1 · PM',
                'sla_label' => '24 jam tersisa',
                'sla_urgent' => false,
                'rab_impact_pct' => 0,
                'rab_safe' => true,
                'status' => 'PENDING',
            ]);

            AuditLog::record('CONVERT_PR_TO_PO', 'PurchaseOrder', $num, 'Mengonversi '.$oldNum.' menjadi PO resmi '.$num);

            return $num;
        });

        return back()->with('success', 'PR berhasil dikonversi menjadi PO resmi '.$poNum.'.');
    }

    public function revisePurchaseOrder(Request $request, PurchaseOrder $purchaseOrder, TaxService $tax): RedirectResponse
    {
        if (! $request->user()->canCreatePO()) {
            return back()->with('error', 'Akses RBAC ditolak.');
        }

        $data = $request->validate([
            'revision_reason' => ['required', 'string', 'max:255'],
            'multiplier' => ['nullable', 'numeric', 'min:0.1', 'max:5'],
            'items' => ['nullable', 'array'],
            'items.*.item_type' => ['required_with:items', 'in:MATERIAL,SERVICE,LABOR'],
            'items.*.description' => ['required_with:items', 'string', 'max:255'],
            'items.*.qty' => ['required_with:items', 'numeric', 'gt:0'],
            'items.*.uom' => ['required_with:items', 'string', 'max:24'],
            'items.*.unit_price' => ['required_with:items', 'integer', 'min:0'],
            'items.*.vat_code' => ['required_with:items', 'in:PPN11,PPN12,NONE'],
            'items.*.wht_code' => ['required_with:items', 'string', 'max:24'],
        ]);

        $newNumber = DB::transaction(function () use ($purchaseOrder, $data, $tax, $request): string {
            $purchaseOrder->load(['items', 'vendor']);
            $nextVer = (int) $purchaseOrder->version + 1;
            $baseNumber = preg_replace('/-R\d+$/', '', $purchaseOrder->po_number);
            $revNumber = $baseNumber.'-R'.$nextVer;
            if (PurchaseOrder::where('po_number', $revNumber)->exists()) {
                $revNumber = $baseNumber.'-R'.$nextVer.'-'.rand(10, 99);
            }

            $mult = (float) ($data['multiplier'] ?? 1.0);
            $sourceItems = ! empty($data['items'])
                ? $data['items']
                : $purchaseOrder->items->map(fn ($it) => [
                    'item_type' => $it->item_type,
                    'description' => $it->description,
                    'qty' => round($it->qty * $mult, 2),
                    'uom' => $it->uom,
                    'unit_price' => (int) $it->unit_price,
                    'vat_code' => $it->vat_code,
                    'wht_code' => $it->wht_code,
                ])->all();

            $calc = $tax->calculatePo($sourceItems, $purchaseOrder->vendor, PolicySetting::current());

            $rev = PurchaseOrder::create([
                'po_number' => $revNumber,
                'verification_code' => strtoupper(substr(hash('sha256', $revNumber.'|PROCUREFLOW'), 0, 12)),
                'version' => $nextVer,
                'doc_kind' => $purchaseOrder->doc_kind,
                'po_type' => $calc['po_type'],
                'project_id' => $purchaseOrder->project_id,
                'vendor_id' => $purchaseOrder->vendor_id,
                'revised_from_id' => $purchaseOrder->id,
                'status' => 'PENDING_APPROVAL',
                'issue_date' => now()->format('Y-m-d'),
                'due_date' => $purchaseOrder->due_date,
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
                'notes' => $purchaseOrder->notes,
                'revision_reason' => $data['revision_reason'],
                'created_by' => $request->user()->id,
            ]);

            foreach ($calc['items'] as $ci) {
                $rev->items()->create($ci);
            }

            $delta = $calc['grand_total'] - (int) $purchaseOrder->grand_total;
            Approval::create([
                'doc_type' => 'ADDENDUM_RAB',
                'doc_ref' => $revNumber,
                'purchase_order_id' => $rev->id,
                'project_id' => $rev->project_id,
                'title' => 'Revisi v'.$nextVer.' dari '.$purchaseOrder->po_number.': '.$data['revision_reason'],
                'amount' => $rev->grand_total,
                'tier' => 'Tier 2 · Direktur',
                'sla_label' => '12 jam tersisa',
                'sla_urgent' => true,
                'rab_impact_pct' => 0,
                'rab_safe' => true,
                'status' => 'PENDING',
            ]);

            AuditLog::record(
                'REVISE_PO',
                'PurchaseOrder',
                $revNumber,
                'Revisi v'.$nextVer.' dari '.$purchaseOrder->po_number.' (selisih Rp '.number_format($delta, 0, ',', '.').'): '.$data['revision_reason'],
                ['old_total' => $purchaseOrder->grand_total, 'new_total' => $rev->grand_total, 'delta' => $delta]
            );

            return $revNumber;
        });

        return back()->with('success', 'Revisi '.$newNumber.' dibuat (versi lama tetap utuh untuk audit).');
    }

    public function scanReceiptOcr(Request $request)
    {
        $request->validate([
            'receipt' => ['required', 'file', 'mimes:jpg,jpeg,png,webp,pdf,txt', 'max:5120'],
        ]);

        $file = $request->file('receipt');
        $rawName = pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME);
        $cleanName = trim(preg_replace('/[_-]+/', ' ', $rawName) ?? '');

        $textContent = '';
        if ($file->getClientOriginalExtension() === 'txt') {
            $textContent = (string) file_get_contents($file->getRealPath());
        }
        $haystack = $cleanName.' '.$textContent;

        // Heuristic OCR parser (works offline without paid API keys; ready to swap in Vision/Gemini API)
        $detectedAmount = 0;
        if (preg_match('/(?:rp|total|jml|jumlah)?\s*([\d]{1,3}(?:[.,]\d{3})+|\d{5,9})/i', $haystack, $m)) {
            $detectedAmount = (int) preg_replace('/[^0-9]/', '', $m[1]);
        }
        if ($detectedAmount <= 0) {
            $detectedAmount = 250_000;
        }

        $category = 'KASBON';
        if (preg_match('/bbm|bensin|pertamina|solar|spbu/i', $haystack)) {
            $category = 'BBM';
        } elseif (preg_match('/makan|kopi|warung|resto|konsumsi/i', $haystack)) {
            $category = 'KONSUMSI';
        } elseif (preg_match('/atk|kertas|tinta|print|fotokopi/i', $haystack)) {
            $category = 'ATK';
        }

        $merchant = $cleanName !== '' ? ucwords(substr($cleanName, 0, 48)) : 'Toko / Merchant Struk';

        return response()->json([
            'merchant' => $merchant,
            'category' => $category,
            'amount' => $detectedAmount,
            'tx_date' => now()->format('Y-m-d'),
            'description' => 'Hasil ekstraksi OCR otomatis dari '.$file->getClientOriginalName().' (periksa sebelum simpan)',
            'confidence' => $textContent !== '' ? 'HIGH' : 'MEDIUM_ESTIMATE',
        ]);
    }

    public function storeCashAdvance(Request $request): RedirectResponse
    {
        if (! $request->user()->canReceiveGoods() && ! $request->user()->canCreatePO()) {
            return back()->with('error', 'Akses RBAC ditolak.');
        }

        $data = $request->validate([
            'project_id' => ['required', 'exists:projects,id'],
            'tx_date' => ['required', 'date'],
            'category' => ['required', 'in:KASBON,BBM,KONSUMSI,ATK'],
            'merchant' => ['required', 'string', 'max:120'],
            'description' => ['required', 'string', 'max:255'],
            'amount' => ['required', 'integer', 'min:1'],
            'receipt' => ['nullable', 'file', 'mimes:jpg,jpeg,png,webp,pdf', 'max:5120'],
        ]);

        $receiptMeta = ['receipt_name' => null, 'receipt_path' => null, 'receipt_mime' => null];
        if ($request->hasFile('receipt')) {
            $f = $request->file('receipt');
            $receiptMeta = [
                'receipt_name' => $f->getClientOriginalName(),
                'receipt_path' => $f->store('evidence/kasbon', 'public'),
                'receipt_mime' => $f->getClientMimeType(),
            ];
        }

        $num = 'KSB-2026-'.str_pad((string) (CashAdvance::count() + 12), 3, '0', STR_PAD_LEFT);
        CashAdvance::create(array_merge([
            'num' => $num,
            'project_id' => $data['project_id'],
            'tx_date' => $data['tx_date'],
            'category' => $data['category'],
            'merchant' => $data['merchant'],
            'description' => $data['description'],
            'amount' => $data['amount'],
            'status' => 'APPROVED',
            'created_by' => $request->user()->id,
        ], $receiptMeta));

        AuditLog::record('CREATE_KASBON', 'CashAdvance', $num, 'Mencatat struk kasbon '.$data['merchant'].' (Rp '.number_format($data['amount'], 0, ',', '.').')');

        return back()->with('success', 'Struk kasbon '.$num.' berhasil dicatat ke Buku Kas & Jurnal.');
    }

    private function maskFinancialsIfNeeded($collection, User $user)
    {
        if ($user->canViewFinancials()) {
            return $collection;
        }

        return $collection->map(function ($po) {
            $arr = $po->toArray();
            $arr['dpp_total'] = null;
            $arr['dpp_nilai_lain'] = null;
            $arr['vat_total'] = null;
            $arr['wht_total'] = null;
            $arr['materai_amount'] = null;
            $arr['retention_amount'] = null;
            $arr['grand_total'] = null;
            $arr['subtotal_material'] = null;
            $arr['subtotal_service'] = null;
            $arr['subtotal_labor'] = null;
            if (isset($arr['items'])) {
                $arr['items'] = array_map(function ($it) {
                    $it['unit_price'] = null;
                    $it['line_subtotal'] = null;
                    $it['line_vat'] = null;
                    $it['line_wht'] = null;

                    return $it;
                }, $arr['items']);
            }

            return $arr;
        });
    }
}
