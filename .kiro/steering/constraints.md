Buat sebuah steering file di .kiro/steering/ bernama constraints.md berisi aturan permanen berikut, dan PATUHI di semua respons serta kode ke depan:

TECHNOLOGY STACK (TC-1): Gunakan hanya HTML untuk struktur, CSS untuk styling, dan Vanilla JavaScript. DILARANG memakai framework/library JS apa pun (React, Vue, Angular, jQuery, dsb). SATU-SATUNYA library yang boleh adalah Chart.js (khusus untuk pie chart, via CDN). Tidak ada backend/server.

DATA STORAGE (TC-2): Simpan SEMUA data (transaksi dan preferensi) memakai browser Local Storage API. Semua data client-side, tanpa database/server.

BROWSER COMPATIBILITY (TC-3): Kode harus berjalan di Chrome, Firefox, Edge, dan Safari terbaru sebagai standalone web app.

SIMPLICITY (NFR-1): Interface bersih & minimal, mudah dipakai, tanpa setup rumit. JANGAN membuat file atau setup test apa pun.

PERFORMANCE (NFR-2): Load cepat, UI responsif, tanpa lag saat update data.

VISUAL DESIGN (NFR-3): Estetika ramah pengguna, hierarki visual jelas, tipografi mudah dibaca, dan mobile-friendly (responsif di layar HP).

FOLDER RULES (WAJIB, struktur tepat seperti ini, tidak boleh lebih):
- index.html (di root)
- css/style.css (HANYA 1 file CSS; semua styling di sini)
- js/script.js (HANYA 1 file JavaScript; semua logika di sini)
Jangan pernah membuat file .css atau .js tambahan. Kode harus bersih dan mudah dibaca.