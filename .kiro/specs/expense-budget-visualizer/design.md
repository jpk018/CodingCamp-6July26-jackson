# Design Document: Expense Budget Visualizer

## Overview

Expense Budget Visualizer adalah aplikasi web satu halaman (SPA) berbasis HTML/CSS/Vanilla JavaScript tanpa backend. Seluruh logika berjalan di browser, data disimpan di `localStorage`, dan visualisasi pie chart menggunakan Chart.js via CDN.

Arsitektur mengikuti pola **Data → Compute → Render**: setiap perubahan data (tambah/hapus transaksi, ubah sort, ubah threshold, ubah tema) melewati satu jalur tunggal — update state → simpan ke localStorage → re-render seluruh UI. Pola ini sederhana, deterministik, dan mudah di-debug dalam satu file JS.

```
┌──────────────────────────────────────────────────────┐
│                      index.html                      │
│  ┌─────────┐  ┌──────────────┐  ┌─────────────────┐ │
│  │ Header  │  │  Main Left   │  │   Main Right    │ │
│  │ (theme) │  │ (form+list)  │  │ (balance+chart) │ │
│  └─────────┘  └──────────────┘  └─────────────────┘ │
└──────────────────────────────────────────────────────┘
         │                  │                  │
         ▼                  ▼                  ▼
┌─────────────────────────────────────────────────────┐
│                     js/script.js                    │
│  State → Actions → Storage → Render                 │
└─────────────────────────────────────────────────────┘
         │
         ▼
┌─────────────────────────────────────────────────────┐
│                    localStorage                     │
│  "transactions" | "theme" | "threshold"             │
└─────────────────────────────────────────────────────┘
```

---

## Architecture

### Prinsip Desain

- **Single source of truth**: state in-memory (`transactions`, `currentSort`, `threshold`, `theme`) selalu sinkron dengan localStorage.
- **Re-render penuh**: setiap mutasi data memanggil `renderAll()` — sederhana dan aman dari stale UI.
- **No framework**: DOM manipulation langsung menggunakan `document.createElement`, `innerHTML`, dan event delegation.
- **Graceful degradation**: jika localStorage tidak tersedia, app tetap berjalan in-memory; jika Chart.js tidak tersedia, fitur chart diganti pesan fallback.

### Data Flow

```
User Action
    │
    ▼
Event Handler (e.g., handleAddTransaction)
    │
    ├─► Validate input
    │
    ├─► Mutate state (transactions array)
    │
    ├─► saveToStorage()
    │
    └─► renderAll()
            │
            ├─► renderBalance()
            ├─► renderTransactionList()
            └─► renderChart()
```

---

## Components and Interfaces

### HTML Sections (`index.html`)

```
<body>
  <header>
    <h1>Expense Budget Visualizer</h1>
    <button id="theme-toggle">Light / Dark</button>
  </header>

  <main>
    <section id="balance-section">
      <p>TOTAL BALANCE</p>
      <p id="balance-display">$0.00</p>
    </section>

    <section id="form-section">
      <input  id="item-name"   type="text"   />
      <input  id="item-amount" type="number" />
      <select id="item-category"> Food / Transport / Fun </select>
      <p id="threshold-input-wrapper">
        <input id="threshold-value" type="number" />
      </p>
      <button id="add-btn">Add Transaction</button>
      <p id="error-message" class="hidden"></p>
    </section>

    <section id="sort-section">
      <select id="sort-control"> Default / High-Low / Low-High / A-Z </select>
    </section>

    <section id="list-section">
      <ul id="transaction-list"></ul>
      <p id="empty-message" class="hidden">Belum ada transaksi.</p>
    </section>

    <section id="chart-section">
      <canvas id="pie-chart"></canvas>
      <p id="chart-empty-message" class="hidden">Belum ada data untuk divisualisasikan.</p>
    </section>
  </main>
</body>
```

### CSS Class Naming Convention (`css/style.css`)

Konvensi: **BEM-lite** dengan prefix per komponen. Semua styling dikelompokkan per section.

| Selector | Deskripsi |
|---|---|
| `.transaction-item` | Satu baris item transaksi di list |
| `.transaction-item--highlight` | Modifier: amount melebihi threshold (teks/border merah) |
| `.transaction-item__name` | Nama item dalam baris transaksi |
| `.transaction-item__amount` | Amount dalam baris transaksi |
| `.transaction-item__category` | Badge kategori dalam baris transaksi |
| `.transaction-item__delete` | Tombol delete per item |
| `.error-message` | Pesan error validasi form |
| `.hidden` | Utility class: `display: none` |
| `body.dark` | Root class untuk dark theme — semua CSS var dark didefinisikan di sini |
| `.balance-display` | Nilai total saldo besar di atas |
| `.chart-wrapper` | Container untuk canvas chart |

