# Audit EIS Engine dan panel admin

**10 Desember 2026 · Asia/Jakarta**

Audit mencakup **10 rute admin**, termasuk mode tambah dan edit kuis, enam tab detail kandang, serta API dan skema yang mendukungnya. Ada **20 temuan** dengan **5 prioritas tinggi, 12 sedang, dan 3 rendah**. Temuan paling mendesak menyangkut hilangnya riwayat saat kuis atau kandang diubah, keamanan OTP dan HTML, serta metrik yang bisa terbaca sebagai data pengukuran padahal nilainya berasal dari kode.

Di desktop, navigasi membagi analitik, kandang, dan kuis dengan jelas. Form tambah kandang menampilkan pratinjau, dan editor kuis memecah soal menjadi langkah yang dapat dipilih. Pada pengujian lokal, kolom email, nama kandang, dan judul kuis menampilkan pesan saat dibiarkan kosong. Daftar kandang juga menyediakan tombol **Coba Lagi** saat permintaan daftar gagal. Pola tersebut membantu admin menyelesaikan tugasnya dan memulihkan gangguan.

## Cakupan per halaman

| Halaman | Pemeriksaan dan observasi | Temuan |
| --- | --- | --- |
| A-01 · `/admin/login` | Halaman email dan OTP, validasi email kosong, redirect dari tautan admin, pengalihan setelah OTP, pemulihan sesi. Kartu login muat pada lebar 390 px. | AUD-04, AUD-11, AUD-12 |
| A-02 · `/admin/dashboard` | Kartu ringkasan, tren, daftar kandang, segmen usia, media, status API sukses dan gagal, serta kueri agregasi. | AUD-05, AUD-10, AUD-11, AUD-16, AUD-19 |
| A-03 · `/admin/analytics/exhibits` | Filter usia dan tanggal, ranking dan detail baris, respons parsial, kegagalan filter, serta isi file CSV yang diunduh. | AUD-05–08, AUD-10, AUD-16, AUD-19 |
| A-04 · `/admin/analytics/visitors` | Pilihan periode, pencarian dan filter tabel, distribusi EIS, respons gagal setelah pindah periode, tautan detail, serta isi file CSV yang diunduh. | AUD-05–08, AUD-10, AUD-16, AUD-17, AUD-19 |
| A-05 · `/admin/analytics/visitors/[user_id]` | Profil, skor terakhir, radar, riwayat, progres, data retensi, dan perbandingan nilai profil dengan riwayat satu sesi. | AUD-09, AUD-10, AUD-19 |
| A-06 · `/admin/exhibits` | Pencarian dan filter, status konten, aktif/nonaktif dengan respons simulasi, state gagal dan retry, dialog hapus dengan keyboard, serta relasi data hapus permanen. | AUD-02, AUD-03, AUD-10, AUD-15, AUD-17, AUD-19 |
| A-07 · `/admin/exhibits/[id]` | Enam tab dirender di browser, yaitu **Info**, **Materi Edukasi**, **Media**, **Lab Interaktif**, **QR Code**, dan **Statistik**. Perubahan nama mengirim PUT. Jalur hapus, unggah, QR dan tren ditelusuri ke API atau komponen terkait. | AUD-03, AUD-05, AUD-10, AUD-13, AUD-15, AUD-16, AUD-20 |
| A-08 · `/admin/exhibits/new` | Validasi form kosong, zona, pratinjau, status sukses dan QR, serta pengiriman form ketika unggah foto masih berjalan. | AUD-10, AUD-13 |
| A-09 · `/admin/quizzes` | Filter dan paginasi daftar, pratinjau soal, penghapusan item terakhir pada halaman 2 dengan respons simulasi, serta relasi jawaban, percobaan dan skor. | AUD-01, AUD-03, AUD-10, AUD-14, AUD-15, AUD-17, AUD-19 |
| A-10 · `/admin/quizzes/[quiz_id]` | Mode `new` dan edit, validasi soal kosong, kegagalan memuat kuis, pemilihan kandang, serta payload PUT saat mengganti judul. | AUD-01, AUD-10, AUD-14, AUD-18 |
| Layout dan komponen bersama | Sidebar, topbar, pemeriksaan sesi, status aktif, fokus dialog, serta lebar halaman pada 1.440 px dan 390 px. | AUD-10, AUD-11, AUD-15, AUD-19, AUD-20 |

**Cara membaca bukti.** **Browser** berarti perilaku diamati di Chrome lokal dengan data sintetis dan respons API yang disimulasikan. **Database** berarti efek relasi terukur setelah migrasi proyek diterapkan di PostgreSQL sementara melalui PGlite. **Kode** berarti hasil penelusuran frontend, API, validator, atau skema. Prioritas menimbang dampak pada data dan pekerjaan admin serta kemungkinan terjadi dalam penggunaan normal.

## Prioritas tinggi

### AUD-01 · Edit kuis menghapus jawaban historis

**Status perbaikan — Selesai dan terverifikasi lokal.** Edit judul mempertahankan ID soal. Perubahan struktur menerbitkan versi baru, arsip mempertahankan riwayat, dan retensi yang dibuka menggunakan versi yang sudah ditetapkan. 224 tes backend, TypeScript frontend, validasi Prisma, serta lima migrasi di PostgreSQL sementara lulus. Migrasi harus diterapkan sebelum deploy. Riwayat yang hilang sebelum perbaikan memerlukan cadangan data.

