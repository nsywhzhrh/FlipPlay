<?php

namespace App\Http\Controllers;

use App\Models\Media;
use App\Http\Resources\MediaResource;
use Illuminate\Http\Request;
use App\Http\Requests\StoreMediaRequest;
use App\Http\Requests\UpdateMediaRequest;
use Illuminate\Support\Facades\Storage;
use App\Models\Category;

class MediaController extends Controller
{
    // Menampilkan, mencari, dan memfilter media
    public function index(Request $request)
    {
        $query = Media::with('mediaCategory');

        if ($request->has('search')) {
            $query->where('title', 'LIKE', '%' . $request->search . '%');
        }

        if ($request->has('category')) {
            $request->validate([
                'category' => 'in:Anime,Drama,Manga,Light Novel',
            ]);

            $query->whereHas('mediaCategory', function ($q) use ($request) {
                $q->where('name', $request->category);
            });
        }

        $media = $query->get();

        return MediaResource::collection($media);
    }

    // Menampilkan detail satu media
    public function show(Media $medium)
    {
        $medium->load('mediaCategory');

        return new MediaResource($medium);
    }

    
    public function store(StoreMediaRequest $request)
    {
        $validated = $request->validated();

    
        $category = Category::where('name', $validated['category'])->firstOrFail();

        $validated['category_id'] = $category->id;
        unset($validated['category']);

        
        if ($request->hasFile('file_path')) {
            $validated['file_path'] = $request->file('file_path')
                ->store('media', 'public');
        }

        $medium = Media::create($validated);
        $medium->load('mediaCategory');

        return (new MediaResource($medium))
            ->response()
            ->setStatusCode(201);
    }


    
    public function update(UpdateMediaRequest $request, Media $medium)
    {
        $validated = $request->validated();

        if (isset($validated['category'])) {
            $category = Category::where('name', $validated['category'])->firstOrFail();

            $validated['category_id'] = $category->id;
            unset($validated['category']);
        }

        // Ganti gambar jika ada gambar baru
        if ($request->hasFile('file_path')) {
            if ($medium->file_path) {
                Storage::disk('public')->delete($medium->file_path);
            }

            $validated['file_path'] = $request->file('file_path')
                ->store('media', 'public');
        }

        $medium->update($validated);
        $medium->load('mediaCategory');

        return new MediaResource($medium);
    }


    public function destroy(Media $medium)
    {
        if ($medium->file_path) {
            Storage::disk('public')->delete($medium->file_path);
        }

        $medium->delete();

        return response()->json([
            'message' => 'Media berhasil dihapus'
        ]);
    }
}
