<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\MediaController;
use App\Http\Controllers\CollectionController;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\ReviewController;

// Route bawaan Laravel Sanctum (Modul 4)
Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

// ==================================
// AUTHENTICATION JWT (Modul 5)
// ==================================

// Public routes
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
});

// Protected routes
Route::prefix('auth')->middleware('auth:api')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
});

// ==================================
// ROUTE MODUL 4 - FLIPPLAY
// ==================================

// Route CRUD Media
// Route publik untuk melihat media
Route::get('/media', [MediaController::class, 'index']);
Route::get('/media/{medium}', [MediaController::class, 'show']);

// Route Creator Studio: hanya untuk role creator
Route::middleware(['auth:api', 'role:creator'])->group(function () {
    Route::post('/media', [MediaController::class, 'store']);
    Route::put('/media/{medium}', [MediaController::class, 'update']);
    Route::patch('/media/{medium}', [MediaController::class, 'update']);
    Route::delete('/media/{medium}', [MediaController::class, 'destroy']);
});


// Route koleksi pribadi user
Route::get('/users/{user}/collection', [CollectionController::class, 'index']);

Route::post('/users/{user}/collection/{mediaId}', [CollectionController::class, 'store']);

Route::delete('/users/{user}/collection/{mediaId}', [CollectionController::class, 'destroy']);

// ==================================
// ROUTE REVIEW MEDIA
// ==================================

// Semua pengguna dapat melihat review suatu media
Route::get('/media/{medium}/reviews', [ReviewController::class, 'index']);

// Hanya pengguna terautentikasi yang dapat membuat, mengubah, dan menghapus review miliknya
Route::middleware('auth:api')->group(function () {
    Route::post('/media/{medium}/reviews', [ReviewController::class, 'store']);
    Route::put('/reviews/{review}', [ReviewController::class, 'update']);
    Route::patch('/reviews/{review}', [ReviewController::class, 'update']);
    Route::delete('/reviews/{review}', [ReviewController::class, 'destroy']);
});