**Database dan kode · A-09, A-10.** Setiap pemanggilan `updateQuiz` menghapus semua soal lama dan membuat ulang ID soal, termasuk saat admin hanya mengganti judul. Di PostgreSQL sementara, satu jawaban historis berubah dari **1 menjadi 0** setelah urutan transaksi edit dijalankan. Percobaan dan skor EIS yang tersimpan masih ada. Pengunjung yang membuka kuis sebelum perubahan juga bisa mengirim ID soal yang sudah diganti. Hapus kuis dari daftar memang memperingatkan bahwa riwayat pengerjaan akan hilang, tetapi database menunjukkan skor EIS yang sebelumnya dihitung masih tersimpan setelah jawaban dan percobaan dihapus. [Update dan hapus kuis, baris 752 dan 839][be-quiz-update] · [Relasi jawaban dan percobaan, baris 211–228][be-attempt-schema] · [Pencocokan ID soal saat submit, baris 151–169][be-submit]

**Perbaikan yang diprioritaskan.** Simpan perubahan metadata tanpa mengganti soal. Versikan struktur soal yang sudah digunakan dan pertahankan referensi percobaan ke versi lama. Jadikan arsip sebagai aksi utama untuk kuis yang memiliki percobaan. Uji pergantian judul, perubahan soal, dan laporan setelah pengarsipan memakai riwayat yang sudah terisi.

### AUD-02 · Hapus permanen kandang memutus riwayat dan relasi kuis

**Status perbaikan — Selesai dan terverifikasi lokal.** Hanya kandang nonaktif tanpa relasi kuis atau interaksi yang dapat dihapus permanen. Foreign key menjaga riwayat saat operasi terjadi bersamaan. 78 tes API admin, TypeScript frontend, dan pengujian migrasi pada PostgreSQL sementara lulus.

**Database dan kode · A-06.** Tombol hapus tersedia untuk kandang aktif. Backend menghapus kandang tanpa memeriksa riwayat. Pada database sementara, satu interaksi dan satu log lab ikut hilang, skor EIS **63** masih tersimpan, dan kuis tetap berstatus `EXHIBIT` dengan `exhibit_id = null`. Dialog menyatakan kuis akan ikut terhapus, sehingga konsekuensi yang ditampilkan berbeda dari hasil migrasi. Laporan kunjungan kemudian dapat kehilangan bukti aktivitas yang masih tercermin di skor tersimpan. [Tombol hapus, baris 514–530][fe-exhibit-table] · [Pesan konfirmasi, baris 230–237][fe-exhibits] · [Hapus permanen, baris 900–914][be-hard-delete] · [Foreign key migrasi, baris 228–267][be-migration]

**Perbaikan yang diprioritaskan.** Gunakan nonaktifkan atau arsipkan kandang untuk kasus yang sudah memiliki riwayat. Terapkan pemeriksaan referensi di backend sebelum mengizinkan hapus permanen, dan tampilkan dampak nyata pada media, kuis dan interaksi saat konfirmasi.

### AUD-03 · Nama, judul dan materi mengalir ke HTML yang dirender langsung

**Status perbaikan — Selesai dan terverifikasi lokal.** Dialog merender nama dan judul sebagai teks React. Materi baru dan materi lama ketika dibaca melewati daftar markup yang diizinkan di server, dan deskripsi biasa dirender sebagai teks. 106 tes admin dan tracking serta TypeScript frontend lulus.

**Kode · A-06, A-07, A-09 dan halaman pengunjung.** Nama kandang dan judul kuis disisipkan ke string HTML yang dirender oleh `ConfirmModal`. Jalur lain menerima materi edukasi sebagai string, lalu halaman kandang pengunjung merender `contentBody` atau deskripsi sebagai HTML. Validator yang diperiksa memvalidasi tipe dan panjang string. Jalur ini menimbulkan risiko injeksi HTML atau skrip pada browser admin dan pengunjung jika data tersimpan mengandung markup aktif. [Modal, baris 99–109][fe-modal] · [Dialog kandang, baris 218–237][fe-exhibits] · [Dialog kuis, baris 368–375][fe-quizzes] · [Validasi konten, baris 43–59][be-admin-validator] · [Render pengunjung, baris 203 dan 276][fe-visitor-exhibit]

**Perbaikan yang diprioritaskan.** Render nama dan judul sebagai teks melalui React. Untuk materi rich text, sanitasi dengan daftar tag dan atribut yang diizinkan, gunakan rendering teks untuk deskripsi biasa, dan sertakan data lama dalam verifikasi.

### AUD-04 · Jalur OTP admin kekurangan pembatasan dan konsumsi atomik

**Status perbaikan — Selesai dan terverifikasi lokal.** OTP menggunakan generator kriptografis dan digest pada penyimpanan. Database menerapkan jeda kirim 60 detik, batas lima kesalahan, serta konsumsi atomik. 18 tes pengguna dan validasi Prisma lulus. Pengiriman email dan kontrol gateway produksi belum diuji.

