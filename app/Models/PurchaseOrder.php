<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class PurchaseOrder extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'issue_date' => 'date',
            'due_date' => 'date',
            'subtotal_material' => 'integer',
            'subtotal_service' => 'integer',
            'subtotal_labor' => 'integer',
            'dpp_total' => 'integer',
            'dpp_nilai_lain' => 'integer',
            'vat_total' => 'integer',
            'wht_total' => 'integer',
            'materai_amount' => 'integer',
            'retention_amount' => 'integer',
            'grand_total' => 'integer',
            'bast1_approved' => 'boolean',
            'bast2_approved' => 'boolean',
            'retention_released' => 'boolean',
            'version' => 'integer',
        ];
    }

    public function revisedFrom(): BelongsTo
    {
        return $this->belongsTo(PurchaseOrder::class, 'revised_from_id');
    }

    public function revisions(): HasMany
    {
        return $this->hasMany(PurchaseOrder::class, 'revised_from_id');
    }

    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    public function vendor(): BelongsTo
    {
        return $this->belongsTo(Vendor::class);
    }

    public function items(): HasMany
    {
        return $this->hasMany(PurchaseOrderItem::class);
    }

    public function receipts(): HasMany
    {
        return $this->hasMany(GoodsReceipt::class);
    }

    public function dailyLogs(): HasMany
    {
        return $this->hasMany(DailyLog::class);
    }

    public function invoices(): HasMany
    {
        return $this->hasMany(VendorInvoice::class);
    }

    public function parentPo(): BelongsTo
    {
        return $this->belongsTo(PurchaseOrder::class, 'parent_po_id');
    }

    public function childPos(): HasMany
    {
        return $this->hasMany(PurchaseOrder::class, 'parent_po_id');
    }
}
