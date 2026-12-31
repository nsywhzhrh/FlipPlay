<?php

namespace Tests\Feature;

use App\Models\Category;
use Database\Seeders\CategorySeeder;
use Tests\TestCase;
use Illuminate\Foundation\Testing\RefreshDatabase;
use App\Models\User;
use App\Models\Media;

class MediaApiTest extends TestCase
{
    use RefreshDatabase;

    public function test_media_index_returns_successful_response(): void
    {
        $response = $this->getJson('/api/media');

        $response->assertOk()
            ->assertJsonStructure([
                'data' => [
                    '*' => [
                        'id',
                        'title',
                        'genre',
                        'year',
                        'category',
                        'created_at',
                        'updated_at',
                    ],
                ],
            ]);
    }

    public function test_media_can_be_created(): void
    {

        $response = $this->postJson('/api/media', [
            'title' => 'Testing Media Otomatis',
            'genre' => 'Action',
            'year' => 2025,
            'category_id' => Category::where('name', 'Anime')->value('id'),
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.title', 'Testing Media Otomatis');
    }

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(CategorySeeder::class);
    }

    public function test_media_detail_can_be_shown(): void
    {
        $categoryId = Category::where('name', 'Anime')->value('id');

        $createResponse = $this->postJson('/api/media', [
            'title' => 'Testing Detail Media',
            'genre' => 'Action',
            'year' => 2025,
            'category_id' => $categoryId,
        ]);

        $createResponse->assertCreated();

        $mediaId = $createResponse->json('data.id');

        $response = $this->getJson('/api/media/' . $mediaId);

        $response->assertOk()
            ->assertJsonPath('data.title', 'Testing Detail Media');
    }

    public function test_media_can_be_updated(): void
    {
        $categoryId = Category::where('name', 'Anime')->value('id');

        $createResponse = $this->postJson('/api/media', [
            'title' => 'Media Sebelum Update',
            'genre' => 'Action',
            'year' => 2025,
            'category_id' => $categoryId,
        ]);

        $createResponse->assertCreated();

        $mediaId = $createResponse->json('data.id');

        $response = $this->putJson('/api/media/' . $mediaId, [
            'title' => 'Media Sesudah Update',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.title', 'Media Sesudah Update');
    }

    public function test_media_can_be_deleted(): void
    {
        $categoryId = Category::where('name', 'Anime')->value('id');

        $createResponse = $this->postJson('/api/media', [
            'title' => 'Media Untuk Dihapus',
            'genre' => 'Action',
            'year' => 2025,
            'category_id' => $categoryId,
        ]);

        $createResponse->assertCreated();

        $mediaId = $createResponse->json('data.id');

        $response = $this->deleteJson('/api/media/' . $mediaId);

        $response->assertOk();

        $this->assertDatabaseMissing('media', [
            'id' => $mediaId,
        ]);
    }

    public function test_media_detail_returns_404_when_not_found(): void
    {
        $response = $this->getJson('/api/media/99999');

        $response->assertNotFound();
    }

    public function test_media_creation_returns_422_when_title_is_missing(): void
    {
        $categoryId = Category::where('name', 'Anime')->value('id');

        $response = $this->postJson('/api/media', [
            'genre' => 'Action',
            'year' => 2025,
            'category_id' => $categoryId,
        ]);

        $response->assertUnprocessable()
            ->assertJsonValidationErrors(['title']);
    }

    public function test_media_update_returns_422_when_year_is_invalid(): void
    {
        $categoryId = Category::where('name', 'Anime')->value('id');

        $createResponse = $this->postJson('/api/media', [
            'title' => 'Media Untuk Uji Validasi',
            'genre' => 'Action',
            'year' => 2025,
            'category_id' => $categoryId,
        ]);

        $createResponse->assertCreated();

        $mediaId = $createResponse->json('data.id');

        $response = $this->putJson('/api/media/' . $mediaId, [
            'year' => 1800,
        ]);

        $response->assertUnprocessable()
            ->assertJsonValidationErrors(['year']);
    }

    public function test_media_can_be_attached_to_user_collection(): void
    {
        $user = User::factory()->create();

        $categoryId = Category::where('name', 'Anime')->value('id');

        $media = Media::create([
            'title' => 'Media Untuk Koleksi',
            'genre' => 'Action',
            'year' => 2025,
            'category_id' => $categoryId,
        ]);

        $response = $this->postJson(
            '/api/users/' . $user->id . '/collection/' . $media->id
        );

        $response->assertCreated();

        $this->assertDatabaseHas('media_user', [
            'user_id' => $user->id,
            'media_id' => $media->id,
        ]);
    }

    public function test_duplicate_media_attachment_returns_409(): void
    {
        $user = User::factory()->create();

        $categoryId = Category::where('name', 'Anime')->value('id');

        $media = Media::create([
            'title' => 'Media Duplikat',
            'genre' => 'Action',
            'year' => 2025,
            'category_id' => $categoryId,
        ]);

        $user->media()->attach($media->id);

        $response = $this->postJson(
            '/api/users/' . $user->id . '/collection/' . $media->id
        );

        $response->assertStatus(409);
    }

    public function test_user_collection_can_be_displayed(): void
    {
        $user = User::factory()->create();

        $categoryId = Category::where('name', 'Anime')->value('id');

        $media = Media::create([
            'title' => 'Media Dalam Koleksi',
            'genre' => 'Action',
            'year' => 2025,
            'category_id' => $categoryId,
        ]);

        $user->media()->attach($media->id);

        $response = $this->getJson(
            '/api/users/' . $user->id . '/collection'
        );

        $response->assertOk()
            ->assertJsonFragment([
                'title' => 'Media Dalam Koleksi',
            ]);
    }

    public function test_media_can_be_detached_from_user_collection(): void
    {
        $user = User::factory()->create();

        $categoryId = Category::where('name', 'Anime')->value('id');

        $media = Media::create([
            'title' => 'Media Untuk Detach',
            'genre' => 'Action',
            'year' => 2025,
            'category_id' => $categoryId,
        ]);

        $user->media()->attach($media->id);

        $response = $this->deleteJson(
            '/api/users/' . $user->id . '/collection/' . $media->id
        );

        $response->assertOk();

        $this->assertDatabaseMissing('media_user', [
            'user_id' => $user->id,
            'media_id' => $media->id,
        ]);
    }

}