**Kode · A-01.** Login admin memakai rute OTP bersama. Di aplikasi yang diaudit, rute permintaan dan verifikasi memakai validasi input, kode dibuat dengan `Math.random()`, dan verifikasi membaca kode sebelum menghapusnya lewat operasi terpisah. Pembatasan pengiriman, batas percobaan, dan jaminan bahwa hanya satu verifikasi serentak dapat mengonsumsi kode belum terlihat di kode ini. Kontrol tambahan di gateway atau deployment belum diperiksa. [Rute OTP, baris 19–22][be-users-routes] · [Pembuatan OTP, baris 3–8][be-otp] · [Penerbitan dan verifikasi, baris 55–117][be-users]

**Perbaikan yang diprioritaskan.** Terapkan pembatasan permintaan dan percobaan di server, gunakan pembangkit acak kriptografis, konsumsi kode dalam operasi atomik, dan validasi kontrol ini di lingkungan staging.

### AUD-05 · Dashboard dan analitik menampilkan angka yang belum diukur

**Status perbaikan — Selesai dan terverifikasi lokal.** Angka contoh, persentase perubahan tetap, dan populasi hasil skala skor sudah dihapus. Dashboard gagal menampilkan tombol muat ulang, dan metrik kosong diberi tanda tidak tersedia. 80 tes API admin dan TypeScript frontend lulus.

**Browser dan kode · A-02, A-03, A-04, A-07.** Pada respons `503`, dashboard menampilkan KPI nol, grafik contoh dengan angka pengunjung, dan perubahan tetap `+12%`, `+3%` serta `−5%`. Analitik kandang menamai kategori durasi sebagai **Knowledge Gain** dan memakai ID serta durasi untuk mengisi angka yang hilang. Fixture ID 1 berdurasi 180 detik tanpa `total_visits` tampil sebagai **710 kunjungan**. Analitik pengunjung memuat perubahan `+12,5%` yang tetap serta nilai kenaikan pengetahuan dan nama media pengganti. Statistik detail kandang mengembalikan **35%** dan **Infografis** pada kondisi tanpa hasil agregat dan klik yang sesuai. Admin bisa keliru membaca performa atau memindahkan angka ini ke laporan. [Dashboard, baris 15–23, 122–155 dan 213][fe-dashboard] · [Analitik kandang, baris 225–273][fe-exhibit-analytics] · [Analitik pengunjung, baris 275–323][fe-visitor-analytics] · [Statistik detail kandang, baris 293–355][be-exhibit-stats]

**Perbaikan yang diprioritaskan.** Tampilkan status gagal dengan pilihan memuat ulang, tandai metrik yang belum tersedia, dan hitung perubahan periode dari rentang pembanding yang eksplisit. Sajikan efek edukasi berdasarkan hasil asesmen yang definisinya jelas. Untuk perbandingan sesi yang menggunakan media, jelaskan bahwa angka tersebut mengukur hubungan yang teramati.

## Prioritas sedang

### AUD-06 · CSV kandang kosong dan nama dengan tanda pagar memotong CSV pengunjung

**Status perbaikan — Selesai dan terverifikasi lokal.** Kedua ekspor memakai Blob UTF-8 dan serializer CSV bersama. Tes memastikan tanda pagar, koma, kutip, dan baris baru tetap utuh. Tes serializer dan TypeScript lulus.

**Browser dan kode · A-03, A-04.** CSV kandang yang diunduh berisi header saja meski tabel punya satu baris. Nomor ranking selalu diawali `#` dan URL unduhan dibentuk dengan `encodeURI`, sehingga browser membaca bagian setelahnya sebagai fragmen. Pada CSV pengunjung, nama contoh **Pengunjung Audit #7** membuat file berakhir setelah teks **Pengunjung Audit**. Penyusunan baris melalui interpolasi juga belum menangani tanda kutip di dalam data. Buat berkas dari `Blob` dan gunakan serializer yang menangani tanda kutip, baris baru, dan nilai teks untuk spreadsheet. [Ekspor kandang, baris 288–307][fe-exhibit-analytics] · [Ekspor pengunjung, baris 199–217][fe-visitor-analytics]

### AUD-07 · Filter gagal tetapi tabel lama tetap terlihat sebagai hasil baru

**Status perbaikan — Selesai dan terverifikasi lokal.** Filter menyimpan label bersama hasil yang berhasil. Respons lama diabaikan. Uji ulang Chrome dengan respons 503 menunjukkan bahwa kedua halaman menandai hasil sebelumnya dan menahan ekspor. TypeScript lulus.

**Browser dan kode · A-03, A-04.** Setelah filter Anak pada analitik kandang menerima `503`, toast sukses dan gagal tampil bersamaan, baris lama tetap ada, dan nama unduhan sudah berubah ke kategori Anak. Pada analitik pengunjung, pindah ke Hari Ini dan menerima `503` pada daftar juga menyisakan baris periode sebelumnya. Kedua halaman dapat menerima respons yang datang di luar urutan karena permintaan tidak dibatalkan atau diidentifikasi. Ikat data, label dan ekspor ke filter terakhir yang sukses. Bedakan hasil terakhir, proses memuat, kegagalan, dan hasil kosong dengan status yang menetap. [Terapkan filter kandang, baris 95–115 dan 159–179][fe-exhibit-analytics] · [Muat pengunjung, baris 105–161 dan 376–394][fe-visitor-analytics]

### AUD-08 · Filter tanggal bergeser dari kalender WIB

