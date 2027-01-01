<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;

class User extends Authenticatable
{
    use HasFactory, Notifiable;

    protected $fillable = [
        'name',
        'email',
        'password',
        'role',
        'title',
        'initials',
        'phone',
        'preferred_theme',
        'preferred_mode',
    ];

    protected $hidden = [
        'password',
        'remember_token',
    ];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function canViewFinancials(): bool
    {
        return in_array($this->role, ['ADMIN', 'DIRECTOR', 'FINANCE', 'PM'], true);
    }

    public function canApprove(): bool
    {
        return in_array($this->role, ['ADMIN', 'DIRECTOR', 'PM', 'FINANCE'], true);
    }

    public function canManagePolicy(): bool
    {
        return in_array($this->role, ['ADMIN', 'DIRECTOR'], true);
    }

    public function canPayInvoice(): bool
    {
        return in_array($this->role, ['ADMIN', 'FINANCE'], true);
    }

    public function canCreatePO(): bool
    {
        return in_array($this->role, ['ADMIN', 'PM', 'FINANCE', 'FIELD_OPS'], true);
    }

    public function canReceiveGoods(): bool
    {
        return in_array($this->role, ['ADMIN', 'PM', 'FIELD_OPS', 'CLIENT'], true);
    }

    public function isExternal(): bool
    {
        return in_array($this->role, ['VENDOR', 'CLIENT'], true);
    }

    public function permissionsArray(): array
    {
        return [
            'view_financials' => $this->canViewFinancials(),
            'approve' => $this->canApprove(),
            'manage_policy' => $this->canManagePolicy(),
            'pay_invoice' => $this->canPayInvoice(),
            'create_po' => $this->canCreatePO(),
            'receive_goods' => $this->canReceiveGoods(),
            'is_external' => $this->isExternal(),
        ];
    }
}
