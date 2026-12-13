# Arah desain EIS

EIS mendampingi pengunjung kebun binatang untuk mengenal satwa lewat materi kandang, lab, dan kuis. Antarmuka pengunjung terasa tenang, ramah, dan mudah dipakai sambil berjalan. Antarmuka admin memakai identitas visual yang sama dengan penekanan pada keterbacaan data, status, dan tindakan.

## Warna dan tipografi

- Palet bersumber dari token di [globals.css](src/app/globals.css). Hijau utama `#00652c` menandai aksi dan pilihan aktif. Permukaan terang dan teks gelap menjaga keterbacaan. Merah dipakai untuk kesalahan dan tindakan destruktif.
- Plus Jakarta Sans mendukung judul dan label. Inter dipakai untuk isi. Hierarki dibentuk dengan ukuran, bobot, dan jarak.
- Logo EIS berada di [public/images/logo.svg](public/images/logo.svg). Foto satwa atau kandang berasal dari Supabase Storage dan berfungsi sebagai bagian dari materi edukasi.

## Tata letak dan interaksi

- Alur pengunjung dimulai dari layar ponsel. Pertahankan lebar baca yang nyaman pada desktop, beri jarak yang cukup untuk target sentuh, dan dekatkan tindakan utama ke konten yang sedang dikerjakan.
- Pada kuis, progres, pertanyaan, pilihan, dan tindakan membentuk urutan baca. Tampilkan pilihan aktif dengan indikator yang tetap terbaca tanpa mengandalkan warna saja.
- Pada admin, utamakan informasi, filter, dan status yang membantu pekerjaan. Gunakan komponen, token, dan ikon EIS yang sudah ada.
- Gerak singkat membantu transisi dan umpan balik. Fokus keyboard tetap terlihat dan preferensi pengurangan gerak dihormati.