**Status perbaikan — Selesai dan terverifikasi lokal.** Filter dan tren memakai kalender WIB. Rentang 7 hari mencakup hari ini dan enam hari sebelumnya. Backend menyaring timestamp check-in dengan batas akhir eksklusif sehingga data lama tetap ikut kalender yang benar. 39 tes backend, tes batas WIB frontend, dan TypeScript lulus.

**Browser dan kode · A-03, A-04.** Pada **10 Desember 2026 pukul 00.30 WIB**, pilihan Hari Ini mengirim `date_from=2026-12-09&date_to=2026-12-09`. Pembentukan tanggal menggunakan `toISOString()`. Selain itu, pilihan 7 Hari Terakhir mengurangi tujuh hari lalu memasukkan tanggal awal dan akhir, sehingga mencakup delapan tanggal, dan tanggal kunjungan disimpan berdasarkan hari UTC. Gunakan satu kalender operasional di frontend dan backend, tetapkan definisi rentang inklusif, dan uji data sekitar pergantian hari serta bulan. [Rentang pengunjung, baris 87–102][fe-visitor-analytics] · [Rentang kandang, baris 138–147 dan 166–178][fe-exhibit-analytics] · [Penyimpanan tanggal kunjungan, baris 24–31][be-sessions] · [Filter backend, baris 230–276 dan 624–660][be-analytics]

### AUD-09 · Skor profil dan riwayat untuk sesi yang sama bisa berbeda

**Status perbaikan — Selesai dan terverifikasi lokal.** Riwayat dan grafik memakai skor sesi dari API. Sesi yang sama dengan skor ringkasan memakai nilai tersimpan, sesi lain memakai kalkulator backend. Media favorit dikirim dan skor retensi kosong diberi tanda tidak tersedia. 27 tes analitik dan TypeScript lulus.

**Browser dan kode · A-05.** Pada fixture satu sesi, profil menampilkan **29**, sedangkan riwayat menampilkan **34**. Riwayat menghitung ulang dengan jumlah klik, jumlah kandang unik, dan anggapan bahwa flag klik interaktif berarti aktivitas lab selesai. Kalkulator backend menggunakan jumlah jenis media, jumlah interaksi serta keberadaan log lab. Kontrak detail juga belum memilih atau mengembalikan `favoriteMedia`, padahal UI membacanya. Sajikan nilai sesi resmi dari backend, gunakan fallback eksplisit saat metrik belum tersedia, dan uji kesetaraan skor untuk kunjungan berulang dan lab tanpa log. [Kalkulator frontend dan pemetaan, baris 75–128 dan 251–282][fe-visitor-detail] · [Kalkulator backend, baris 55–108][be-eis] · [Respons detail EIS, baris 42–111][be-analytics]

### AUD-10 · Shell admin dan beberapa tabel melampaui lebar ponsel

**Status perbaikan — Selesai dan terverifikasi lokal.** Filter dan breadcrumb dapat membungkus ke baris berikutnya. Font ikon dimuat dari layout produksi, dan area gulir tabel tetap dapat difokuskan. Uji ulang Chrome pada lebar 390 dan 1.440 px menunjukkan dokumen tetap selebar viewport. Pada lebar 390 px, area konten shell berukuran 334 px tanpa gulir horizontal pada shell. Editor kuis diuji dalam mode tambah dan edit. Kontrol yang terdampak juga diuji dengan pemuatan font ikon diblokir.

**Browser dan kode · A-02 sampai A-10.** Di lebar **390 px**, sidebar tetap **260 px**. Lebar dokumen terukur **619 px** di dashboard, **1.186 px** di analitik pengunjung, **1.318 px** di daftar kandang dan **1.210 px** di daftar kuis. Mode tambah dan edit kuis mencapai **735 px**. Kontrol utama dapat berada di luar layar dan admin harus menggeser halaman untuk mencapainya. Pada lebar **1.440 px**, rute yang diuji muat tanpa overflow halaman. Gunakan navigasi ringkas yang adaptif, beri konten izin menyusut, dan batasi scroll horizontal ke wilayah tabel. [Shell admin, baris 15–29][fe-shell] · [Sidebar, baris 39–45][fe-sidebar]

### AUD-11 · Gangguan profil sementara mengeluarkan admin

**Status perbaikan — Selesai dan terverifikasi lokal.** Status 401/403 mengakhiri sesi. Gangguan profil sementara mempertahankan sesi dan menyediakan tombol coba lagi. Cookie tanpa token membawa admin ke login. TypeScript lulus.

**Browser dan kode · Semua halaman terlindungi.** Respons `503` dari endpoint profil saat membuka dashboard menyebabkan redirect ke login. Hook menghapus token dan cookie pada semua hasil gagal, termasuk koneksi putus atau server sementara tidak tersedia. Jika cookie dan penyimpanan browser kehilangan sinkronisasi, cabang tanpa token membersihkan cookie lalu layout dapat mengembalikan halaman kosong. Bedakan sesi kedaluwarsa atau akses ditolak dari kegagalan jaringan, sediakan retry, dan pastikan keadaan tanpa sesi memiliki tujuan yang jelas. [Validasi sesi, baris 90–123][fe-auth] · [Layout guard, baris 47–68][fe-admin-layout]

### AUD-12 · Login mengabaikan halaman asal