CSS Variables (didefinisikan di `:root` dan override di `body.dark`):

```css
:root {
  --bg-primary: #ffffff;
  --bg-secondary: #f5f5f5;
  --text-primary: #1a1a1a;
  --text-secondary: #555555;
  --accent: #4f46e5;
  --danger: #ef4444;
  --highlight-bg: #fff0f0;
  --highlight-border: #ef4444;
  --border: #e2e2e2;
}

body.dark {
  --bg-primary: #1a1a2e;
  --bg-secondary: #16213e;
  --text-primary: #eaeaea;
  --text-secondary: #a0a0a0;
  --border: #2e2e4e;
}
```

---

## Data Models

### Transaction Object

```javascript
{
  id: string,        // crypto.randomUUID() atau Date.now().toString()
  name: string,      // Item name, 1–100 karakter, sudah di-trim
  amount: number,    // Positif, > 0, <= 999_999_999, float
  category: string,  // "Food" | "Transport" | "Fun"
  timestamp: number  // Date.now() saat transaksi dibuat
}
```

### localStorage Keys

| Key | Tipe | Contoh Nilai |
|---|---|---|
| `transactions` | JSON string of Transaction[] | `[{"id":"abc","name":"Makan","amount":25.5,"category":"Food","timestamp":1720000000000}]` |
| `theme` | string | `"dark"` atau `"light"` |
| `threshold` | string (number) | `"50"` |

---

## State Management

Semua state disimpan sebagai variabel global di `js/script.js`:

```javascript
// State utama
let transactions = [];      // Transaction[] — sumber kebenaran tunggal
let currentSort = 'default'; // 'default' | 'high-to-low' | 'low-to-high' | 'category-az'
let threshold = 50;          // number — nilai batas highlight
let theme = 'light';         // 'light' | 'dark'

// Chart instance (Chart.js)
let pieChartInstance = null; // Chart | null — disimpan untuk update/destroy
```

**Aturan mutasi state:**
1. Jangan mutasi `transactions` langsung dari event handler — selalu panggil fungsi action (`addTransaction`, `deleteTransaction`).
2. Setiap action function wajib: mutasi state → `saveToStorage()` → `renderAll()`.
3. `currentSort` dan `threshold` hanya mengubah tampilan, tidak mengubah `transactions` array asli.

---

## JavaScript Module / Function Breakdown

Seluruh kode ada di `js/script.js`, diorganisasi dalam kelompok logis dengan komentar section.

### 1. Storage Functions

```javascript
/**
 * Menyimpan array transaksi ke localStorage sebagai JSON.
 * Jika localStorage tidak tersedia, operasi diabaikan (graceful).
 */
function saveTransactions() { ... }

/**
 * Memuat array transaksi dari localStorage.
 * @returns {Transaction[]} Array transaksi, atau [] jika tidak ada / data korup.
 */
function loadTransactions() { ... }

/**
 * Menyimpan nilai threshold ke localStorage.
 * @param {number} value
 */
function saveThreshold(value) { ... }

/**
 * Memuat threshold dari localStorage.
 * @returns {number} Nilai threshold, default 50.
 */
function loadThreshold() { ... }

/**
 * Menyimpan preferensi tema ke localStorage.
 * @param {'light'|'dark'} value
 */
function saveTheme(value) { ... }

/**
 * Memuat tema dari localStorage.
 * @returns {'light'|'dark'} Tema tersimpan, default 'light'.
 */
function loadTheme() { ... }
```

### 2. Validation Functions

```javascript
/**
 * Memvalidasi input form sebelum membuat transaksi.
 * @param {string} name   - Nilai field Item Name (belum di-trim)
 * @param {string} amountStr - Nilai field Amount (string dari input)
 * @param {string} category  - Nilai dropdown Category
 * @returns {{ valid: boolean, errors: string[] }}
 */
function validateTransactionInput(name, amountStr, category) { ... }
```

### 3. Compute / Pure Functions

