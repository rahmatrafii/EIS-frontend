# SOP-13 Spesifikasi Halaman Pengunjung (16 rute, 19 tampilan)

> Antarmuka pengunjung mengikuti arah `/welcome`. Mulai dari ponsel dan perluas komposisi ketika isi membutuhkan ruang. Palet, tipografi, serta intensitas ilustrasi per alur mengikuti [DESIGN.md](../DESIGN.md) dan [panduan layout mobile](SOP-15-mobile-ux.md).

---

## V-01 — Halaman Selamat Datang (`/welcome`)

**Trigger**: Muncul saat pengunjung baru pertama kali scan QR gerbang kebun binatang.

`WelcomeHero.tsx` menampilkan adegan habitat dan panel krem dengan judul **Jelajahi dunia satwa**. **Daftar akun** dalam tombol kuning membuka `/register`, sementara **Masuk ke akun** dalam tombol garis hijau membuka `/login`. Adegan berada di atas panel pada ponsel dan di sampingnya pada layar lebar. Rute publik ini mandiri, tanpa navigasi bawah atau permintaan API. [Spesifikasi Welcome](features/visitor/V-01-welcome.md)

---

## V-02 — Halaman Registrasi (`/register`)

**API**: `POST /users/register`

**Form Fields:**
| Field | Type | Validasi |
|-------|------|---------|
| Nama Lengkap | text | Wajib, min 2 karakter |
| Email | email | Wajib, format email valid |
| Tanggal Lahir | date | Wajib, tidak boleh masa depan, max 100 tahun lalu |

**Flow setelah submit sukses:**
1. Backend buat user → kirim OTP ke email
2. Simpan `email` ke `sessionStorage` (untuk dipakai di halaman OTP)
3. Redirect ke `/verify-otp`

**State**: `isSubmitting`, `errors` (per field), toast error untuk error umum server

**Komponen**: `RegisterForm.tsx`

**Catatan:**
- Field tanggal lahir pakai `<input type="date">` — jangan custom date picker
- Tampilkan helper text: *"OTP akan dikirim ke email ini"* di bawah field email
- Ada link kembali ke `/welcome`

---

## V-03 — Halaman Verifikasi OTP (`/verify-otp`)

**API**: `POST /users/verify-otp` → `POST /users/request-otp` (resend)

**Konten:**
- Panel krem dengan ilustrasi harimau dari halaman Daftar. Isi panel masuk dengan fade dan pergeseran singkat.
- Instruksi menampilkan email dari `sessionStorage` dan masa berlaku kode.
- Input OTP: 6 kotak digit terpisah (komponen `OtpInput.tsx`)
- Tombol kuning **Verifikasi akun**
- Setelah hitung mundur 60 detik selesai, tombol **Kirim ulang** aktif.
- Komponen `OtpCountdown.tsx` untuk timer visual

**Flow setelah verifikasi sukses:**
1. Simpan JWT token (`saveToken(token)`)
2. Set cookie sinyal auth (`eis_auth`, `eis_role`)
3. Redirect → `/quiz/pre-zoo` (wajib kerjakan pre-test dulu)

**State**: `otp` (string 6 digit), `countdown` (number), `isVerifying`, `isResending`, `error`

**Catatan:**
- Jika email tidak ada di `sessionStorage`, redirect ke `/register`
- Countdown restart setelah resend berhasil
- Kirim ulang OTP hanya bisa jika countdown = 0

---

## V-04 — Halaman Login (`/login`)

**API**: `POST /users/request-otp` → `POST /users/verify-otp`

**Dua Langkah dalam satu halaman:**

Step 1 — Email:
- Input email
- Tombol **"Kirim OTP"**
- Link: *"Belum punya akun? Daftar"* → `/register`

Step 2 — OTP (muncul setelah email berhasil kirim OTP):
- Tampilkan email yang dipakai
- `OtpInput` 6 digit
- Countdown + tombol resend
- Tombol **"Masuk"**

**Flow setelah login sukses:**
- Cek apakah user pernah menyelesaikan pre-test di sesi ini:
  - Belum → redirect ke `/quiz/pre-zoo`
  - Sudah → redirect ke `/home`

