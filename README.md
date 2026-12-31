# FlipPlay

**FlipPlay** adalah aplikasi web hiburan digital terintegrasi untuk menjelajahi katalog **Anime**, **Drama**, **Manga**, dan **Light Novel** dalam satu platform. Proyek ini menggunakan **Laravel** sebagai REST API backend (dengan autentikasi **JWT**) serta **HTML, JavaScript, dan Tailwind CSS** di sisi frontend (`frontend/`).

## Fitur Utama

- **Katalog & Pencarian Media**: Menampilkan daftar media beserta filter genre dan pencarian judul secara real-time (`GET /api/media`).
- **Autentikasi JWT**: Registrasi, login, profil pengguna, dan logout (`POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`).
- **Creator Studio**: Pengelolaan konten media (tambah, ubah, hapus) khusus pengguna dengan role `creator`.
- **Koleksi Pribadi**: Menyimpan dan menghapus media ke koleksi pengguna.
- **Review / Ulasan Media**: Pengguna dapat membaca, menulis, mengubah, dan menghapus ulasan pada setiap media.

---

## Perubahan yang Ditambahkan (Fitur Review Media)

Fitur review baru dikembangkan dari sisi database, API backend, hingga antarmuka frontend:

### 1. Database & Model
- Menambahkan tabel baru `reviews` melalui migration `database/migrations/2026_12_31_000000_create_reviews_table.php` dengan kolom:
  - `id`, `user_id` (foreign key ke `users`), `media_id` (foreign key ke `media`), `content`, `created_at`, dan `updated_at`.
  - Constraint `unique(['user_id', 'media_id'])` untuk mencegah duplikasi review pada media yang sama oleh pengguna yang sama.
- Menambahkan model `App\Models\Review` beserta relasi `reviews()` pada `User` dan `Media`.

### 2. Backend API, Validasi & Otorisasi
- **Validasi (`App\Http\Requests\ReviewRequest`)**:
  - Menghapus spasi berlebih (`trim`) sebelum validasi sehingga review kosong atau hanya berisi spasi ditolak.
  - Panjang isi review wajib **10 hingga 500 karakter**.
- **Resource (`App\Http\Resources\ReviewResource`)**: Menyertakan detail review dan nama pemberi ulasan (`user.name`).
- **Controller (`App\Http\Controllers\ReviewController`)**:
  - Identitas penulis (`user_id`) diambil langsung dari pengguna terautentikasi (`auth('api')->id()`).
  - Menolak pembuatan review ganda pada media yang sama (`422`).
  - Membatasi operasi ubah dan hapus hanya untuk pemilik review (`403` jika bukan pemilik).
- **Endpoint API (`routes/api.php`)**:
  - `GET /api/media/{medium}/reviews` — Melihat seluruh ulasan suatu media (publik).
  - `POST /api/media/{medium}/reviews` — Membuat ulasan baru (memerlukan `auth:api`).
  - `PUT/PATCH /api/reviews/{review}` — Mengubah ulasan milik sendiri (memerlukan `auth:api`).
  - `DELETE /api/reviews/{review}` — Menghapus ulasan milik sendiri (memerlukan `auth:api`).

### 3. Frontend (`frontend/src/`)
- Menambahkan client API `frontend/src/js/reviews.js` yang terhubung ke endpoint review menggunakan `apiFetch`.
- Menambahkan tombol **Login** di header (saat belum login), tombol **Lihat & Tulis Review** pada setiap kartu media, serta **Modal Ulasan** di `frontend/src/index.html` dan `frontend/src/script.js` untuk membaca ulasan, menulis ulasan (dengan penghitung karakter `0 / 500`), serta edit inline dan hapus khusus untuk pemilik ulasan.
- Memperbarui hasil kompilasi CSS di `frontend/src/output.css`.

### 4. Pengujian Otomatis
- Menambahkan `tests/Feature/ReviewTest.php` yang menguji akses publik melihat review, pembuatan review dengan `user_id` dari JWT, penolakan request tanpa login (`401`), validasi spasi/panjang karakter (`422`), pencegahan duplikat pada media yang sama (`422`), serta otorisasi edit/hapus hanya untuk pemilik (`403`).

---

## Cara Menjalankan Proyek

1. **Jalankan migrasi database:**
   ```bash
   php artisan migrate
   ```
2. **Jalankan server API Laravel:**
   ```bash
   php artisan serve
   ```
3. **Build Tailwind CSS frontend (jika mengubah tampilan):**
   ```bash
   cd frontend
   npm run build
   ```
4. **Jalankan pengujian fitur review:**
   ```bash
   php artisan test --filter=ReviewTest
   ```
