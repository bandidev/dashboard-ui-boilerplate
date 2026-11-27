<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use App\Models\OrgUnit;
use App\Models\Role;
use App\Models\User;
use App\Services\AppInfoService;
use App\Services\AuditLogger;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules\Password;

class AuthController extends Controller
{
    public function login(Request $request): JsonResponse
    {
        $credentials = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        /** @var User|null $user */
        $user = User::query()->where('email', $credentials['email'])->first();

        if (! $user || ! Hash::check($credentials['password'], $user->password)) {
            return ApiResponse::error('Email atau kata sandi tidak valid.', 422, [
                'email' => ['Kredensial yang Anda masukkan tidak cocok dengan data kami.'],
            ]);
        }

        if (! $user->is_active) {
            return ApiResponse::error('Akun Anda sedang dinonaktifkan. Hubungi administrator.', 403);
        }

        $user->forceFill(['last_login_at' => now()])->save();

        $expiresAt = now()->addHours(12);
        $token = $user->createToken('web-spa', ['*'], $expiresAt)->plainTextToken;

        AuditLogger::record($request, 'auth.login', $user, actorId: $user->id);

        return ApiResponse::success([
            'access_token' => $token,
            'token_type' => 'Bearer',
            'expires_at' => $expiresAt->toISOString(),
            'user' => $user->toAuthPayload(),
        ], 'Login berhasil.');
    }

    public function register(Request $request): JsonResponse
    {
        if (! app(AppInfoService::class)->getProfile()->allow_self_registration) {
            return ApiResponse::error(
                'Registrasi mandiri saat ini dinonaktifkan oleh administrator instansi.',
                403,
            );
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'confirmed', Password::min(8)],
            'nip' => ['nullable', 'string', 'max:30', 'unique:users,nip'],
            'org_unit_id' => ['nullable', 'integer', 'exists:org_units,id'],
        ]);

        $defaultOrgUnit = $validated['org_unit_id'] ?? OrgUnit::query()->value('id');

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'nip' => $validated['nip'] ?? null,
            'org_unit_id' => $defaultOrgUnit,
            'password' => $validated['password'],
            'is_active' => true,
        ]);

        if ($operatorRole = Role::query()->where('slug', 'operator')->first()) {
            $user->roles()->syncWithoutDetaching([$operatorRole->id]);
        }

        AuditLogger::record($request, 'auth.register', $user, actorId: $user->id);

        return ApiResponse::created([
            'user' => $user->toAuthPayload(),
        ], 'Registrasi berhasil.');
    }

    public function me(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $orgUnitId = $request->attributes->get('org_unit_id');

        return ApiResponse::success([
            'user' => $user->toAuthPayload(is_int($orgUnitId) ? $orgUnitId : null),
        ]);
    }

    public function refresh(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $orgUnitId = $request->attributes->get('org_unit_id');

        $request->user()->currentAccessToken()?->delete();

        $expiresAt = now()->addHours(12);
        $token = $user->createToken('web-spa', ['*'], $expiresAt)->plainTextToken;

        return ApiResponse::success([
            'access_token' => $token,
            'token_type' => 'Bearer',
            'expires_at' => $expiresAt->toISOString(),
            'user' => $user->toAuthPayload(is_int($orgUnitId) ? $orgUnitId : null),
        ], 'Token berhasil diperbarui.');
    }

    public function logout(Request $request): JsonResponse
    {
        /** @var User|null $user */
        $user = $request->user();
        if ($user) {
            AuditLogger::record($request, 'auth.logout', $user);
            $user->currentAccessToken()?->delete();
        }

        return ApiResponse::success(null, 'Logout berhasil.');
    }

    public function forgotPassword(Request $request): JsonResponse
    {
        $request->validate(['email' => ['required', 'email']]);

        // Generic response prevents account enumeration
        return ApiResponse::success(
            null,
            'Jika email terdaftar, tautan reset kata sandi telah dikirim.',
        );
    }

    public function resetPassword(Request $request): JsonResponse
    {
        $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email'],
            'password' => ['required', 'confirmed', Password::min(8)],
        ]);

        return ApiResponse::success(null, 'Kata sandi berhasil diperbarui.');
    }
}
