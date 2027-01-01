<?php

namespace App\Http\Middleware;

use App\Models\Approval;
use App\Models\PolicySetting;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function share(Request $request): array
    {
        $user = $request->user();
        $theme = $user?->preferred_theme ?? $request->session()->get('theme', 'emerald');
        $mode = $user?->preferred_mode ?? $request->session()->get('mode', 'light');
        if ($theme === 'editorial') {
            $mode = 'light';
        }

        return [
            ...parent::share($request),
            'auth' => [
                'user' => $user ? [
                    'id' => $user->id,
                    'name' => $user->name,
                    'email' => $user->email,
                    'role' => $user->role,
                    'title' => $user->title,
                    'initials' => $user->initials,
                    'permissions' => $user->permissionsArray(),
                ] : null,
            ],
            'ui' => [
                'theme' => $theme,
                'mode' => $mode,
                'pendingApprovals' => $user ? Approval::where('status', 'PENDING')->count() : 0,
            ],
            'policy' => fn () => $user ? PolicySetting::current() : null,
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
            ],
        ];
    }
}
