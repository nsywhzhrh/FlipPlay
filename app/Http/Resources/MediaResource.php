<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Facades\Storage;

class MediaResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'genre' => $this->genre,
            'year' => $this->year,

            'category' => $this->whenLoaded('mediaCategory', function () {
                return [
                    'id' => $this->mediaCategory->id,
                    'name' => $this->mediaCategory->name,
                ];
            }),

            'file_path' => $this->file_path,
            'file_url' => $this->file_path
                ? Storage::disk('public')->url($this->file_path)
                : null,

            'created_at' => $this->created_at,
            'updated_at' => $this->updated_at,
        ];
    }
}
