# Arah desain SatwaGo

SatwaGo terasa seperti pintu masuk ke kebun binatang. Ilustrasi habitat mengundang pengunjung mengenal satwa, panel krem memberi ruang baca yang tenang, dan satu aksi kuning menunjukkan langkah berikutnya. Identitas ini berlaku untuk seluruh tampilan SatwaGo, termasuk pengunjung, autentikasi, kuis retensi, admin, dialog, dan layar umpan balik.

## Acuan visual

- `/welcome` adalah acuan utama untuk palet, tipografi, tombol, dan hubungan antara ilustrasi dengan panel konten. Adegan hutan dan harimau membuka halaman, lalu judul dan aksi berada di bidang krem yang mudah dipindai. Pada ponsel keduanya bertumpuk. Pada layar lebar keduanya berdampingan. [Spesifikasi Welcome](docs/features/visitor/V-01-welcome.md)
- `refrensi.webp` memberi arah untuk ilustrasi satwa berlapis, panel terang bersudut lembut, dan hierarki aksi. Gunakan bahasa visual itu pada alur SatwaGo seperti pindai kandang, baca materi, dan kerjakan kuis. [Gambar referensi](../refrensi.webp)
- Energi visual paling kuat di layar pembuka dan materi satwa. Formulir dan hasil dapat memakai aksen ilustrasi kecil. Pemindai, soal, tabel, dan editor memakai permukaan tenang agar tugasnya mudah dipindai.

Palet dan pola berikut adalah target desain. Nilainya bersumber dari `/welcome` di workspace ini. Token global dan tampilan rute lain masih perlu diselaraskan pada tahap implementasi. [Gaya Welcome](src/components/visitor/welcome.module.css)

## Palet dan peran warna

| Peran | Warna | Pemakaian |
| --- | --- | --- |
| Latar kanvas | `#EEEADE` | Latar luar panel dan ruang di sekitar konten pada layar lebar |
| Permukaan kertas | `#FFF9EE` | Panel baca, formulir, dialog, dan permukaan konten utama |
| Teks utama | `#192E24` | Judul, isi, label penting, dan angka |
| Teks pendamping | `#48584B` | Deskripsi, metadata, dan petunjuk yang tetap mudah dibaca |
| Hijau hutan | `#205737` | Tautan, aksi sekunder, indikator navigasi atau pilihan aktif, dan fokus pada permukaan terang |
| Kuning aksi | `#FFBE3B` | Langkah utama dalam satu konteks, dengan teks gelap `#282308` |
| Kuning interaksi | `#F4AE23` | Keadaan hover atau tekan pada tombol utama, dengan teks `#282308` |
| Garis kontrol | `#708471` | Outline aksi sekunder dan batas kontrol pada permukaan terang |

Merah menandai kesalahan atau tindakan destruktif. Status sukses, peringatan, dan informasi memakai palet semantik dengan label yang menyebutkan statusnya. Kuning aksi memiliki peran yang berbeda dari peringatan. Gunakan ikon, teks, bentuk, atau tanda centang untuk membedakan status dan pilihan. Gunakan warna ilustrasi sebagai bagian dari habitat dan pertahankan bidang baca yang solid.

## Tipografi, komponen, dan media

- Tulis nama produk **SatwaGo** pada tampilan pengunjung, judul browser, dan email. Gunakan **SatwaGo Admin** untuk judul panel admin. **EIS** adalah singkatan dari **Educational Impact Score**, metrik dampak edukasi kunjungan.
- Gunakan Plus Jakarta Sans untuk judul, label navigasi, dan tombol. Gunakan Inter untuk isi, petunjuk, formulir, metadata, serta angka dalam tabel. Judul ekspresif seperti Welcome boleh tebal dan rapat. Judul soal, dialog, atau tabel mengikuti ukuran yang nyaman untuk tugasnya.
- Gunakan ritme jarak 4, 8, 12, 16, 24, dan 32 px. Sudut sekitar 14 px cocok untuk tombol dan input, 16 px untuk kartu, dan 24 px untuk panel besar. Pisahkan kelompok dengan jarak dan batas yang halus. Bayangan ringan membantu lapisan melayang atau panel yang bertemu ilustrasi.
- Beri tombol utama label tindakan yang spesifik. Untuk aksi sekunder, gunakan tombol garis hijau atau tautan. Pada perangkat sentuh, buat target minimal 44 × 44 px dan sisakan jarak antaraksi. Tampilkan fokus keyboard dan buat kondisi aktif, loading, serta disabled dapat dibedakan.
- Gunakan logo yang ada. Pakai ilustrasi habitat untuk memberi konteks kunjungan, dan foto atau video kandang untuk mengajarkan materi. Sisakan ruang untuk media sebelum dimuat. Beri teks alternatif pada gambar informatif dan letakkan ornamen dekoratif di luar area baca. [Logo SatwaGo](public/images/logo.svg) · [Kredit ilustrasi Welcome](public/images/welcome/CREDITS.md)

