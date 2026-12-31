<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Category;

class CategorySeeder extends Seeder
{
    public function run(): void
    {
        Category::insert([
            ['name' => 'Anime'],
            ['name' => 'Drama'],
            ['name' => 'Manga'],
            ['name' => 'Light Novel'],
        ]);
    }
}