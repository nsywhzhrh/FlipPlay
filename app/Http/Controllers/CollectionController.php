<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\Media;
use App\Http\Resources\MediaResource;


class CollectionController extends Controller
{
    public function index(User $user)
    {
        $media = $user->media()->with('mediaCategory')->get();

        return MediaResource::collection($media);
    }

    public function store(User $user, int $mediaId)
    {
        // Cek apakah media tersedia
        $media = Media::findOrFail($mediaId);

        // Cek apakah media sudah ada di koleksi user
        if ($user->media()->where('media.id', $mediaId)->exists()) {
            return response()->json([
                'message' => 'Media sudah ada di koleksi'
            ], 409);
        }

        // Tambahkan media ke koleksi user
        $user->media()->attach($media->id);

        return response()->json([
            'message' => 'Media berhasil ditambahkan ke koleksi'
        ], 201);
    }

    public function destroy(User $user, int $mediaId)
    {
        // Hapus media dari koleksi user
        $deleted = $user->media()->detach($mediaId);

        if ($deleted === 0) {
            return response()->json([
                'message' => 'Media tidak ditemukan di koleksi'
            ], 404);
        }

        return response()->json([
            'message' => 'Media berhasil dihapus dari koleksi'
        ]);
    }
}
