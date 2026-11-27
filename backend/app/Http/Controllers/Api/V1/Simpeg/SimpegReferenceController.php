<?php

namespace App\Http\Controllers\Api\V1\Simpeg;

use App\Http\Controllers\Controller;
use App\Models\OrgUnit;
use App\Models\Role;
use App\Models\Simpeg\SimpegPosition;
use App\Models\Simpeg\SimpegRank;
use App\Support\ApiResponse;
use Illuminate\Http\JsonResponse;

class SimpegReferenceController extends Controller
{
    public function index(): JsonResponse
    {
        $ranks = SimpegRank::query()->orderBy('category')->orderBy('sort_order')->get();
        $positions = SimpegPosition::query()->orderBy('position_type')->orderBy('name')->get();
        $orgUnits = OrgUnit::query()->where('is_active', true)->orderBy('name')->get();
        $roles = Role::query()->orderBy('level')->orderBy('name')->get();

        return ApiResponse::success([
            'ranks' => [
                'pns' => $ranks->where('category', 'pns')->values()->map(fn (SimpegRank $r) => [
                    'id' => $r->id,
                    'code' => $r->code,
                    'name' => $r->name,
                    'label' => "{$r->code} — {$r->name}",
                    'base_salary_min' => (float) $r->base_salary_min,
                    'base_salary_max' => (float) $r->base_salary_max,
                ])->all(),
                'pppk' => $ranks->where('category', 'pppk')->values()->map(fn (SimpegRank $r) => [
                    'id' => $r->id,
                    'code' => $r->code,
                    'name' => $r->name,
                    'label' => "Golongan {$r->code} (Rp ".number_format((float) $r->base_salary_min, 0, ',', '.').'+)',
                    'base_salary_min' => (float) $r->base_salary_min,
                    'base_salary_max' => (float) $r->base_salary_max,
                ])->all(),
            ],
            'positions' => $positions->map(fn (SimpegPosition $p) => [
                'id' => $p->id,
                'code' => $p->code,
                'name' => $p->name,
                'position_type' => $p->position_type,
                'echelon' => $p->echelon,
                'job_class' => $p->job_class,
                'bup_age' => $p->bup_age,
                'default_tpp' => (float) $p->default_tpp,
            ])->values()->all(),
            'org_units' => $orgUnits->map(fn (OrgUnit $u) => [
                'id' => $u->id,
                'code' => $u->code,
                'name' => $u->name,
                'short_name' => $u->short_name ?: $u->code,
            ])->values()->all(),
            'roles' => $roles->map(fn (Role $r) => [
                'id' => $r->id,
                'slug' => $r->slug,
                'name' => $r->name,
                'scope' => $r->scope,
                'is_default' => $r->slug === 'operator',
            ])->values()->all(),
        ]);
    }
}
