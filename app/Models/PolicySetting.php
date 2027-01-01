<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PolicySetting extends Model
{
    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'hard_lock_rab' => 'boolean',
            'three_way_match' => 'boolean',
            'kyc_sbu_mandatory' => 'boolean',
            'retention_enabled' => 'boolean',
            'require_pr_before_po' => 'boolean',
            'opening_cash' => 'integer',
            'conn_coretax' => 'boolean',
            'conn_accurate' => 'boolean',
            'conn_mekari' => 'boolean',
            'onboarding_completed' => 'boolean',
        ];
    }

    public static function current(): self
    {
        return static::firstOrCreate([], [
            'preset' => 'KONTRAKTOR',
            'company_name' => 'PT ProcureFlow Konstruksi Nusantara',
            'company_npwp' => '01.999.888.7-412.000',
            'company_address' => 'Jl. Asia Afrika No. 88, Bandung',
            'company_phone' => '022-4208899',
            'onboarding_completed' => false,
            'hard_lock_rab' => true,
            'three_way_match' => true,
            'kyc_sbu_mandatory' => true,
            'retention_enabled' => true,
            'require_pr_before_po' => false,
            'opening_cash' => 450000000,
            'nsfp_prefix' => '010.004-26.',
        ]);
    }
}
