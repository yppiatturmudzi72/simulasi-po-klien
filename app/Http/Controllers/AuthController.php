<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;
use Inertia\Response;

class AuthController extends Controller
{
    public function landing(Request $request): Response
    {
        return Inertia::render('Landing', [
            'demoUsers' => User::orderBy('id')->get(['id', 'name', 'email', 'role', 'title', 'initials']),
        ]);
    }

    public function showLogin(): Response
    {
        return Inertia::render('Auth/Login', [
            'demoUsers' => User::orderBy('id')->get(['id', 'name', 'email', 'role', 'title', 'initials']),
        ]);
    }

    public function login(Request $request): RedirectResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (! Auth::attempt($credentials, true)) {
            return back()->withErrors(['email' => 'Email atau kata sandi tidak cocok.'])->onlyInput('email');
        }

        $request->session()->regenerate();
        AuditLog::record('LOGIN', 'User', (string) Auth::id(), 'Pengguna masuk sebagai '.Auth::user()->title);

        return redirect()->intended('/app');
    }

    public function demoSwitch(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'role' => ['required', 'string', 'in:ADMIN,DIRECTOR,FINANCE,PM,FIELD_OPS,VENDOR,CLIENT'],
        ]);

        $user = User::where('role', $data['role'])->firstOrFail();
        $currentTheme = $request->user()?->preferred_theme ?? $request->session()->get('theme', 'emerald');
        $currentMode = $request->user()?->preferred_mode ?? $request->session()->get('mode', 'light');

        Auth::login($user, true);
        $request->session()->regenerate();
        $request->session()->put('theme', $currentTheme);
        $request->session()->put('mode', $currentMode);
        $user->update(['preferred_theme' => $currentTheme, 'preferred_mode' => $currentMode]);

        AuditLog::record('ROLE_SWITCH', 'User', (string) $user->id, 'Beralih peran simulasi ke '.$user->title);

        return redirect()->route('app.home')->with('success', 'Berhasil masuk sebagai '.$user->name.' ('.$user->title.').');
    }

    public function logout(Request $request): RedirectResponse
    {
        if (Auth::check()) {
            AuditLog::record('LOGOUT', 'User', (string) Auth::id(), 'Pengguna keluar dari sistem');
        }
        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return redirect()->route('landing');
    }
}