**State**: `step: 'email' | 'otp'`, `email`, `otp`, `countdown`, `isLoading`, `error`

---

## V-05 — Halaman Pre-Test (`/quiz/pre-zoo`)

**API**: `GET /quizzes/fetch?type=PRE_ZOO&session_id={id}` → `POST /quizzes/submit`

**Flow:**
1. Periksa sesi aktif dan buat sesi jika diperlukan.
2. Simpan `session_id` aktif ke `sessionStorage`
3. Fetch soal pre-test
4. Tampilkan soal satu per satu (Fase 1: Kuis UI)
5. Submit semua jawaban → Tampilkan hasil kuis beserta perolehan skor dan ringkasan jawaban (Fase 2: Result UI)
6. Klik tombol "Mulai Jelajahi Kebun Binatang" → redirect ke `/home`

**Konten fase kuis**

- Judul **Kuis awal**, ilustrasi habitat, dan progres **Soal X dari Y** berada di kepala halaman. Soal muncul satu per satu dalam panel krem.
- Empat pilihan memakai radio dengan target sentuh seluas baris. Huruf pilihan, penanda radio, dan batas baris menunjukkan pilihan aktif.
- Tombol **Kembali** menampilkan soal sebelumnya dengan jawaban tersimpan. Tombol **Selanjutnya** aktif setelah ada pilihan. Soal terakhir memakai **Selesai & Lihat Hasil**.

**Konten fase hasil**

- **Hasil kuis awal** menampilkan jumlah jawaban benar bersama tombol **Mulai Jelajahi Kebun Binatang** ke `/home`.
- Ringkasan memuat soal dan jawaban pengunjung. Teks dan ikon menunjukkan benar atau kurang tepat. Kunci jawaban tampil jika tersedia untuk jawaban yang kurang tepat.

**State**: `phase: 'quiz' | 'result'`, `questions`, `currentIndex`, `answers` (map questionId → answer), `submittedResult` (hasil submit dari API), `isSubmitting`, `isLoading`, `error`

**Komponen**. `PreZooContent.tsx` memakai `fieldset`, radio, dan `progress` bawaan browser.

**Catatan:**
- Soal berikutnya masuk dari kanan dan soal sebelumnya dari kiri. Bilah progres mengikuti perpindahan, penanda jawaban memberi respons singkat saat dipilih, dan skor serta ringkasan muncul dengan fade lembut. Saat pengurangan gerak aktif, semua keadaan tampil langsung. Fokus berpindah ke judul soal yang ditampilkan.
- Jika pengiriman gagal, pilihan tetap tersimpan dan pengunjung bisa mencoba lagi dari soal terakhir.
- Sesi yang sudah aktif dipakai kembali.

---

## V-06 — Home / Dashboard Pengunjung (`/home`)

**API**: `GET /users/profile`, `GET /quizzes/retention-status`, `GET /exhibits`

**Konten**

- Ilustrasi habitat, sapaan, status kunjungan, dan tombol utama berada di panel krem. Profil tersedia dari bilah atas.
- Tombol kuning mengikuti tahap kunjungan. **Mulai kunjungan baru** membuka sesi dan kuis awal. **Lanjutkan kuis awal** membuka kuis yang belum diselesaikan. **Buka kamera** membuka `/scan` setelah kuis awal selesai.
- **Jelajahi kandang** menampilkan hingga dua pilihan di ponsel dan tiga di layar lebar, dengan mengutamakan zona yang berbeda. Tautan **Lihat semua kandang** membuka `/exhibits`. Jika sudah ada aktivitas, daftar kandang yang dikunjungi mencatat zona, jam, dan durasi. Skor kuis awal dan status kuis lanjutan tampil jika datanya tersedia.

**State**: `user`, `retentionStatus`, `isLoading`

**Catatan**

- `SessionTimer` menampilkan waktu sejak check-in. **Akhiri Kunjungan** membuka konfirmasi menuju kuis akhir.
- Ilustrasi berada di atas isi pada ponsel dan berdampingan pada layar lebar. Konten masuk dengan fade singkat sesuai preferensi gerak.

---

## V-07 — Halaman Scan QR (`/scan`)

**API**: `POST /track/checkin`

**Konten**