## Penerapan di seluruh aplikasi

| Area | Cara menerapkan arah Welcome |
| --- | --- |
| Welcome, registrasi, login, dan OTP | Pertahankan panel krem, judul yang jelas, dan kuning untuk langkah berikutnya. Welcome memakai adegan penuh. Formulir memakai ilustrasi kecil di luar bidang isian dan menyediakan ruang untuk label serta pesan validasi. Login admin memakai versi yang lebih ringkas. |
| Beranda dan kunjungan | Pertahankan satu fokus sesuai keadaan kunjungan, seperti memulai sesi, pindai kandang, atau lanjut ke hasil. Ilustrasi memberi konteks di kepala halaman, sementara status dan aksi tetap terlihat di ponsel. |
| Pemindai QR, kandang, media, dan lab | Pada pemindai, beri ruang pada kamera, petunjuk, dan kondisi izin. Pada kandang dan lab, satwa atau materi adalah visual utama. Letakkan kontrol media di bidang solid atau lapisan dengan kontras yang teruji. |
| Kuis awal, kuis akhir, dan retensi | Susun progres, pertanyaan, pilihan, lalu aksi. Tampilkan pilihan di panel krem dengan batas dan penanda terpilih. Kuning membawa pengguna ke langkah berikutnya. Umpan balik jawaban memakai label dan ikon yang jelas. |
| Hasil kunjungan, skor, profil, dan status retensi | Dahulukan angka atau status yang dicari pengguna. Gunakan aksen habitat seperlunya untuk memberi karakter. Lengkapi visualisasi dengan label, nilai, dan legenda yang relevan. |
| Dashboard, analitik, kandang, dan kuis admin | Warna kertas dan tinta mengikat identitas. Hijau menandai menu atau filter aktif. Kuning menonjolkan tindakan utama seperti menambah kandang atau menyimpan perubahan. Tabel, detail, dan editor menggunakan tata letak yang efisien untuk memindai data. |
| Dialog, toast, loading, kosong, dan error | Gunakan bidang yang stabil, judul atau pesan yang menyebutkan keadaan, dan tindakan pemulihan yang relevan. Pertahankan tempat konten saat loading. Untuk konfirmasi destruktif, tampilkan tindakan utama dengan warna bahaya dan label eksplisit. |

## Responsivitas dan gerak

Mulai dari layar ponsel. Gunakan satu kolom untuk tugas berurutan dan perluas tata letak hanya ketika konten punya ruang. Ilustrasi boleh memenuhi lebar layar. Batasi lebar teks untuk kenyamanan membaca. Pastikan navigasi tetap dan bilah aksi memberi ruang untuk safe area, konten terakhir, serta fokus keyboard. Di admin, pertahankan hubungan antar kolom dengan gulir lokal pada tabel yang lebar. [Panduan layout mobile](docs/SOP-15-mobile-ux.md)

Perpindahan rute memakai fade 200 ms. Daftar, Masuk, dan Verifikasi email menambahkan gerak masuk singkat pada ilustrasi dan isi panel, termasuk saat rute pertama kali dibuka. Perubahan dari email ke kode pada halaman Masuk menggerakkan isi panel. Welcome memakai pengungkapan ilustrasi satu kali untuk mengarahkan perhatian dari habitat ke judul dan aksi. Gerak pada soal, dialog, dan panel membantu pengguna mengikuti perubahan konteks. Pada `prefers-reduced-motion`, tampilkan konten langsung dan pertahankan teks maupun perubahan status. [Panduan animasi](docs/SOP-09-animation.md)

## Pemeriksaan saat implementasi

- Cek dari lebar 320 dan 375 px, tablet, dan desktop. Uji judul panjang, zoom, landscape, keyboard layar, dan gulir pada tabel admin.
- Periksa tiap keadaan penting, termasuk loading, data kosong, izin kamera, error formulir, fokus, pilihan aktif, dan aksi destruktif.
- Jaga kontras minimal 4,5:1 untuk teks biasa dan 3:1 untuk teks besar, fokus, serta elemen kontrol yang membutuhkan batas terlihat. Uji di atas ilustrasi pada area terlemah. Contoh pada warna solid Welcome adalah tinta di krem 13,75:1, teks pendamping di krem 7,23:1, teks tombol di kuning 9,50:1, dan garis kontrol di krem 3,83:1.
- Periksa dengan keyboard, pembaca layar, dan pengaturan pengurangan gerak. Tinjau urutan judul dan label, fokus dialog, serta keterbacaan status tanpa warna.
