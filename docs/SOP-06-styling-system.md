# SOP-06 Styling System

[Arah desain SatwaGo](../DESIGN.md) menetapkan palet, tipografi, dan peran komponen untuk semua rute. SOP ini memandu penerapannya dengan Tailwind CSS v4 dan CSS yang sudah digunakan proyek. [Variabel global saat ini](../src/app/globals.css) dan [gaya Welcome](../src/components/visitor/welcome.module.css) mendokumentasikan implementasi yang ada.

## 1. Token dan kelas

- Bagikan nilai melalui token berdasarkan peran, seperti latar kanvas, permukaan kertas, teks utama, teks pendamping, aksi utama, dan status. Gunakan kelas yang merujuk token agar tombol, formulir, dan navigasi konsisten antarhalaman.
- Kuning dengan teks gelap untuk aksi utama. Hijau hutan untuk aksi sekunder, pilihan aktif, dan fokus. Krem untuk bidang baca. Aksi destruktif dan status memakai warna semantik serta label yang jelas.
- Gunakan Plus Jakarta Sans untuk judul, navigasi, dan tombol. Gunakan Inter untuk isi, formulir, angka, dan metadata.
- Gabungkan kelas kondisional atau prop `className` dengan `cn()` dari `src/lib/cn.ts`. Pakai utilitas Tailwind untuk pola umum. CSS Module cocok untuk komposisi lokal seperti lapisan ilustrasi Welcome. Bagikan nilai yang berulang lewat token.

## 2. Komponen

| Komponen | Pola visual |
| --- | --- |
| Tombol | Satu penekanan utama dalam setiap konteks. Tombol sekunder memakai garis hijau atau tautan. Gunakan label tindakan yang jelas dan bedakan hover, tekan, fokus, loading, serta disabled. |
| Kartu dan panel | Bidang kertas dengan batas lembut. Gunakan hierarki judul, jarak, dan pembatas agar isi bisa dipindai. Tambahkan bayangan saat lapisan perlu dibedakan. |
| Input dan pilihan | Label terlihat, permukaan solid, batas yang terbaca, fokus yang jelas, dan pesan kesalahan dekat isian. Pilihan aktif menggunakan penanda selain warna. |
| Badge dan toast | Gunakan untuk status yang penting bagi pengguna. Pilih label yang menyebutkan keadaan dan tambahkan langkah pemulihan bila diperlukan. |
| Tabel dan grafik | Gunakan label kolom, satuan, nilai, dan legenda yang berhubungan langsung dengan data. Tegaskan baris terpilih dengan indikator yang tetap terbaca tanpa warna. |

## 3. Tata letak dan gerak

- Gunakan ritme jarak dan sudut dari [DESIGN.md](../DESIGN.md). Pilih lebar konten sesuai tugas. Mulai dari satu kolom dan tumpuk ulang panel ketika ruang kurang. Sisakan ruang tetap untuk ilustrasi atau media yang masih dimuat.
- Gunakan light mode sebagai basis arah visual. Ukur kontras pada warna akhir, terutama saat teks atau kontrol berada di dekat ilustrasi.
- Pertahankan umpan balik interaksi yang singkat. Gunakan pergantian konten 200 ms dan hormati pengaturan pengurangan gerak. [Panduan animasi](SOP-09-animation.md) · [Panduan layout mobile](SOP-15-mobile-ux.md)