- Pratinjau kamera memiliki bingkai persegi. Petunjuk dan **Input kode manual** berada di panel krem di bawah pratinjau pada ponsel, atau di sampingnya pada layar lebar.
- Tautan **Kembali ke Beranda** membuka `/home`. Pencarian yang berhasil menampilkan nama kandang sebelum membuka `/exhibit/[exhibit_id]`.

**Hook**. `useQrScanner.ts` memakai `getUserMedia` dan `jsQR`.

**State**: `isScanning`, `error`, `result`

**Catatan**

- Permintaan izin kamera berjalan saat mode pindai terbuka. Jika gagal, pengunjung dapat mencoba kamera lagi atau memasukkan kode manual.
- Kode manual tetap tersedia untuk diperbaiki jika pencarian gagal. Pesan kesalahan terhubung ke isian kode.
- Kode QR yang gagal dikenali memunculkan pesan dan pemindai mencoba kembali. Saat kamera siap, garis pindai bergerak satu kali jika pengurangan gerak sedang nonaktif.

---

## V-08 — Halaman Kandang (`/exhibit/[exhibit_id]`)

**API**: Tidak ada fetch baru — data exhibit sudah ada dari response checkin di `/scan`
Data diteruskan via `sessionStorage` key `eis_current_exhibit`

**Konten:**
- Header: nama satwa + tombol back → `/home`
- Hero image satwa (dari `exhibit.image_url` jika ada)
- Deskripsi singkat satwa
- **Materi teks edukasi** — diambil dari `LearningPathContent` sesuai kategori umur user
- **Grid 4 tombol media** (`MediaGrid.tsx`):
  - 🔊 Audio → Di-render sebagai Modal (`AudioPlayerModal`) di halaman ini
  - 🎥 Video → Di-render sebagai Modal (`VideoPlayerModal`) di halaman ini
  - 🖼️ Infografis → Di-render sebagai Modal (`InfographicModal`) di halaman ini
  - 🧪 Interactive Lab → Mengaktifkan Modal (`LabModal`) untuk memilih jenis game, lalu melakukan *redirect* ke `/exhibit/[exhibit_id]/lab?game=[tipe_game]`

**API saat klik tombol media**: `PATCH /track/interact` → catat jenis media yang diklik

**State**: Data diambil dari sessionStorage, tidak perlu fetch ulang

**Catatan:**
- Halaman ini harus bisa scroll (konten teks bisa panjang)
- Setiap tombol media langsung catat interaksi via `PATCH /track/interact` saat media dibuka (atau diselesaikan)
- Kategori umur dihitung dari `user.birth_date` menggunakan `src/lib/age.ts`

---

## V-09 — Modal Audio Player (Pop-up di Halaman `/exhibit/[exhibit_id]`)

**API**: `PATCH /track/interact` (catat interaksi saat play)

**Konten:**
- Header: nama satwa + tombol X (tutup modal)
- Ilustrasi/avatar satwa beranimasi saat audio play (pulse atau gelombang suara)
- Player kontrol: Play/Pause, progress bar, timestamp (mm:ss / mm:ss)
- Judul audio: *"Suara [Nama Satwa]"*

**Komponen**: `AudioPlayerModal.tsx`
**Hook**: `useMediaPlayer.ts` — state: `isPlaying`, `currentTime`, `duration`, `progress`

**Catatan:**
- Gunakan HTML `<audio>` native — jangan library audio berat
- Animasi visualisasi suara: lingkaran pulse menggunakan Framer Motion saat `isPlaying`
- Catat interaksi saat user pertama kali menekan Play (bukan saat modal dibuka)

---

## V-10 — Modal Video Player (Pop-up di Halaman `/exhibit/[exhibit_id]`)

**API**: `PATCH /track/interact` (catat interaksi saat play)

**Konten:**
- Header: nama satwa + tombol X (tutup modal)
- Video player fullwidth
- Kontrol: Play/Pause, progress bar, fullscreen button
- Judul video

**Komponen**: `VideoPlayerModal.tsx`

**Catatan:**
- Gunakan HTML `<video>` native dengan kontrol custom (bukan browser default)
- `object-fit: cover` untuk video landscape di layar portrait
- Catat interaksi saat pertama Play

