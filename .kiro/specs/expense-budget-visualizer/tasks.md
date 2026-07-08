# Implementation Plan: Expense Budget Visualizer

## Overview

Implementasi aplikasi web satu halaman (SPA) menggunakan HTML/CSS/Vanilla JavaScript dengan Chart.js via CDN. Mengikuti pola Data → Compute → Render: setiap perubahan state memanggil `renderAll()` yang memperbarui balance, list transaksi, dan pie chart sekaligus. Semua data persisten di `localStorage`.

Struktur file wajib:
- `index.html` — struktur halaman
- `css/style.css` — semua styling
- `js/script.js` — semua logika

---

## Tasks

- [ ] 1. Buat struktur HTML lengkap (`index.html`)
  - Buat file `index.html` di root dengan struktur: `<header>` (judul + tombol theme toggle), `<main>` berisi section balance (`#balance-section`, `#balance-display`), section form (`#form-section`: input item name, input amount, select category, input threshold, tombol "Add Transaction", paragraf `#error-message`), section sort (`#sort-section`: select `#sort-control` dengan 4 opsi), section list (`#list-section`: ul `#transaction-list`, paragraf `#empty-message`), section chart (`#chart-section`: canvas `#pie-chart`, paragraf `#chart-empty-message`)
  - Sertakan CDN Chart.js (`https://cdn.jsdelivr.net/npm/chart.js@4`) sebelum tag `<script src="js/script.js">`
  - Sertakan `<link>` ke `css/style.css` di `<head>`
  - Tambahkan inline `<script>` paling awal di `<head>` untuk membaca `localStorage.getItem('theme')` dan menerapkan class `dark` ke `<body>` sebelum render — mencegah flash of wrong theme (Requirements 8.4, 5.5)
  - _Requirements: 1.1, 2.1, 2.2, 3.1, 4.1, 6.1, 7.1, 8.1_

