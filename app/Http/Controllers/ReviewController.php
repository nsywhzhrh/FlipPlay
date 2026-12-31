<?php

namespace App\Http\Controllers;

use App\Http\Requests\ReviewRequest;
use App\Http\Resources\ReviewResource;
use App\Models\Media;
use App\Models\Review;
use Illuminate\Http\JsonResponse;

class ReviewController extends Controller
{
    public function index(Media $medium)
    {
        $reviews = $medium->reviews()
            ->with('user:id,name')
            ->latest()
            ->get();

        return ReviewResource::collection($reviews);
    }

    public function store(ReviewRequest $request, Media $medium): JsonResponse
    {
        $userId = auth('api')->id();

        $alreadyReviewed = Review::where('user_id', $userId)
            ->where('media_id', $medium->id)
            ->exists();

        if ($alreadyReviewed) {
            return response()->json([
                'message' => 'Anda sudah memberikan review untuk media ini.',
                'errors' => [
                    'content' => ['Anda hanya boleh memberikan 1 review untuk setiap media.'],
                ],
            ], 422);
        }

        $review = Review::create([
            'user_id' => $userId,
            'media_id' => $medium->id,
            'content' => $request->validated('content'),
        ]);

        $review->load('user:id,name');

        return (new ReviewResource($review))
            ->response()
            ->setStatusCode(201);
    }

    public function update(ReviewRequest $request, Review $review): ReviewResource|JsonResponse
    {
        if ($review->user_id !== auth('api')->id()) {
            return response()->json([
                'message' => 'Anda tidak memiliki izin untuk mengubah review ini.',
            ], 403);
        }

        $review->update([
            'content' => $request->validated('content'),
        ]);

        $review->load('user:id,name');

        return new ReviewResource($review);
    }

    public function destroy(Review $review): JsonResponse
    {
        if ($review->user_id !== auth('api')->id()) {
            return response()->json([
                'message' => 'Anda tidak memiliki izin untuk menghapus review ini.',
            ], 403);
        }

        $review->delete();

        return response()->json([
            'message' => 'Review berhasil dihapus.',
        ]);
    }
}