**Status perbaikan — Selesai dan terverifikasi lokal.** OTP sukses kembali ke rute admin yang diminta, termasuk query. Tujuan valid dibatasi pada rute admin yang dikenal dengan dashboard sebagai bawaan. Tes redirect dan TypeScript lulus.

**Browser dan kode · A-01.** Membuka `/admin/exhibits/1` tanpa sesi mengarah ke login dengan parameter `redirect=/admin/exhibits/1`. Setelah OTP simulasi sukses, halaman selalu membuka dashboard. Admin yang membuka tautan detail harus mencari kandang atau laporan lagi. Gunakan tujuan lokal admin yang valid dan jadikan dashboard tujuan bawaan. [Penetapan redirect, baris 39–45][fe-proxy] · [OTP sukses, baris 98–105][fe-login]

### AUD-13 · Simpan kandang dapat selesai sebelum unggah foto

**Status perbaikan — Selesai dan terverifikasi lokal.** Tambah dan edit kandang menahan simpan selama foto diunggah. Penjagaan ada pada tombol dan handler submit sehingga pengiriman lewat keyboard ikut tertahan. TypeScript dan pemeriksaan diff lulus.

**Browser dan kode · A-08, juga terlihat di kode A-07.** Saat server unggah simulasi ditahan, tombol **Buat Kandang** tetap aktif. Permintaan pembuatan berhasil dengan `imageUrl: null` meski satu unggahan sedang berlangsung. Tombol simpan di detail kandang juga terkunci berdasarkan proses simpan, sementara unggah dikelola oleh status lain. Tahan pengiriman selama unggah atau beri pilihan eksplisit untuk lanjut tanpa foto, lalu uji pembatalan dan retry. [Tambah kandang, baris 110–176, 389–392 dan 466–470][fe-exhibit-new] · [Ubah kandang, baris 333–365 dan 580–599][fe-exhibit-detail]

### AUD-14 · Beberapa kuis global bisa bersaing untuk slot yang sama

**Status perbaikan — Selesai dan terverifikasi lokal.** Database mengizinkan satu kuis global aktif per jenis dan kategori usia. Migrasi mempertahankan ID terbaru aktif dan mengarsipkan duplikat lama tanpa menghapus riwayat. Retensi yang sudah dibuka tetap memakai versi terikat. 125 tes backend dan uji migrasi PostgreSQL sementara lulus.

**Kode · A-09, A-10 dan alur kuis pengunjung.** Admin dapat membuat lebih dari satu kuis global untuk jenis dan kategori usia yang sama. Skema tidak memiliki aturan unik atau status publikasi untuk slot ini, sementara pengambilan kuis dan retensi memakai `findFirst` tanpa aturan pemilihan versi. Kuis baru bisa tersimpan tetapi pengunjung menerima kuis lain, dan pemilihan ulang saat submit retensi tidak terikat ke versi yang pertama dibuka. Tentukan satu versi terbit per slot dan ikat setiap pengerjaan ke versi yang sudah disajikan. [Pembuatan kuis, baris 529–584][be-quiz-create] · [Model Quiz, baris 166–179][be-quiz-model] · [Pemilihan kuis, baris 45–74][be-quiz-fetch] · [Retensi, baris 170–180 dan 263–275][be-retention]

### AUD-15 · Fokus keyboard tetap berada di belakang dialog

**Status perbaikan — Selesai dan terverifikasi lokal.** Konfirmasi, pratinjau kuis, dan form lab memakai dialog native dengan nama aksesibel. ID tetap yang bertabrakan saat beberapa konfirmasi dirender sudah dihapus. Chrome mengonfirmasi fokus awal pada Batal untuk konfirmasi arsip, Tab tetap di dialog saat diuji, dan Escape mengembalikan fokus ke pemicu pada ketiga alur.

**Browser dan kode · A-06, A-09, serta komponen bersama.** Setelah menekan Enter dari tombol hapus, fokus masih berada pada tombol pemicu. Tombol Tab memindahkan fokus ke luar dialog dan dialog tidak ditemukan dengan peran aksesibilitas `dialog`. Escape menutup konfirmasi. Pratinjau kuis merender pertanyaan tetapi juga tidak memiliki peran dialog yang terdeteksi. Gunakan dialog dengan judul yang terbaca, pindahkan fokus ke dalamnya, batasi Tab saat terbuka, dan kembalikan fokus sesudah ditutup. Uji konfirmasi, pratinjau, dan modal Lab Interaktif memakai keyboard. [Konfirmasi bersama, baris 32–40 dan 64–148][fe-modal] · [Pratinjau kuis, baris 75–107][fe-quiz-preview] · [Form lab, baris 287–324][fe-lab-form]

### AUD-16 · Label dan agregasi mencampur periode serta unit pengukuran

**Status perbaikan — Selesai dan terverifikasi lokal.** Dashboard melabeli ringkasan seluruh riwayat dan tren tujuh hari. Sesi terbuka mengikuti filter tanpa batas 15 menit. Ranking dan detail membedakan interaksi dari sesi, dan tabel pengunjung hanya menampilkan skor sesi dalam periode terpilih. 109 tes API dan TypeScript lulus.

