# Portofolio Ardansyah Falah

Halaman utama berbahasa Inggris menampilkan studi kasus NOMAD Pocket, enam proyek, keahlian teknis, pengalaman kerja dan kontak. Website menggunakan HTML, CSS dan JavaScript dengan font lokal. Halaman kursus Komunitech, materi belajar dan CV lengkap tetap mengikuti berkas asli.

## Pratinjau

Ekstrak arsip ke folder kosong. Buka index.html di folder utama atau komunitech/index.html untuk katalog kursus. Paket ini berisi 80 file, termasuk 35 file di dalam komunitech/. File index.html, style.css, script.js, motion.css dan motion.js berada di folder utama.

## Interaksi halaman utama

- Pilih **Case study** atau tautan NOMAD Pocket di paragraf pembuka. Gulir untuk menelusuri tiga bab, atau pilih langsung **Offline setup**, **Sources**, dan **Calculations**. Tombol panah kiri dan kanan dapat digunakan saat fokus berada di tombol bab.
- **Sources** dan **Calculations** menggunakan data ilustratif yang dihitung di browser. Ilustrasi USB adalah render konsep. Pilih **Watch demo** untuk melihat rekaman aplikasi v0.4 dalam bahasa Indonesia.
- Ikon gelombang di sebelah **Download CV** menjeda atau melanjutkan animasi. Pilihan ini tersimpan lokal jika browser mengizinkan. Pengaturan sistem untuk mengurangi gerakan menonaktifkan animasi secara otomatis.
- Saat layar terlalu pendek atau animasi dinonaktifkan, tombol bab tetap berfungsi dan panel tidak ditahan selama gulir. Jika JavaScript tidak berjalan, ketiga bab tersusun vertikal dan video dapat dibuka langsung.
- Klik bahasa di bawah profil untuk melihat proyek terkait. Pilih **Show all projects** atau **All languages** untuk menghapus filter.

## Memperbarui GitHub Pages

1. Ekstrak ZIP ke folder kosong. Salin seluruh isinya ke root repositori `ardanhui.github.io`, termasuk folder tersembunyi `.github/`. File `index.html` harus sejajar dengan `style.css`, `motion.css`, `script.js`, dan `motion.js`. Pertahankan berkas `CNAME` yang sudah ada jika menggunakan domain khusus.
2. Jika sebelumnya memakai portofolio dengan gambar chip, hapus tiga aset lama yang tidak dipakai, yaitu `assets/stack.webp`, `assets/traces.svg`, dan `assets/og-engineering.jpg`. Gambar pratinjau baru ada di `assets/ardansyah-portfolio.jpg`.
3. Gunakan GitHub Actions sebagai sumber deployment di Settings → Pages. Workflow asli `.github/workflows/pages.yml` menerbitkan isi repositori saat ada push ke cabang `main`. Website ini statis dan tidak memerlukan instalasi npm atau proses build.
4. Periksa perubahan sebelum commit dan push. Lihat status di tab Actions, lalu periksa halaman utama, kedua unduhan CV, tautan kursus dan video NOMAD. Jika domain utama berbeda dari `https://ardanhui.site/`, sesuaikan alamat canonical, Open Graph, Twitter dan JSON-LD di `index.html` beserta teks pada gambar pratinjau.

## Memelihara isi

- `index.html` memuat profil dan studi kasus. Setiap kartu `article.project` memuat atribut `data-stack` yang dipakai oleh filter. Untuk menambah bahasa, perbarui juga daftar `data-language`, pilihan `#language-filter`, dan label pada proyek terkait.
- `style.css` memuat desain responsif dan pengaturan cetak. `script.js` menangani navigasi, filter, dialog dan tombol salin alamat email.
- `motion.css` dan `motion.js` mengatur bab NOMAD, simulasi, animasi teks dan gelombang. Aset USB berada di `assets/nomad-drive.webp`. Tidak ada tahap build atau dependensi CDN.
- `cv/Ardansyah-Falah-Engineering-CV.pdf` menjadi unduhan utama. `cv/Ardansyah-Falah-CV-2026.pdf` adalah CV lengkap yang tersedia di bagian Experience.
- `assets/nomad-demo-v0.4.mp4` adalah rekaman versi 0.4. Ringkasan proyek merujuk pada versi 0.7.1 yang tercantum di portofolio sebelumnya.
- Konfigurasi `_redirects` asli dipertahankan untuk hosting yang memakai format tersebut.

## Bahasa dan proyek

Pemetaan mengikuti keterangan proyek di web asli serta CV lengkap. Referensi Rust berasal dari entri repositori RepairDoc pada versi sebelumnya. Tag HTML, CSS, framework dan basis data tampil terpisah dari filter bahasa.

| Bahasa | Proyek |
| --- | --- |
| TypeScript | Komunitech Courses, RepairDoc |
| JavaScript | Creator Quest Platform |
| Python | Publishing Automation, Telegram Automation |
| C# | NOMAD Pocket |
| Rust | RepairDoc |
| PHP | Tema WordPress dalam Publishing Automation |
| Shell | Telegram Automation |
