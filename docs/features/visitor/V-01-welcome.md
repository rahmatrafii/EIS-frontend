# V-01 Halaman Selamat Datang

`/welcome` memperkenalkan alur edukasi SatwaGo kepada pengunjung yang memindai QR di gerbang. Halaman ini menjadi acuan visual untuk seluruh tampilan SatwaGo. [Arah desain SatwaGo](../../../DESIGN.md)

## Alur

1. Pengunjung membuka `/welcome` dan membaca judul **Jelajahi dunia satwa** beserta penjelasan singkat tentang pindai QR, materi kandang, dan kuis.
2. **Daftar akun** menautkan ke `/register`.
3. **Masuk ke akun** menautkan ke `/login`.

Rute ini bersifat publik dan tidak melakukan pengambilan data API. Pengunjung yang sudah masuk diarahkan ke `/home`. Admin yang sudah masuk diarahkan ke `/admin/dashboard`. [Aturan pengalihan](../../../src/proxy.ts)

## Komposisi

- Lapisan ilustrasi habitat disusun dengan harimau sebagai fokus, ditemani satwa lain dan dedaunan. Logo SatwaGo berada di panel kecil di sudut adegan.
- Pada ponsel, adegan berada di atas panel krem. Panel sedikit menumpuk ke adegan dengan sudut atas melengkung. Pada layar lebar, adegan berada di kiri dan panel baca di kanan. Welcome memiliki layout sendiri tanpa navigasi bawah.
- Judul Plus Jakarta Sans tebal memakai tinta gelap dan aksen hijau. Aksi utama kuning dengan teks gelap. Aksi masuk menggunakan garis hijau di bawahnya.
- Adegan muncul satu kali saat pembuka. Fokus keyboard mengikuti urutan aksi, dan tampilan langsung terbaca saat preferensi pengurangan gerak aktif.
- Ilustrasi dekoratif tersimpan sebagai WebP lokal. Logo memakai SVG yang sudah ada. [Komponen Welcome](../../../src/components/visitor/WelcomeHero.tsx) · [Gaya Welcome](../../../src/components/visitor/welcome.module.css) · [Kredit ilustrasi](../../../public/images/welcome/CREDITS.md)