- [ ] 2. Buat styling responsif lengkap (`css/style.css`)
  - Definisikan CSS custom properties di `:root`: `--bg-primary`, `--bg-secondary`, `--text-primary`, `--text-secondary`, `--accent` (#4f46e5), `--danger` (#ef4444), `--highlight-bg`, `--highlight-border`, `--border`; override semua variabel di `body.dark` untuk dark theme
  - Buat layout dua kolom (kiri: form + list; kanan: balance + chart) menggunakan CSS Grid/Flexbox; mobile-first — satu kolom di lebar < 768px, dua kolom di ≥ 768px; pastikan tidak ada horizontal scroll di lebar 320px
  - Styling komponen: `.transaction-item` (card dengan border), `.transaction-item--highlight` (border + teks merah menggunakan `--danger`), `.transaction-item__name`, `.transaction-item__amount`, `.transaction-item__category` (badge), `.transaction-item__delete` (tombol merah kecil)
  - Styling form: input, select, button dengan `--accent` sebagai warna utama; `.error-message` dengan warna merah; `.hidden` dengan `display: none`
  - Styling balance: `.balance-display` — angka besar, menonjol di atas halaman
  - Tambahkan animasi subtle: transisi `color`, `background-color`, `border-color` selama 200ms untuk pergantian theme; transisi `opacity` saat item ditambah/dihapus
  - _Requirements: 2.1, 3.1, 7.2, 7.3, 8.5, 8.6, 9.2_

- [ ] 3. Implementasi logika inti JavaScript (`js/script.js`)
  - Deklarasikan state global: `let transactions = []`, `let currentSort = 'default'`, `let threshold = 50`, `let theme = 'light'`, `let pieChartInstance = null`
  - **Storage functions**: `saveTransactions()`, `loadTransactions()` (dengan try/catch untuk JSON korup → kembalikan `[]` + tampilkan error, Requirements 5.3), `saveThreshold(value)`, `loadThreshold()`, `saveTheme(value)`, `loadTheme()` — semua fungsi storage dibungkus try/catch; jika `localStorage` tidak tersedia, app berjalan in-memory dan tampilkan warning sekali (Requirements 5.6)
  - **Validation**: `validateTransactionInput(name, amountStr, category)` → `{ valid: boolean, errors: string[] }` — cek: name tidak boleh kosong/whitespace-only (Requirements 1.6), amount harus angka positif > 0 dan ≤ 999_999_999 (Requirements 1.5), category harus salah satu dari Food/Transport/Fun
  - **Compute / pure functions**: `computeTotal(txList)` → number, `computeCategoryTotals(txList)` → array `{category, total}` hanya untuk kategori yang punya transaksi (Requirements 4.6), `sortTransactions(txList, sortMode)` → array baru terurut tanpa mutasi asli (Requirements 6.2–6.5), `isHighlighted(tx, thresholdValue)` → boolean (`amount > threshold`), `formatCurrency(amount)` → string `$X,XXX.XX` atau `-$X.XX` (Requirements 2.1, 3.1)
  - **Action functions**: `addTransaction(name, amount, category)` — buat objek `{id, name, amount, category, timestamp}`, push ke `transactions`, `saveTransactions()`, `renderAll()`, reset form (Requirements 1.3, 1.4); `deleteTransaction(id)` — filter `transactions`, `saveTransactions()`, `renderAll()` (Requirements 2.3, 5.1); `changeSortMode(mode)` — update `currentSort`, `renderAll()`; `changeThreshold(value)` — update `threshold`, `saveThreshold()`, `renderAll()`; `toggleTheme()` — toggle `theme`, `saveTheme()`, `applyTheme()`
  - **Render functions**: `renderAll()` memanggil `renderBalance()`, `renderTransactionList()`, `renderChart()`; `renderBalance()` memperbarui teks `#balance-display` dengan `formatCurrency(computeTotal(transactions))` (Requirements 3.1–3.4); `renderTransactionList()` membangun ulang `#transaction-list` menggunakan `sortTransactions()` + `createTransactionElement()`, tampilkan/sembunyikan `#empty-message` (Requirements 2.1–2.4, 6.6); `createTransactionElement(tx)` → `<li>` dengan class `transaction-item` + modifier `--highlight` jika `isHighlighted(tx, threshold)` (Requirements 7.2, 7.3); `applyTheme()` toggle class `dark` pada `<body>`, update label tombol toggle
  - **Event listeners** via `attachEventListeners()`: klik `#add-btn` → `handleAddTransaction()` (baca form, validasi, tampilkan error atau panggil `addTransaction()`); event delegation `click` pada `#transaction-list` → `handleDeleteTransaction(event)` cari `data-id`; `change` pada `#sort-control` → `handleSortChange()`; `input` pada `#threshold-value` → `handleThresholdChange()`; `click` pada `#theme-toggle` → `toggleTheme()`
  - **Init**: `function init()` → `theme = loadTheme()` → `applyTheme()` → `transactions = loadTransactions()` → `threshold = loadThreshold()` → `renderAll()` → `attachEventListeners()`; `document.addEventListener('DOMContentLoaded', init)`
  - _Requirements: 1.2–1.6, 2.1–2.5, 3.1–3.5, 5.1–5.6, 6.1–6.7, 7.1–7.5, 8.1–8.7, 9.3_

- [ ] 4. Integrasi Chart.js — pie chart per kategori
  - Implementasikan `renderChart()` sesuai pola destroy → recreate: cek `typeof Chart === 'undefined'` sebagai guard CDN failure → sembunyikan canvas, tampilkan pesan fallback (Requirements 9.5); jika `transactions` kosong → destroy instance lama, sembunyikan canvas, tampilkan `#chart-empty-message` (Requirements 4.4); jika ada data → destroy instance lama jika tidak null, buat `new Chart(ctx, { type: 'pie', ... })` dengan data dari `computeCategoryTotals(transactions)`
  - Definisikan `const CATEGORY_COLORS = { Food: '#4f46e5', Transport: '#10b981', Fun: '#f59e0b' }` dan `getCategoryColors(categories)` untuk warna konsisten (Requirements 4.2)
  - Konfigurasi Chart.js options: `plugins.legend` dengan `position: 'bottom'`; `plugins.tooltip.callbacks.label` menampilkan `formatCurrency(value) (XX.X%)` dengan persentase 1 desimal (Requirements 4.1); pastikan chart memiliki `responsive: true` agar menyesuaikan ukuran container
  - `renderChart()` sudah dipanggil dari `renderAll()` — chart otomatis update setiap kali transaksi ditambah/dihapus dalam waktu < 500ms (Requirements 4.3)
  - _Requirements: 4.1–4.6, 9.4, 9.5_

- [ ] 5. Optional Challenges — Sort, Highlight threshold, Dark/Light mode
  - **Sort (Challenge A)**: `sortTransactions()` implementasikan 4 mode — `'default'`: urutkan `timestamp` descending; `'high-to-low'`: `amount` descending, tie-break `timestamp` descending; `'low-to-high'`: `amount` ascending, tie-break `timestamp` descending; `'category-az'`: `category.toLowerCase()` ascending, tie-break `timestamp` descending. Sort dropdown `#sort-control` menampilkan pilihan: "Default", "Amount (Tinggi ke Rendah)", "Amount (Rendah ke Tinggi)", "Category (A-Z)" (Requirements 6.1–6.7)
  - **Highlight threshold (Challenge B)**: `isHighlighted(tx, threshold)` mengembalikan `true` jika `tx.amount > threshold`; `createTransactionElement()` menambah class `transaction-item--highlight` jika highlighted; input `#threshold-value` menampilkan nilai threshold saat ini; `handleThresholdChange()` validasi input numerik positif lalu panggil `changeThreshold()` yang update state + `saveThreshold()` + `renderAll()`; default threshold 50 (Requirements 7.1–7.5)
  - **Dark/Light mode (Challenge C)**: `toggleTheme()` toggle antara `'light'` dan `'dark'`; `applyTheme()` tambah/hapus class `dark` dari `document.body` dan update label `#theme-toggle`; `saveTheme()` simpan ke localStorage key `theme`; script inline di `<head>` (dari Task 1) sudah menangani no-flash (Requirements 8.1–8.7, 5.4–5.5)
  - _Requirements: 6.1–6.7, 7.1–7.5, 8.1–8.7_

- [ ] 6. Polish & konsolidasi final
  - Verifikasi empty states: saat list kosong tampilkan `#empty-message`; saat chart kosong tampilkan `#chart-empty-message`; saat Chart.js CDN gagal tampilkan pesan alternatif di `#chart-empty-message` (Requirements 2.4, 4.4, 9.5)
  - Verifikasi format currency konsisten di seluruh UI: `formatCurrency()` menghasilkan format `$1,234.50` (pemisah ribuan, 2 desimal, simbol `$`); nilai negatif menghasilkan `-$5.00` (Requirements 2.1, 3.1)
  - Pastikan aksesibilitas dasar: semua `<input>` dan `<select>` memiliki `<label>` yang terasosiasi; tombol memiliki teks yang deskriptif; error message dapat dibaca screen reader (gunakan `role="alert"` pada `#error-message`)
  - Pastikan responsif di lebar 320px: tidak ada horizontal scroll, semua elemen interaktif dapat diklik/ditap, teks tidak terpotong (Requirements 9.2)
  - Cek tidak ada `console.error` yang tidak ditangani: semua operasi localStorage dibungkus try/catch, CDN failure ditangani gracefully (Requirements 9.1)
  - _Requirements: 1.2, 2.4, 3.4, 4.4, 9.1, 9.2, 9.5_

---

## Notes

- Tidak ada file test — sesuai constraints NFR-1
- Struktur file wajib: `index.html`, `css/style.css`, `js/script.js` — tidak lebih
- Setiap task membangun di atas task sebelumnya; Task 3 adalah inti terbesar dan harus diselesaikan sebelum Task 4
- Task 5 (Optional Challenges) secara teknis sudah terintegrasi dalam Task 3 dan 4, task ini memastikan semua fitur opsional terhubung dan berfungsi end-to-end
- Task 6 adalah lapisan verifikasi — tidak menambah fitur baru, hanya memastikan kualitas dan konsistensi

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1"] },
    { "id": 1, "tasks": ["2", "3"] },
    { "id": 2, "tasks": ["4", "5"] },
    { "id": 3, "tasks": ["6"] }
  ]
}
```