---

## V-11 — Modal Infografis (Pop-up di Halaman `/exhibit/[exhibit_id]`)

**API**: `PATCH /track/interact` (catat interaksi saat modal terbuka)

**Konten:**
- Header tipis + tombol X (tutup modal)
- Gambar infografis full-width, bisa di-pinch zoom (pakai `touch-action: pan-x pan-y` + `overflow: auto`)
- Teks caption di bawah gambar

**Komponen**: `InfographicModal.tsx`

**Catatan:**
- Gambar berasal dari URL publik Supabase Storage.
- Gunakan `<img>` biasa (bukan `next/image`) karena URL dinamis dari API
- Catat interaksi saat gambar pertama kali ditampilkan (on mount)

---

## V-12 — Halaman Interactive Lab (`/exhibit/[exhibit_id]/lab`)

**API**: `PATCH /track/interact`, `POST /track/lab-log`

**Konten:**
- Header: *"🧪 Lab Interaktif — [Nama Satwa]"* + tombol back
- Area game (disesuaikan dengan parameter query `?game=drag-drop` atau `?game=pasangkan`)
- Skor realtime selama game
- Tombol **"Selesai"** → submit skor via `POST /track/lab-log` → kembali ke halaman kandang

**State**: `score`, `isCompleted`, `isSubmitting`

**Catatan tentang game template:**
- Halaman ini diakses setelah memilih jenis game melalui `LabModal` di halaman kandang.
- Mendukung beberapa mekanisme game sederhana yang dipilih via query parameter:
  - **Drag & Drop** (`?game=drag-drop`): Tarik fakta satwa ke zona yang tepat.
  - **Pasangkan** (`?game=pasangkan`): Cocokkan item yang berpasangan.
- Tingkat kesulitan dikontrol dari data konten backend, bukan dari kode frontend
- Buat komponen `LabGameContent.tsx` / `InteractiveLab.tsx` yang reusable
- Submit lab log dilakukan satu kali saat game selesai (bukan per jawaban)

---

## V-13 — Halaman Post-Test (`/quiz/post-zoo`)

**API**: `GET /quizzes/fetch?type=POST_ZOO&session_id={id}` → `POST /quizzes/submit` → `POST /sessions/end`

**Flow:**
1. Fetch soal post-test (berdasarkan kandang yang dikunjungi)
2. Tampilkan soal (sama persis dengan Pre-Test: satu per satu, linear)
3. Submit jawaban
4. Panggil `POST /sessions/end` untuk mengakhiri sesi
5. Redirect ke `/visit-result`

**Catatan:**
- Muncul saat user scan QR pintu keluar (trigger dari `/scan` yang mendeteksi QR pintu keluar)
- Atau bisa diakses manual dari `/home` jika ada tombol "Akhiri Kunjungan"
- Soal disesuaikan dengan kandang yang dikunjungi (dihandle backend)

---

## V-14 — Halaman Hasil Kunjungan (`/visit-result`)

**API**: `GET /analytics/session/{session_id}`, `GET /quizzes/result/{session_id}`

**Konten:**
- 🎉 Animasi celebrasi (confetti atau emoji besar)
- **Knowledge Gain**: perbandingan skor pre-test vs post-test (progress bar animasi)
- **Kandang Dikunjungi**: list nama kandang + durasi
- **Media yang Dipakai**: icon + jumlah per tipe (audio/video/infografis/lab)
- **EIS Score Sementara**: angka besar + label *"(Score final tersedia setelah kuis retensi)"*
- Tombol **"Lihat Score Detail"** → `/score`
- Tombol **"Kembali ke Beranda"** → `/home`

**Komponen**: `VisitSummaryCard.tsx`

**Catatan:**
- Halaman ini boleh scroll panjang — ini adalah "hasil kerja" pengunjung
- Animasi `staggerContainer` + `staggerItem` untuk setiap kartu statistik
- EIS Score di sini adalah kalkulasi awal (tanpa retensi)

---

## V-15 — Halaman EIS Score (`/score`)

**API**: `GET /analytics/eis/{user_id}`

