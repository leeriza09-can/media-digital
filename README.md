# MEDIA DIGITAL — Kalender Konten & Laporan Tim Media

Website **MEDIA DIGITAL** untuk perencanaan konten media sosial, kalender 12 minggu, bank ide (*Idea Brain Dump*), serta laporan kinerja dan persetujuan konten bagi **Tim Media** dan **Kepala**.

## Fitur Utama

- **Laporan Kepala (`ReportView`)**: Ringkasan KPI publikasi, persentase realisasi unggahan, distribusi *Status*, *Content Pillar*, *Format*, dan *Goal*, antrean review & persetujuan Kepala, cetak/simpan PDF laporan dengan kop & kolom tanda tangan, serta export CSV.
- **Jadwal Konten (`ScheduleView`)**: Tabel kalender konten lengkap (`#`, `Content Pillar`, `Format`, `Goal`, `Idea`, `Date`, `Time`, `Status`, `Review Kepala`, `Caption`, `CTA`, `Hashtags`, 1-klik `Copy/Paste`, `Notes`, `Custom Text 2`, dan 7 kolom ceklis).
- **Kalender 12 Minggu (`Calendar12WeeksView`)**: Tampilan visual *Week 1–12* lengkap dengan pengaturan `Set Calendar Start Date`, `Highlight Date`, `Add extra space between lines`, batas karakter ide, dan sinkronisasi `Other Important Dates`.
- **Detail Postingan (`SpecificPostView`)**: Tampilan fokus per nomor postingan dengan teks *Copy/Paste* otomatis siap unggah, ceklis publikasi, dan panel persetujuan Kepala.
- **Tanggal Penting (`ImportantDatesView`)**: Pencatatan agenda penting lembaga yang terhubung langsung ke kalender dan laporan.
- **Idea Brain Dump (`BrainDumpView`)**: Bank ide konten beserta tautan inspirasi, status *Used*, dan tombol 1-klik untuk memindahkan ide ke Jadwal Konten.
- **Pengaturan & Tim (`SettingsView`)**: Konfigurasi master *Content Pillar*, *Format*, *Goal*, *Status*, label kolom kustom, 7 label ceklis, batas karakter ide, serta undangan anggota **Tim Media** dan **Kepala**.

## Menjalankan Secara Lokal

```bash
bun install
bun run dev
```

Build produksi dan jalankan server Node.js:

```bash
bun run build
npm start
```
