# Laporan Meta Ads – Za Wellness Clinic Palembang

Dashboard laporan bulanan iklan Meta, disusun oleh PT FuturaLabs Berkah Teknologi.
Situs statis (HTML + CSS + JS, tanpa build). Setiap bulan cukup menambah **satu file data**.

## Struktur

```
index.html          kerangka halaman
style.css           tampilan
app.js              membaca data dan menyusun dashboard
data/months.json    daftar bulan (terbaru paling atas)
data/2026-12.json   Bulan ke-2 · 20 Nov – 20 Des 2026
data/2026-11.json   Bulan ke-1 · 21 Okt – 19 Nov 2026
bulan-1.html        tautan lama, dialihkan ke ./#2026-11
```

Setiap bulan bisa dibuka langsung dengan alamat `/#<id>`, misalnya `/#2026-11`.

## Menambah laporan bulan baru

1. Salin `data/2026-12.json` menjadi `data/2027-01.json` (nama file = `id`).
2. Ganti isinya dengan data bulan baru.
3. Tambahkan bulan itu di **paling atas** `data/months.json`:
   `{"id": "2027-01", "label": "Bulan ke-3 · 21 Des 2026 – 20 Jan 2027"}`
4. Commit dan push ke `main`. Vercel otomatis memperbarui situs.

Perbandingan "vs bulan lalu" dihitung otomatis dari bulan berikutnya di daftar `months.json`.

## Isi file data bulanan

Wajib:

| Kolom | Isi |
|---|---|
| `id`, `no`, `title` | `"2027-01"`, `3`, `"Bulan ke-3"` |
| `period` | `{"start": "2026-12-21", "end": "2027-01-20", "days": 31}` |
| `objective` | Tujuan kampanye |
| `headline`, `lead` | Judul temuan utama dan satu paragraf ringkasannya |
| `owner` | 3 kartu `{q, a, p, hot?}`: pertanyaan, jawaban singkat, penjelasan |
| `meta` | `{spend, chats, impressions, link_clicks?}` dari Ads Manager |
| `campaigns` | `[{name, status, spend, chats, role?, budget?}]` |
| `ads` | `[{name, campaign, status, spend, chats, impressions, link_clicks? atau reach?, first?, last?}]` |
| `recommendations` | Daftar kalimat rekomendasi |
| `notes` | Sumber data, tampil di kaki halaman |

Opsional (bagian hanya muncul jika diisi):

| Kolom | Bagian di dashboard |
|---|---|
| `compare_notes` | Penjelasan di samping perbandingan bulan lalu `[{t, x}]` |
| `tracking` | Pelacakan closing dari ZA Tracker: `window`, `tracker_start`, `segments`, `funnel {meta_chats, coverage, patients, revenue, spend}`, `codes` (baris: `[kode, nama, biaya, chat Meta, dicatat admin, pasien, omzet]`), `note` |
| `daily`, `phases` | Grafik chat harian `[{date, chats, spend}]` dan rata-rata per fase `[{from, to, label, note, hot?}]` (indeks hari) |
| `insights` | Insight bernomor `[{t, x}]` |
| `followups` | Tindak lanjut rekomendasi bulan lalu `[{t, s, k, x}]`, `k` = `ok` / `warn` / `off` / `bad` |
| `topup` | Rekonsiliasi top up `{amount, spend, tax, balance, notes}` |
| `watch` | Hal yang diawasi `[{t, x}]` |

ROAS dan biaya per pasien dihitung otomatis dari `tracking.funnel` (`revenue ÷ spend`). Isi `spend` dengan biaya iklan pada rentang yang sama dengan omzet yang tercatat.
