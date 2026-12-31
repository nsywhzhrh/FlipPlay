<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\User;

class CreatorSeeder extends Seeder
{
    public function run(): void
    {
        User::updateOrCreate(
            ['email' => 'coba@coba.com'],
            [
                'name' => 'FlipPlay Creator',
                'password' => 'rahasia123',
                'role' => 'creator',
            ]
        );
    }
}
