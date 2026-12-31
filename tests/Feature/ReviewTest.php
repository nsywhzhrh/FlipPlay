<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Media;
use App\Models\Review;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ReviewTest extends TestCase
{
    use RefreshDatabase;

    private function createMedia(string $title = 'Attack on Titan'): Media
    {
        $category = Category::firstOrCreate(['name' => 'Anime']);

        return Media::create([
            'title' => $title,
            'genre' => 'Action',
            'year' => 2013,
            'category_id' => $category->id,
        ]);
    }

    private function authHeader(User $user): array
    {
        $token = auth('api')->login($user);

        return ['Authorization' => 'Bearer ' . $token];
    }

    public function test_anyone_can_view_reviews_for_a_media_with_author_name(): void
    {
        $user = User::factory()->create(['name' => 'Budi Santoso']);
        $media = $this->createMedia();

        Review::create([
            'user_id' => $user->id,
            'media_id' => $media->id,
            'content' => 'Animenya sangat seru dan alurnya menegangkan.',
        ]);

        $response = $this->getJson("/api/media/{$media->id}/reviews");

        $response->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.user_id', $user->id)
            ->assertJsonPath('data.0.media_id', $media->id)
            ->assertJsonPath('data.0.user.name', 'Budi Santoso')
            ->assertJsonPath('data.0.content', 'Animenya sangat seru dan alurnya menegangkan.');
    }

    public function test_authenticated_user_can_create_review_and_user_id_is_from_auth(): void
    {
        $user = User::factory()->create(['name' => 'Siti Aminah']);
        $otherUser = User::factory()->create();
        $media = $this->createMedia();

        $response = $this->withHeaders($this->authHeader($user))
            ->postJson("/api/media/{$media->id}/reviews", [
                'user_id' => $otherUser->id, // harus diabaikan oleh backend
                'content' => 'Kualitas animasi dan musiknya sangat memukau!',
            ]);

        $response->assertCreated()
            ->assertJsonPath('data.user_id', $user->id)
            ->assertJsonPath('data.media_id', $media->id)
            ->assertJsonPath('data.user.name', 'Siti Aminah');

        $this->assertDatabaseHas('reviews', [
            'user_id' => $user->id,
            'media_id' => $media->id,
            'content' => 'Kualitas animasi dan musiknya sangat memukau!',
        ]);
    }

    public function test_unauthenticated_user_cannot_create_update_or_delete_review(): void
    {
        $user = User::factory()->create();
        $media = $this->createMedia();
        $review = Review::create([
            'user_id' => $user->id,
            'media_id' => $media->id,
            'content' => 'Ulasan awal yang valid minimal sepuluh karakter.',
        ]);

        $this->postJson("/api/media/{$media->id}/reviews", [
            'content' => 'Ulasan dari guest yang tidak login.',
        ])->assertUnauthorized();

        $this->putJson("/api/reviews/{$review->id}", [
            'content' => 'Ubah ulasan tanpa login.',
        ])->assertUnauthorized();

        $this->deleteJson("/api/reviews/{$review->id}")
            ->assertUnauthorized();
    }

    public function test_review_validation_rejects_whitespace_too_short_and_too_long(): void
    {
        $user = User::factory()->create();
        $media = $this->createMedia();
        $headers = $this->authHeader($user);

        // Hanya spasi
        $this->withHeaders($headers)
            ->postJson("/api/media/{$media->id}/reviews", [
                'content' => '                    ',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['content']);

        // Kurang dari 10 karakter setelah trim
        $this->withHeaders($headers)
            ->postJson("/api/media/{$media->id}/reviews", [
                'content' => '   bagus   ',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['content']);

        // Lebih dari 500 karakter
        $this->withHeaders($headers)
            ->postJson("/api/media/{$media->id}/reviews", [
                'content' => str_repeat('a', 501),
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['content']);
    }

    public function test_user_cannot_create_duplicate_review_on_same_media(): void
    {
        $user = User::factory()->create();
        $media1 = $this->createMedia('Media Pertama');
        $media2 = $this->createMedia('Media Kedua');
        $headers = $this->authHeader($user);

        $this->withHeaders($headers)
            ->postJson("/api/media/{$media1->id}/reviews", [
                'content' => 'Review pertama untuk media pertama.',
            ])
            ->assertCreated();

        // Duplikat di media yang sama ditolak
        $this->withHeaders($headers)
            ->postJson("/api/media/{$media1->id}/reviews", [
                'content' => 'Review kedua untuk media yang sama.',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['content']);

        // Media berbeda tetap diperbolehkan
        $this->withHeaders($headers)
            ->postJson("/api/media/{$media2->id}/reviews", [
                'content' => 'Review pertama untuk media kedua.',
            ])
            ->assertCreated();
    }

    public function test_only_owner_can_update_and_delete_review(): void
    {
        $owner = User::factory()->create();
        $otherUser = User::factory()->create();
        $media = $this->createMedia();

        $review = Review::create([
            'user_id' => $owner->id,
            'media_id' => $media->id,
            'content' => 'Review asli milik owner yang valid.',
        ]);

        // Pengguna lain tidak boleh edit
        $this->withHeaders($this->authHeader($otherUser))
            ->putJson("/api/reviews/{$review->id}", [
                'content' => 'Mencoba mengedit review milik orang lain.',
            ])
            ->assertForbidden();

        // Pengguna lain tidak boleh hapus
        $this->withHeaders($this->authHeader($otherUser))
            ->deleteJson("/api/reviews/{$review->id}")
            ->assertForbidden();

        // Pemilik bisa edit
        $this->withHeaders($this->authHeader($owner))
            ->putJson("/api/reviews/{$review->id}", [
                'content' => 'Review sudah diperbarui oleh pemiliknya.',
            ])
            ->assertOk()
            ->assertJsonPath('data.content', 'Review sudah diperbarui oleh pemiliknya.');

        $this->assertDatabaseHas('reviews', [
            'id' => $review->id,
            'content' => 'Review sudah diperbarui oleh pemiliknya.',
        ]);

        // Pemilik bisa hapus
        $this->withHeaders($this->authHeader($owner))
            ->deleteJson("/api/reviews/{$review->id}")
            ->assertOk();

        $this->assertDatabaseMissing('reviews', [
            'id' => $review->id,
        ]);
    }
}