**Kode · A-02, A-03, A-04, A-07.** Dashboard menyebut ringkasan hari ini, tetapi memanggil API tanpa tanggal. Sesi “Live” hanya dihitung selama 15 menit pertama sejak check-in dan tidak mengikuti filter tanggal atau umur, sehingga kunjungan yang masih aktif bisa hilang dari kartu. Daftar “Kandang Terpopuler” diurutkan berdasarkan rata-rata durasi. Nilai “Total Pengunjung” pada statistik detail kandang menghitung baris interaksi, sementara tren kandang menghitung sesi unik. Daftar pengunjung mengambil kunjungan dari periode terpilih tetapi dapat menampilkan EIS terbaru dari periode lain. Beri label periode dan unit pada setiap kartu, lalu samakan kontrak query dengan arti label. [Dashboard, baris 31–36, 95–113 dan 161–165][fe-dashboard] · [Agregasi dan ranking, baris 280–357, 624–695 dan 734–752][be-analytics] · [Hitung detail kandang, baris 293–296][be-exhibit-stats]

### AUD-17 · Paginasi bisa tertinggal pada halaman kosong

**Status perbaikan — Selesai dan terverifikasi lokal.** Daftar kandang, kuis, dan pengunjung membatasi halaman yang ditampilkan pada jumlah halaman yang masih tersedia. Ganti periode pengunjung kembali ke halaman pertama. Uji Chrome memastikan tombol halaman 2 dapat diklik dan arsip satu-satunya kuis di halaman tersebut menampilkan kembali halaman 1.

**Browser dan kode · A-04, A-06, A-09.** Setelah kuis keenam yang merupakan satu-satunya item halaman 2 dihapus dengan respons simulasi, tabel menampilkan **Tidak ada kuis yang ditemukan** meski lima kuis masih ada di halaman 1. Pola indeks halaman yang sama terlihat pada pemuatan ulang daftar kandang dan perubahan periode pengunjung. Sesuaikan halaman aktif ke rentang valid saat data diterima, dan uji halaman terakhir setelah mutasi atau penggantian periode. [Paginasi pengunjung, baris 158–197][fe-visitor-analytics] · [Paginasi dan mutasi kandang, baris 70–128][fe-exhibits-hook] · [Paginasi kuis, baris 100–111][fe-quizzes-hook] · [Hapus kuis dan pemuatan ulang, baris 63–78][fe-quizzes]

## Prioritas rendah

### AUD-18 · Gangguan membuka editor kuis sulit dipulihkan

**Status perbaikan — Selesai dan terverifikasi lokal.** Editor membedakan kuis yang hilang dan gangguan sementara, menyediakan coba lagi, serta mempertahankan navigasi kembali. Daftar kandang punya status muat dan retry sendiri. Kandang nonaktif yang masih terkait tetap terlihat. TypeScript lulus.

**Browser dan kode · A-10.** Saat detail kuis mengembalikan `404`, editor segera kembali ke daftar dan pesan hanya muncul sebagai toast. Jalur `503` melakukan pengalihan yang sama. Gagal mengambil daftar kandang juga membuat pilihan kuis spesifik kandang kosong tanpa petunjuk pemulihan. Tambahkan status yang membedakan kuis hilang dan layanan gagal, tombol coba lagi untuk gangguan sementara, dan pesan khusus pada pemilih kandang. [Pemuatan master kandang dan detail kuis, baris 76–137][fe-quiz-editor]

### AUD-19 · Pengambilan data tidak seimbang dengan kebutuhan tiap layar

**Status perbaikan — Selesai dan terverifikasi lokal.** Topbar memakai profil dari layout. Daftar kandang, kuis, dan pengunjung memakai paginasi server. Soal diambil saat pratinjau, dan ekspor pengunjung meminta seluruh hasil hanya saat dipilih. Agregat analitik memakai pengelompokan lintas kandang dan indeks query utama. 237 tes backend, TypeScript, dan sembilan migrasi di PostgreSQL sementara lulus. Latensi dengan data produksi belum diukur.

**Browser dan kode · A-02 sampai A-07, A-09.** Satu pemuatan dashboard memicu dua `GET /users/profile` karena layout dan topbar masing-masing meminta profil. Daftar kuis membawa seluruh isi soal dan kunci jawaban yang diperlukan pratinjau meski tabel hanya menampilkan satu halaman. Daftar kandang dan pengunjung juga memuat seluruh hasil sebelum paginasi di browser. Di backend dashboard, setiap kandang teratas memicu delapan hitungan interaksi, diikuti beberapa agregasi berurutan. Ini adalah risiko skalabilitas dari struktur kode. Ukuran produksi dan latensi belum diukur. Pakai profil dari layout, batasi payload daftar, dan ukur jumlah serta durasi kueri sebelum menggabungkan agregasi. [Layout, baris 15–17][fe-admin-layout] · [Topbar, baris 18–31][fe-topbar] · [Payload daftar kuis, baris 600–640][be-quiz-create] · [Kueri analitik, baris 342–539 dan 624–695][be-analytics]

### AUD-20 · Lint, script tes Windows dan spesifikasi admin tertinggal

**Status perbaikan — Selesai dan terverifikasi lokal.** `npm test` backend dapat dijalankan di Windows dan lulus 237 tes. Lint frontend dan build produksi lokal lulus. SOP-14 diselaraskan dengan API daftar dan edit kuis, edit kandang, serta enam tab detail kandang. Uji Chrome dengan API simulasi mengonfirmasi editor kuis dan form kandang mengirim PUT serta menampilkan hasil.