```javascript
/**
 * Menghitung total balance dari semua transaksi.
 * @param {Transaction[]} txList
 * @returns {number}
 */
function computeTotal(txList) { ... }

/**
 * Menghitung total amount per kategori.
 * @param {Transaction[]} txList
 * @returns {Array<{ category: string, total: number }>}
 *   Hanya mengembalikan kategori yang memiliki minimal 1 transaksi.
 */
function computeCategoryTotals(txList) { ... }

/**
 * Mengurutkan transaksi sesuai sort mode.
 * Tidak mengubah array asli (membuat copy).
 * @param {Transaction[]} txList
 * @param {'default'|'high-to-low'|'low-to-high'|'category-az'} sortMode
 * @returns {Transaction[]}
 */
function sortTransactions(txList, sortMode) { ... }

/**
 * Menentukan apakah sebuah transaksi harus di-highlight.
 * @param {Transaction} tx
 * @param {number} thresholdValue
 * @returns {boolean}
 */
function isHighlighted(tx, thresholdValue) { ... }

/**
 * Memformat angka menjadi string mata uang Dollar.
 * @param {number} amount
 * @returns {string} Contoh: "$1,234.50" atau "-$5.00"
 */
function formatCurrency(amount) { ... }
```

### 4. Action Functions (mutate state)

```javascript
/**
 * Menambahkan transaksi baru ke state dan menyimpannya.
 * Memanggil renderAll() di akhir.
 * @param {string} name
 * @param {number} amount
 * @param {string} category
 */
function addTransaction(name, amount, category) { ... }

/**
 * Menghapus transaksi berdasarkan id dari state dan storage.
 * Memanggil renderAll() di akhir.
 * @param {string} id
 */
function deleteTransaction(id) { ... }

/**
 * Mengubah sort mode aktif dan me-render ulang list.
 * @param {'default'|'high-to-low'|'low-to-high'|'category-az'} mode
 */
function changeSortMode(mode) { ... }

/**
 * Mengubah nilai threshold, menyimpannya, dan me-render ulang.
 * @param {number} value
 */
function changeThreshold(value) { ... }

/**
 * Toggle tema antara 'light' dan 'dark'.
 * Menyimpan ke localStorage dan menerapkan ke DOM.
 */
function toggleTheme() { ... }
```

### 5. Render Functions

```javascript
/**
 * Entry point render — memanggil semua sub-render.
 * Dipanggil setiap kali state berubah.
 */
function renderAll() { ... }

/**
 * Memperbarui teks Total_Balance_Display.
 */
function renderBalance() { ... }

/**
 * Membangun ulang seluruh #transaction-list dari state.
 * Menampilkan empty message jika list kosong.
 */
function renderTransactionList() { ... }

/**
 * Membuat satu elemen <li> untuk satu transaksi.
 * @param {Transaction} tx
 * @returns {HTMLElement}
 */
function createTransactionElement(tx) { ... }

/**
 * Memperbarui atau membuat Pie Chart dengan Chart.js.
 * Menampilkan pesan fallback jika Chart.js tidak tersedia atau list kosong.
 */
function renderChart() { ... }

/**
 * Menerapkan tema ke DOM (menambah/hapus class 'dark' pada <body>).
 * Memperbarui label tombol toggle.
 */
function applyTheme() { ... }
```

### 6. Event Handlers

```javascript
/**
 * Handler klik tombol "Add Transaction".
 * Membaca form, validasi, panggil addTransaction() atau tampilkan error.
 */
function handleAddTransaction() { ... }

/**
 * Handler klik delete — menggunakan event delegation pada #transaction-list.
 * @param {Event} event
 */
function handleDeleteTransaction(event) { ... }

/**
 * Handler perubahan Sort_Control dropdown.
 * @param {Event} event
 */
function handleSortChange(event) { ... }

/**
 * Handler perubahan input threshold.
 * @param {Event} event
 */
function handleThresholdChange(event) { ... }
```

### 7. Initialization

```javascript
/**
 * Inisialisasi aplikasi saat DOMContentLoaded.
 * Urutan: loadTheme → applyTheme → loadTransactions → loadThreshold → renderAll → attachEventListeners
 */
function init() { ... }

document.addEventListener('DOMContentLoaded', init);
```

---

## Chart.js Integration Pattern

### Inisialisasi

Chart.js dimuat via CDN di `index.html` sebelum `script.js`:

```html
<script src="https://cdn.jsdelivr.net/npm/chart.js@4"></script>
<script src="js/script.js"></script>
```

### Guard Pattern (CDN Failure)

```javascript
function renderChart() {
  if (typeof Chart === 'undefined') {
    // Chart.js gagal dimuat
    document.getElementById('chart-empty-message').textContent =
      'Visualisasi tidak tersedia (Chart.js tidak dapat dimuat).';
    document.getElementById('chart-empty-message').classList.remove('hidden');
    document.getElementById('pie-chart').classList.add('hidden');
    return;
  }
  // ... lanjut render normal
}
```

### Update Pattern (destroy → recreate)

Karena Chart.js tidak memiliki API partial update yang reliable untuk perubahan dataset/label, pola yang digunakan adalah **destroy + recreate**:

```javascript
function renderChart() {
  const categoryTotals = computeCategoryTotals(transactions);

  // Tampilkan empty message jika tidak ada data
  if (categoryTotals.length === 0) {
    if (pieChartInstance) { pieChartInstance.destroy(); pieChartInstance = null; }
    // show empty message, hide canvas
    return;
  }

  // Destroy instance lama jika ada
  if (pieChartInstance) {
    pieChartInstance.destroy();
    pieChartInstance = null;
  }

  // Buat instance baru
  const ctx = document.getElementById('pie-chart').getContext('2d');
  pieChartInstance = new Chart(ctx, {
    type: 'pie',
    data: {
      labels: categoryTotals.map(c => c.category),
      datasets: [{
        data: categoryTotals.map(c => c.total),
        backgroundColor: getCategoryColors(categoryTotals.map(c => c.category))
      }]
    },
    options: {
      plugins: {
        legend: { position: 'bottom' },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
              const pct = ((ctx.parsed / total) * 100).toFixed(1);
              return `${ctx.label}: ${formatCurrency(ctx.parsed)} (${pct}%)`;
            }
          }
        }
      }
    }
  });
}

// Warna konsisten per kategori
const CATEGORY_COLORS = {
  Food:      '#4f46e5',
  Transport: '#10b981',
  Fun:       '#f59e0b'
};

function getCategoryColors(categories) {
  return categories.map(c => CATEGORY_COLORS[c] || '#6b7280');
}
```

---

## Error Handling

| Skenario | Handling |
|---|---|
| Input form tidak valid | `validateTransactionInput()` mengembalikan `{ valid: false, errors }`, error ditampilkan di `#error-message`, transaksi tidak ditambahkan |
| localStorage tidak tersedia | `try/catch` di semua fungsi storage; app berjalan in-memory, warning ditampilkan sekali saat init |
| localStorage berisi JSON korup | `try/catch` di `loadTransactions()`; return `[]`, tampilkan pesan error di halaman |
| Chart.js CDN gagal | Guard `typeof Chart === 'undefined'`; canvas disembunyikan, pesan fallback ditampilkan |
| Amount overflow (> 999_999_999) | Ditangkap di `validateTransactionInput()`, pesan error spesifik |

---

## Testing Strategy

Karena constraints melarang file test, strategi ini bersifat dokumentasi untuk pengembang dan menjadi referensi implementasi property-based test jika constraint diubah di masa depan.

### Unit Testing (Pure Functions)

Fungsi-fungsi berikut adalah pure functions yang dapat diuji secara independen:

- `computeTotal(txList)` — input: array transaksi, output: number
- `computeCategoryTotals(txList)` — input: array transaksi, output: array {category, total}
- `sortTransactions(txList, mode)` — input: array + mode string, output: array terurut
- `isHighlighted(tx, threshold)` — input: transaksi + angka, output: boolean
- `formatCurrency(amount)` — input: number, output: string
- `validateTransactionInput(name, amountStr, category)` — input: 3 string, output: {valid, errors}
- `loadTransactions()` dengan mock localStorage

### Property-Based Testing

Jika diimplementasikan, gunakan library **fast-check** (JavaScript) dengan minimum **100 iterasi** per properti. Setiap test diberi tag format: `Feature: expense-budget-visualizer, Property N: <deskripsi>`.

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Validasi menolak input tidak lengkap

*For any* kombinasi field form di mana minimal satu field kosong atau hanya berisi whitespace, `validateTransactionInput()` SHALL mengembalikan `{ valid: false }` dan Transaction_List SHALL tidak berubah.

**Validates: Requirements 1.2, 1.6**

---

### Property 2: Validasi menolak amount tidak valid

*For any* nilai amount yang bukan angka positif, atau bernilai nol, negatif, atau melebihi 999.999.999, `validateTransactionInput()` SHALL mengembalikan `{ valid: false }`.

**Validates: Requirements 1.5**

---

### Property 3: Penambahan transaksi valid menambah panjang list

*For any* Transaction_List yang ada dan input valid (name non-whitespace, amount positif valid, category valid), memanggil `addTransaction()` SHALL menghasilkan Transaction_List baru dengan panjang bertambah tepat 1.

**Validates: Requirements 1.3**

---

### Property 4: Form selalu direset setelah penambahan berhasil

*For any* transaksi valid yang berhasil ditambahkan, field Item Name SHALL menjadi string kosong, field Amount SHALL menjadi kosong, dan dropdown Category SHALL kembali ke "Food".

**Validates: Requirements 1.4**

---

### Property 5: Setiap item transaksi memuat semua informasi yang diformat benar

