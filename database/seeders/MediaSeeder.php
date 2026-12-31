<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Media;
use App\Models\Category;

class MediaSeeder extends Seeder
{
    public function run(): void
    {
        $media = [
            [
                'title' => 'Naruto',
                'genre' => 'Action',
                'year' => 2002,
                'category' => 'Anime'
            ],
            [
                'title' => 'Attack on Titan',
                'genre' => 'Action',
                'year' => 2013,
                'category' => 'Anime'
            ],
            [
                'title' => 'Squid Game',
                'genre' => 'Thriller',
                'year' => 2021,
                'category' => 'Drama'
            ],
            [
                'title' => 'Sweet Home',
                'genre' => 'Horror',
                'year' => 2020,
                'category' => 'Drama'
            ],
            [
                'title' => 'One Piece',
                'genre' => 'Adventure',
                'year' => 1997,
                'category' => 'Manga'
            ],
            [
                'title' => 'Solo Leveling',
                'genre' => 'Action',
                'year' => 2018,
                'category' => 'Light Novel'
            ]
        ];

        foreach ($media as $item) {
            $categoryId = Category::where(
                'name',
                $item['category']
            )->value('id');

            unset($item['category']);

            $item['category_id'] = $categoryId;

            Media::updateOrCreate(
                ['title' => $item['title']],
                $item
            );
        }
    }
}