**Konten:**
- **Grade besar** di atas (A/B/C/D atau label: Sangat Tinggi/Tinggi/Sedang/Rendah)
- `EisGradeBadge.tsx` — badge bergaya dengan warna sesuai grade
- **Total Score**: angka besar dengan animasi count-up
- **Breakdown 3 komponen**:
  - Knowledge Gain Score → progress bar + nilai
  - Engagement Score → progress bar + nilai
  - Retention Score → progress bar + nilai (abu-abu jika belum ada retensi)
- Kalimat motivasi sesuai grade
- Tombol **"Bagikan"** (native share API jika tersedia)
- Tombol **"Kembali ke Profil"** → `/profile`

**Komponen**: `EisScoreDisplay.tsx`, `EisGradeBadge.tsx`

**Catatan:**
- Animasi progress bar semua komponen muncul berurutan (stagger delay)
- Count-up animation untuk angka total score (0 → nilai akhir dalam 1.5 detik)
- Gunakan Framer Motion untuk progress bar (lihat SOP-09)

---

## V-16 — Halaman Profil (`/profile`)

**API**: `GET /users/profile`, `GET /sessions/history`

**Konten:**
- Avatar inisial nama (lingkaran dengan huruf pertama nama)
- Nama lengkap + email + kategori umur
- **Riwayat Kunjungan**: list kartu per sesi (tanggal, durasi, EIS Score) → tap → `/score?session_id={id}`
- **Tombol Status Retensi** → `/profile/retention-status`
- Tombol **"Keluar"** (logout)

**State**: `user`, `sessionHistory`, `isLoading`

---

## V-17 — Halaman Retention Quiz (`/retention/[token]`)

**API**: `GET /retention/quiz/{token}` → `POST /retention/submit/{token}`

**Konten**: Sama persis dengan halaman kuis biasa (Pre/Post-Test) — satu soal per layar, pilihan A-D, progress bar, tombol selesai

**Flow:**
1. Load → fetch kuis via token (public, tidak perlu auth)
2. Token tidak valid → halaman error informatif: *"Link kuis tidak valid atau sudah kadaluarsa"*
3. Token sudah dipakai → *"Anda sudah mengerjakan kuis retensi ini"*
4. Submit → tampilkan halaman sukses sederhana: *"Terima kasih! Score Anda telah diperbarui"*

**Catatan:**
- Halaman ini **tidak** ada di layout visitor (tidak ada bottom nav, tidak ada header)
- Fully standalone — bisa dibuka tanpa login
- Gunakan layout minimal: hanya logo kecil di atas + konten

---

## V-18 — Halaman Status Retensi (`/profile/retention-status`)

**API**: `GET /quizzes/retention-status`

**Konten:**
- Header: *"Kuis Retensi"* + tombol back
- **Kartu H+7**:
  - Status: `Pending` / `Terkirim` / `Selesai` / `Kadaluarsa`
  - Tanggal pengiriman email (jika sudah terkirim)
  - Badge warna sesuai status
- **Kartu H+30** (sama strukturnya)
- Penjelasan singkat: *"Kuis retensi dikirim via email untuk mengukur seberapa lama ilmu yang kamu dapat bertahan"*

**Komponen**: `RetentionStatusCard.tsx`

**Status badge mapping:**
| Status Backend | Label UI | Warna |
|---|---|---|
| `PENDING` | Belum Terkirim | Abu-abu |
| `SENT` | Email Terkirim | Biru |
| `COMPLETED` | Selesai ✓ | Hijau |
| `EXPIRED` | Kadaluarsa | Merah |

---

## V-19 Jelajahi Kandang (`/exhibits`)

Pengunjung membuka katalog lewat **Lihat semua kandang** di Beranda. Katalog bisa dilihat sebelum memulai sesi, lalu difilter berdasarkan zona. Kartu menampilkan foto jika tersedia dan nama kandang. Penanda **Sudah dikunjungi** mengikuti pemindaian pada sesi aktif. Petunjuk di atas katalog mengarahkan pengunjung ke papan QR di lokasi kandang untuk membuka materi.

Katalog memakai `GET /exhibits` dengan autentikasi. Beranda dan halaman katalog berbagi komponen tampilan serta keadaan loading, kosong, dan percobaan ulang.