**Perintah dan kode · Lintas proyek.** Lint `src` menghasilkan **98 error dan 31 warning**. Dari jumlah itu, **76 error dan 21 warning** berada di rute, komponen, hooks atau service admin yang dihitung. `npm test` backend gagal di Windows karena sintaks assignment `NODE_OPTIONS`, sehingga tes dijalankan langsung dengan Node. Spesifikasi admin masih menyebut API daftar kuis dan update kandang belum tersedia, walaupun kedua operasi sudah memiliki rute dan dipakai UI. Benahi perintah verifikasi lintas platform dan sinkronkan bagian dokumentasi yang memandu operasi admin. [Script backend, baris 9–14][be-package] · [Rute admin, baris 65–73 dan 120–145][be-admin-routes] · [Spesifikasi admin, bagian A-07 dan A-09][fe-admin-spec]

## Verifikasi dan batas audit

Perubahan backend tersedia pada [commit perbaikan audit](https://github.com/rahmatrafii/EIS-Enggine/commit/616477a0d320a4b1bd1f6bef17038ae734ad3177).

| Pemeriksaan | Hasil |
| --- | --- |
| Inventaris rute frontend | Build mencantumkan 10 rute admin. Editor kuis satu rute dinamis dengan dua skenario browser, `new` dan edit dengan ID. |
| `npm run build` dan `tsc --noEmit --incremental false` frontend | Keduanya exit 0. Next.js memberi peringatan inferensi root karena beberapa lockfile. |
| `npm run lint` dan lint khusus `src` | Lint penuh melaporkan **123 error, 35 warning**, termasuk keluaran Next.js dalam subfolder. Lint `src` melaporkan **98 error, 31 warning**. Keduanya exit 1. |
| Jest backend | **8 suite dan 222 tes lulus**. Prisma disimulasikan oleh suite yang dijalankan. Dependensi native resolver yang hilang dipasang di direktori sementara dan dipakai via `NODE_PATH`. |
| Browser | Chrome lokal pada 1.440 × 900 dan 390 × 844. Semua layar admin dan 6 tab detail kandang dibuka dengan fixture. Skenario tambahan meliputi OTP simulasi, redirect, kegagalan profil dan filter, ekspor CSV, validasi form, keyboard dialog, perbedaan skor, simpan saat unggah tertunda, aktif/nonaktif kandang, edit kandang dan kuis, serta hapus pada halaman terakhir daftar kuis. |
| Database | Empat migrasi diterapkan di PostgreSQL sementara melalui PGlite. Relasi diuji untuk perubahan judul dengan penggantian soal, hapus kuis, dan hapus permanen kandang menggunakan data sintetis. |
| Alur di luar admin | Tes backend juga mencakup pengguna, sesi, tracking, lab, kuis, retensi dan analitik. Kode pengunjung ditelusuri di titik yang bergantung pada perubahan admin. Pemeriksaan visual setiap halaman pengunjung di luar cakupan browser ini. |

Snapshot audit menggunakan working tree lokal frontend berbasis `bd97e2c` dan backend berbasis `82f14b0`, termasuk perubahan lokal yang sudah ada saat audit. Pengiriman email OTP, unggahan Cloudinary, gateway dan data produksi belum diuji. Dampak keamanan dinilai dari jalur kode. Pengukuran aksesibilitas mencakup keyboard dan semantik dialog yang disebutkan, sementara pengujian pembaca layar dan lintas browser belum dilakukan.

Setelah melindungi riwayat dan jalur akses, urutan pengerjaan yang disarankan adalah memulihkan keandalan angka analitik dan CSV, lalu memperbaiki alur kerja pada layar sempit dan penggunaan keyboard. Validasi ulang dengan fixture yang memiliki beberapa kunjungan, beberapa versi kuis, serta periode yang melewati pergantian hari WIB.

[fe-admin-spec]: ./SOP-14-page-specs-admin.md
[fe-admin-layout]: <https://github.com/rahmatrafii/EIS-frontend/blob/bd97e2c/src/app/(admin)/layout.tsx>
[fe-login]: <https://github.com/rahmatrafii/EIS-frontend/blob/bd97e2c/src/app/(admin-auth)/admin/login/page.tsx>
[fe-dashboard]: <https://github.com/rahmatrafii/EIS-frontend/blob/bd97e2c/src/app/(admin)/admin/dashboard/page.tsx>
[fe-exhibit-analytics]: <https://github.com/rahmatrafii/EIS-frontend/blob/bd97e2c/src/app/(admin)/admin/analytics/exhibits/page.tsx>
[fe-visitor-analytics]: <https://github.com/rahmatrafii/EIS-frontend/blob/bd97e2c/src/app/(admin)/admin/analytics/visitors/page.tsx>
[fe-visitor-detail]: <https://github.com/rahmatrafii/EIS-frontend/blob/bd97e2c/src/app/(admin)/admin/analytics/visitors/[user_id]/VisitorDetailContent.tsx>
[fe-exhibits]: <https://github.com/rahmatrafii/EIS-frontend/blob/bd97e2c/src/app/(admin)/admin/exhibits/page.tsx>
[fe-exhibit-new]: <https://github.com/rahmatrafii/EIS-frontend/blob/bd97e2c/src/app/(admin)/admin/exhibits/new/page.tsx>
[fe-exhibit-detail]: <https://github.com/rahmatrafii/EIS-frontend/blob/bd97e2c/src/app/(admin)/admin/exhibits/[id]/ExhibitDetailContent.tsx>
[fe-quizzes]: <https://github.com/rahmatrafii/EIS-frontend/blob/bd97e2c/src/app/(admin)/admin/quizzes/page.tsx>
[fe-quiz-editor]: <https://github.com/rahmatrafii/EIS-frontend/blob/bd97e2c/src/app/(admin)/admin/quizzes/[quiz_id]/page.tsx>
[fe-visitor-exhibit]: <https://github.com/rahmatrafii/EIS-frontend/blob/bd97e2c/src/app/(visitor)/exhibit/[exhibit_id]/ExhibitDetailContent.tsx>
[fe-exhibit-table]: https://github.com/rahmatrafii/EIS-frontend/blob/bd97e2c/src/components/admin/ExhibitTable.tsx
[fe-modal]: https://github.com/rahmatrafii/EIS-frontend/blob/bd97e2c/src/components/ui/ConfirmModal.tsx
[fe-lab-form]: https://github.com/rahmatrafii/EIS-frontend/blob/bd97e2c/src/components/admin/LabGameFormModal.tsx
[fe-quiz-preview]: https://github.com/rahmatrafii/EIS-frontend/blob/bd97e2c/src/components/admin/QuizPreviewModal.tsx
[fe-shell]: https://github.com/rahmatrafii/EIS-frontend/blob/bd97e2c/src/components/layout/admin/AdminShell.tsx
[fe-sidebar]: https://github.com/rahmatrafii/EIS-frontend/blob/bd97e2c/src/components/layout/admin/Sidebar.tsx
[fe-topbar]: https://github.com/rahmatrafii/EIS-frontend/blob/bd97e2c/src/components/layout/admin/Topbar.tsx
[fe-auth]: https://github.com/rahmatrafii/EIS-frontend/blob/bd97e2c/src/hooks/admin/useAdminAuth.ts
[fe-exhibits-hook]: https://github.com/rahmatrafii/EIS-frontend/blob/bd97e2c/src/hooks/admin/useAdminExhibits.ts
[fe-quizzes-hook]: https://github.com/rahmatrafii/EIS-frontend/blob/bd97e2c/src/hooks/admin/useAdminQuizzes.ts
[fe-proxy]: https://github.com/rahmatrafii/EIS-frontend/blob/bd97e2c/src/proxy.ts
[be-package]: https://github.com/rahmatrafii/EIS-Enggine/blob/82f14b0/package.json
[be-quiz-create]: https://github.com/rahmatrafii/EIS-Enggine/blob/82f14b0/src/services/admin.service.js#L529
[be-quiz-update]: https://github.com/rahmatrafii/EIS-Enggine/blob/82f14b0/src/services/admin.service.js#L752
[be-hard-delete]: https://github.com/rahmatrafii/EIS-Enggine/blob/82f14b0/src/services/admin.service.js#L900
[be-exhibit-stats]: https://github.com/rahmatrafii/EIS-Enggine/blob/82f14b0/src/services/admin.service.js#L280
[be-submit]: https://github.com/rahmatrafii/EIS-Enggine/blob/82f14b0/src/services/quizzes.service.js#L151
[be-quiz-fetch]: https://github.com/rahmatrafii/EIS-Enggine/blob/82f14b0/src/services/quizzes.service.js#L45
[be-attempt-schema]: https://github.com/rahmatrafii/EIS-Enggine/blob/82f14b0/prisma/schema.prisma#L200
[be-quiz-model]: https://github.com/rahmatrafii/EIS-Enggine/blob/82f14b0/prisma/schema.prisma#L166
[be-migration]: https://github.com/rahmatrafii/EIS-Enggine/blob/82f14b0/prisma/migrations/20260516061951_init/migration.sql#L228
[be-users-routes]: https://github.com/rahmatrafii/EIS-Enggine/blob/82f14b0/src/routes/users.routes.js#L19
[be-admin-routes]: https://github.com/rahmatrafii/EIS-Enggine/blob/82f14b0/src/routes/admin.routes.js#L65
[be-otp]: https://github.com/rahmatrafii/EIS-Enggine/blob/82f14b0/src/utils/otpGenerator.js
[be-admin-validator]: https://github.com/rahmatrafii/EIS-Enggine/blob/82f14b0/src/validators/admin.validator.js#L43
[be-users]: https://github.com/rahmatrafii/EIS-Enggine/blob/82f14b0/src/services/users.service.js#L55
[be-analytics]: https://github.com/rahmatrafii/EIS-Enggine/blob/82f14b0/src/services/analytics.service.js
[be-sessions]: https://github.com/rahmatrafii/EIS-Enggine/blob/82f14b0/src/services/sessions.service.js#L24
[be-eis]: https://github.com/rahmatrafii/EIS-Enggine/blob/82f14b0/src/utils/eisCalculator.js#L55
[be-retention]: https://github.com/rahmatrafii/EIS-Enggine/blob/82f14b0/src/services/retention.service.js#L170
