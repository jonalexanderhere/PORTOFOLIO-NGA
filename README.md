# PORTOFOLIO-NGA

Portofolio interaktif Naura Ghifari Azhar.

Buka `Portofolio-Naura.html` langsung di browser untuk melihat versi luring. Semua font, model, ilustrasi, dan kode tersimpan di file itu.

## Sumber profil

[Portofolio Ghifari Azhar](https://www.ghifariazhar.my.id/) menjadi sumber biografi, rekam jejak, proyek, foto, dan tautan sosial. Nama lengkap mengikuti informasi yang diberikan pemilik. Bagian Alat Interaktif berisi dua demo lokal tambahan. Foto dan gambar proyek tersimpan di folder `public` sehingga tampil saat luring. Membuka tautan proyek dan media sosial memerlukan internet.

## Interaksi

- Klik **Layar penuh** di beranda atau Menu OS, atau tekan **F**. Mode ini memperbesar komputer dan menyediakan menu delapan bagian serta tombol sebelumnya dan berikutnya. Tombol **F** dan **Keluar layar penuh** mengembalikan tampilan biasa. Jika browser tidak mengizinkan layar penuh, tata letak ini tetap menggunakan ruang yang tersedia di tab.

Urutan boot, judul, transisi gulir, panel profil, partikel dan arsip memakai `src/sequence.js`. Transisi perspektif di setiap bagian mengikuti arah gulir melalui `src/transitions.css`. Peramban tanpa dukungan linimasa gulir memakai animasi masuk berbasis waktu. Posisi kamera mengikuti progres gulir. Gerakan model mengikuti kontrol pengunjung.


- Seret model ke segala arah untuk melihatnya 360°. Model mempertahankan sudut saat dilepas. Gunakan tombol panah atau Home ketika objek difokuskan. Pilih **Reset 3D** di beranda untuk memulihkan semua sudut.
- Pilih **Suara** untuk mendengar efek mekanis dan elektronik ketika objek diputar, disket keluar, arsip dibuka, atau bagian baru muncul. Efek suara dibuat di browser dan terpisah dari playlist YouTube.

- Saat membuka beranda, simulasi boot CRT berlangsung sekitar 2,25 detik. Tekan **Lewati intro**, gunakan keyboard, atau gulir untuk langsung masuk. Tautan langsung ke bagian lain dan mode pengurangan gerak melewati intro.
- Transisi antarbagian memakai posisi gulir bawaan browser. Pada layar kecil, resolusi WebGL dibatasi dan dapat diturunkan jika beberapa bingkai terlambat.
- Pilih **Jelajahi profil** untuk mengikuti disket dari komputer sampai bagian Tentang. Saat menggulir manual, ketuk disket atau **Buka profil** di akhir adegan. Kartu identitas memakai tali kain 3D yang mengikuti cincin saat kartu diputar.
- Pilih **Menu OS** atau ketuk layar monitor untuk membuka delapan tujuan. Gunakan angka 0–7, tombol panah dan Enter, atau sentuh pilihan. Escape menutup menu. Guliran menggerakkan komponen model saat memasuki layar. Setelah model diputar manual, sudutnya dipertahankan sampai diatur ulang.
- Pilih **Sertifikat** untuk langsung membuka galeri. Saring menurut kategori, perbesar pratinjau, atau pindah dokumen dengan geser, tombol panah, dan keyboard.
- Di bagian **Arsip prestasi**, pilih kategori dan gunakan panah untuk menelusuri tiga dokumen per halaman. Pilih **Buka folder (25)** untuk mencari nama, acara, atau tahun.
- Ketuk medali untuk memutarnya, map untuk melihat galeri, atau **Send** untuk membuka aplikasi email. Kedua laptop membuka proyek masing-masing.
- Kartrid menampilkan monogram dari [Hunters](https://hunters-bice.vercel.app/). Pilih kartrid untuk membuka situs.
- Pada **Playlist**, pilih kaset untuk memutar urutan enam lagu dari awal atau pilih satu judul. Pemutar YouTube baru dimuat sesudah interaksi. Tombol panah berpindah lagu dan tombol tutup menghentikan pemutaran. Untuk HTML yang dibuka langsung lewat `file://`, pilihan lagu membuka YouTube di tab baru. Musik membutuhkan internet.
- Saat YouTube diputar, panel menampilkan visual berdasarkan waktu putar. **Spektrogram audio** tersedia di peramban yang mendukung berbagi audio tab. Pilih tab situs ini dengan audio aktif. Trek video langsung dihentikan. Audio tab hanya dianalisis secara lokal melalui Web Audio. Hentikan analisis atau tutup pemutar untuk mengakhiri akses.
- Judul dan artis dikirim ke [LRCLIB](https://lrclib.net/docs) saat lagu diputar. Lirik sinkron dipilih bila durasi cocok, dengan lirik teks sebagai cadangan. Negoro Angin memakai referensi teks versi Denny Caknan. Gunakan **Impor LRC** jika versi remix berbeda. LRC disimpan di memori tab sampai halaman dimuat ulang.
- Seret komputer untuk memutar. Gunakan tombol di bawahnya untuk kembali ke sudut semula.
- Klik atau ketuk bodi komputer untuk beralih antara tengkorak piksel, globe, dan sapaan.
- Dengan keyboard, fokuskan komputer lalu gunakan panah kiri dan kanan, Enter, atau Home.
- Tombol suara mengaktifkan efek audio buatan Web Audio. Secara bawaan suara mati.
- WebGL 2 menampilkan model interaktif. Jika tidak tersedia, halaman menampilkan gambar model yang sama. Preferensi pengurangan gerak menghentikan animasi otomatis.

## Arsip

Galeri memuat 25 pratinjau dari dokumen yang diberikan pemilik. Data pribadi tertentu sudah ditutup. Hasil build hanya memuat gambar pratinjau, tanpa tautan ke Drive, dokumen asli, atau tombol unduh. Gambar yang tampil di browser tetap dapat disalin atau ditangkap layar.

Pengakuan Maryland dan NTSB, Live Bug Bounty LappungCTF Vol. 3, serta peran penyusun soal SCTF 2026 dan ITC-TI Darmajaya mengikuti konfirmasi pemilik. Sertifikat LappungCTF Vol. 2 mencatat Juara 5 untuk edisi tersebut.

## Menjalankan dan mengubah

Gunakan Node.js 22.12+ atau 24. Jalankan `npm ci` saat pertama kali menyiapkan proyek dari kode sumber.

| Perintah | Hasil |
| --- | --- |
| `npm run dev` | Server pengembangan lokal |
| `npm run build` | Folder `dist` untuk dipublikasikan di alamat utama situs |
| `npm run preview` | Pratinjau lokal hasil build |
| `npm run standalone` | Perbarui `Portofolio-Naura.html` setelah mengedit kode |
| `npm test` | Uji hasil build dengan Chrome lewat Playwright |
| `node tests/fullscreen.mjs` | Uji layar penuh, navigasi dan mode cadangan pada port 5173 |
| `node tests/terminal.mjs` | Uji navigasi monitor, profil, dan pintasan keyboard di desktop dan ponsel |
| `node tests/boot.mjs` | Uji intro, tautan langsung, pendidikan, dan pengurangan gerak di port 5173 |
| `node tests/phone-speed.mjs` | Ukur interval bingkai di Chrome dengan simulasi ponsel dan perender perangkat lunak |
| `node tests/reel.mjs` | Uji animasi gulir di desktop dan ponsel dengan server pengembangan aktif pada port 5173 |
| `node tests/objects.mjs` | Uji sepuluh objek, interaksi, serta tata letak di port 5173 |
| `node tests/transitions.mjs` | Uji perspektif dua arah, posisi baca, dialog, dan pengurangan gerak di port 5173 |
| `node tests/motion.mjs` | Bandingkan bingkai animasi saat halaman diam dan uji mode pengurangan gerak |
| `node tests/monitor.mjs` | Uji pemutar simulasi, sinkronisasi LRC, dan spektrogram dengan nada uji |
| `node tests/music.mjs` | Uji playlist, tombol pemutar, dan tautan YouTube di port 5173 |
| `node tests/offline.mjs` | Uji HTML tunggal tanpa koneksi |

Edit teks dan kontak di `index.html`. Tampilan terbaru diatur di `src/edition.css`, dengan dasar dari `src/style.css`, `src/effects.css`, dan `src/scroll.css`. Model 3D beserta gerak kameranya berada di `src/studio/`. Data galeri ada di `src/archive.js` dan gambar di `public/arsip/`. Setelah mengubah geometri komputer, jalankan `node tests/poster.mjs` saat server pengembangan aktif pada port 5173 untuk memperbarui gambar cadangan sebelum membuat build baru.

Kedua demo ada di `src/demos.js`. Sidik Berkas menghitung SHA-256 di perangkat pengunjung untuk berkas hingga 50 MB. Anatomi URL menggunakan parser bawaan browser tanpa membuka tautan. Keduanya bekerja tanpa server aplikasi.

Model bagian bawah dibuat dalam `src/studio/models.js`. Satu perender WebGL di `src/studio/exhibits.js` dipakai bersama untuk sepuluh model. Ukuran tampilnya diatur di `src/objects.css`. Jika model atau foto berubah, jalankan `node tests/illustrations.mjs` saat server pengembangan aktif untuk memperbarui gambar cadangan di `src/posters/` sebelum membuat build. Daftar lagu ada di `src/music.js`, latar bergerak di `src/waves.js`, dan desain Hall of Fame, Hunters, serta playlist di `src/experience.css`.

Lisensi Three.js dan font disertakan di `public/LICENSES.txt` serta di dalam file HTML luring.
