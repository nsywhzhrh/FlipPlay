<?php

namespace App\Http\Requests;

use Illuminate\Foundation\Http\FormRequest;

class ReviewRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $content = $this->input('content');

        if (is_string($content)) {
            $this->merge([
                'content' => trim($content),
            ]);
        }
    }

    public function rules(): array
    {
        return [
            'content' => ['required', 'string', 'min:10', 'max:500'],
        ];
    }

    public function messages(): array
    {
        return [
            'content.required' => 'Isi review tidak boleh kosong.',
            'content.string' => 'Isi review harus berupa teks.',
            'content.min' => 'Isi review minimal 10 karakter.',
            'content.max' => 'Isi review maksimal 500 karakter.',
        ];
    }
}