*For any* Transaction dalam Transaction_List, elemen DOM yang dirender oleh `createTransactionElement()` SHALL memuat name (asli), amount dalam format `$X.XX` (2 desimal, simbol $), dan nama category.

**Validates: Requirements 2.1**

---

### Property 6: Penghapusan transaksi mengecualikan item dari list dan storage

*For any* Transaction yang ada dalam Transaction_List, memanggil `deleteTransaction(id)` SHALL menghasilkan Transaction_List baru yang tidak mengandung transaksi dengan id tersebut, dan `loadTransactions()` setelahnya juga SHALL tidak mengembalikan transaksi tersebut.

**Validates: Requirements 2.3, 5.1**

---

### Property 7: Total balance adalah jumlah aritmetis dari semua amount

*For any* Transaction_List, nilai yang dikembalikan `computeTotal(txList)` SHALL sama dengan hasil penjumlahan seluruh `amount` dari setiap transaksi, dengan presisi float yang benar.

**Validates: Requirements 3.1, 3.4**

---

### Property 8: computeCategoryTotals hanya mengembalikan kategori yang memiliki transaksi

*For any* Transaction_List, setiap entri yang dikembalikan `computeCategoryTotals(txList)` SHALL merepresentasikan category yang memiliki minimal satu transaksi dalam list, dan category tanpa transaksi SHALL tidak muncul.

**Validates: Requirements 4.6**

---

### Property 9: Semua transaksi satu kategori menghasilkan satu segmen 100%

*For any* Transaction_List non-kosong di mana seluruh transaksi memiliki category yang sama, `computeCategoryTotals(txList)` SHALL mengembalikan tepat satu entri, dan total entri tersebut SHALL sama dengan `computeTotal(txList)`.

**Validates: Requirements 4.5**

---

### Property 10: Persistensi round-trip untuk transaksi

*For any* Transaction_List yang disimpan melalui `saveTransactions()`, memanggil `loadTransactions()` setelahnya SHALL mengembalikan array yang identik secara struktural (id, name, amount, category, timestamp sama untuk setiap elemen, dalam urutan yang sama).

**Validates: Requirements 5.1, 5.2**

---

### Property 11: loadTransactions mengembalikan array kosong untuk data korup

*For any* string yang disimpan di localStorage key `transactions` yang tidak dapat di-parse sebagai array valid, `loadTransactions()` SHALL mengembalikan `[]`.

**Validates: Requirements 5.3**

---

### Property 12: Sort descending amount menghasilkan urutan tidak meningkat

*For any* Transaction_List non-kosong, `sortTransactions(txList, 'high-to-low')` SHALL mengembalikan array di mana untuk setiap pasang elemen berurutan i dan i+1, `result[i].amount >= result[i+1].amount`.

**Validates: Requirements 6.2**

---

### Property 13: Sort ascending amount menghasilkan urutan tidak menurun

*For any* Transaction_List non-kosong, `sortTransactions(txList, 'low-to-high')` SHALL mengembalikan array di mana untuk setiap pasang elemen berurutan i dan i+1, `result[i].amount <= result[i+1].amount`.

**Validates: Requirements 6.3**

---

### Property 14: Sort kategori A-Z menghasilkan urutan leksikografis

*For any* Transaction_List non-kosong, `sortTransactions(txList, 'category-az')` SHALL mengembalikan array di mana untuk setiap pasang elemen berurutan i dan i+1, `result[i].category.toLowerCase() <= result[i+1].category.toLowerCase()`.

**Validates: Requirements 6.4**

---

### Property 15: Sort default mengurutkan berdasarkan timestamp descending

*For any* Transaction_List non-kosong, `sortTransactions(txList, 'default')` SHALL mengembalikan array di mana untuk setiap pasang elemen berurutan i dan i+1, `result[i].timestamp >= result[i+1].timestamp`.

**Validates: Requirements 6.5**

---

### Property 16: isHighlighted konsisten dengan perbandingan threshold

*For any* Transaction dan *any* nilai threshold numerik, `isHighlighted(tx, threshold)` SHALL mengembalikan `true` jika dan hanya jika `tx.amount > threshold`, dan `false` jika `tx.amount <= threshold`.

**Validates: Requirements 7.2, 7.3**

---

### Property 17: formatCurrency menghasilkan format $ yang valid

*For any* nilai numerik, `formatCurrency(amount)` SHALL mengembalikan string yang dimulai dengan `$` (atau `-$` jika negatif), diikuti angka dengan tepat 2 desimal, dan menggunakan pemisah ribuan untuk nilai >= 1000.

**Validates: Requirements 2.1, 3.1**
