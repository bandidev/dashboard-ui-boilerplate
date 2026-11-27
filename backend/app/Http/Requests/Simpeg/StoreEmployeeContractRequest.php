<?php

namespace App\Http\Requests\Simpeg;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreEmployeeContractRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'contract_number' => ['required', 'string', 'max:100'],
            'start_date' => ['required', 'date'],
            'end_date' => ['required', 'date', 'after:start_date'],
            'work_hours_per_week' => ['nullable', 'integer', 'min:4', 'max:37'],
            'base_salary' => ['nullable', 'numeric', 'min:0'],
            'remuneration_amount' => ['nullable', 'numeric', 'min:0'],
            'evaluation_score' => ['nullable', 'numeric', 'min:0', 'max:100'],
            'evaluation_grade' => ['nullable', Rule::in(['Sangat Baik', 'Baik', 'Cukup', 'Butuh Perbaikan'])],
            'notes' => ['nullable', 'string', 'max:1000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'contract_number.required' => 'Nomor perjanjian kerja wajib diisi.',
            'start_date.required' => 'Tanggal mulai kontrak baru wajib diisi.',
            'end_date.required' => 'Tanggal berakhir kontrak baru wajib diisi.',
            'end_date.after' => 'Tanggal berakhir harus lebih besar dari tanggal mulai.',
        ];
    }
}
