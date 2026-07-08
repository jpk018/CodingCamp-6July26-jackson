# Requirements Document

## Introduction

Expense Budget Visualizer adalah aplikasi web mobile-friendly berbasis HTML/CSS/Vanilla JavaScript yang memungkinkan pengguna mencatat, melihat, dan memvisualisasikan pengeluaran harian mereka. Aplikasi ini berjalan sepenuhnya di browser tanpa backend, menyimpan semua data di Local Storage, dan menampilkan distribusi pengeluaran per kategori menggunakan pie chart (Chart.js via CDN).

Fitur inti (MVP): input form transaksi, daftar transaksi dengan opsi hapus, tampilan total saldo, dan pie chart per kategori. Fitur opsional yang diimplementasikan: pengurutan daftar, highlight transaksi melebihi batas, serta dark/light mode toggle dengan persistensi preferensi.

## Glossary

- **App**: Aplikasi Expense Budget Visualizer secara keseluruhan
- **Transaction**: Satu entri pengeluaran yang terdiri dari Item Name, Amount, dan Category
- **Transaction_List**: Kumpulan semua Transaction yang tersimpan
- **Input_Form**: Formulir HTML dengan field Item Name, Amount, Category, dan tombol "Add Transaction"
- **Validator**: Komponen yang memvalidasi input sebelum transaksi ditambahkan
- **Total_Balance_Display**: Elemen UI di bagian atas halaman yang menampilkan jumlah total seluruh Amount
- **Pie_Chart**: Visualisasi distribusi pengeluaran per kategori menggunakan Chart.js
- **Local_Storage**: Browser Web Storage API yang digunakan untuk menyimpan semua data secara persisten
- **Category**: Klasifikasi transaksi; salah satu dari: Food, Transport, Fun
- **Threshold**: Nilai batas Amount untuk highlight visual; default 50
- **Theme**: Preferensi tampilan pengguna; salah satu dari: dark atau light
- **Sort_Control**: Dropdown UI untuk mengatur urutan tampilan Transaction_List

---

## Requirements

### Requirement 1: Input Form Transaksi

**User Story:** Sebagai pengguna, saya ingin mengisi form dengan nama item, jumlah, dan kategori, sehingga saya dapat mencatat transaksi pengeluaran baru.

#### Acceptance Criteria

1. THE App SHALL menampilkan Input_Form yang berisi field teks Item Name (maksimum 100 karakter), field angka Amount, dropdown Category dengan pilihan Food, Transport, dan Fun, serta tombol "Add Transaction".
2. WHEN tombol "Add Transaction" ditekan dan salah satu atau lebih field pada Input_Form kosong, THEN THE Validator SHALL menampilkan pesan error yang menjelaskan field mana yang belum diisi, dan THE App SHALL membatalkan penambahan Transaction tanpa mengubah Transaction_List.
3. WHEN tombol "Add Transaction" ditekan dan semua field pada Input_Form terisi dengan nilai valid, THE Validator SHALL menyetujui data dan THE App SHALL menambahkan Transaction baru ke Transaction_List.
4. WHEN sebuah Transaction berhasil ditambahkan, THE Input_Form SHALL mengosongkan field Item Name menjadi string kosong, mengosongkan field Amount menjadi kosong, dan mereset dropdown Category ke pilihan "Food".
5. WHEN field Amount diisi dengan nilai bukan angka, angka negatif, nol, atau melebihi 999.999.999, THEN THE Validator SHALL menampilkan pesan error dan THE App SHALL membatalkan penambahan Transaction tanpa mengubah Transaction_List.
6. IF field Item Name hanya berisi karakter whitespace (spasi, tab, atau newline), THEN THE Validator SHALL memperlakukan field tersebut sebagai kosong, menampilkan pesan error, dan THE App SHALL membatalkan penambahan Transaction.

---

### Requirement 2: Daftar Transaksi

**User Story:** Sebagai pengguna, saya ingin melihat semua transaksi yang sudah dicatat dalam daftar yang bisa di-scroll, sehingga saya dapat meninjau riwayat pengeluaran saya.

#### Acceptance Criteria

1. THE App SHALL menampilkan Transaction_List sebagai daftar yang dapat di-scroll, di mana setiap item menampilkan Item Name (hingga 100 karakter), Amount dalam format mata uang dengan 2 desimal dan simbol $ di depan (contoh: $3.56), dan Category dari Transaction tersebut.
2. THE App SHALL menampilkan tombol "Delete" pada setiap item di Transaction_List.
3. WHEN tombol "Delete" pada sebuah item ditekan, THE App SHALL menghapus Transaction yang bersangkutan dari Transaction_List secara permanen, termasuk menghapusnya dari Local_Storage, dan memperbarui tampilan daftar tanpa reload halaman.
4. IF Transaction_List kosong, THEN THE App SHALL menampilkan pesan informatif yang menyatakan belum ada transaksi.
5. WHEN Transaction_List diperbarui (item ditambahkan atau dihapus), THE App SHALL memperbarui tampilan daftar dalam waktu kurang dari 300ms.

---

### Requirement 3: Total Balance

**User Story:** Sebagai pengguna, saya ingin melihat total keseluruhan pengeluaran saya di bagian atas halaman, sehingga saya dapat langsung mengetahui total pengeluaran tanpa harus menjumlahkan manual.

#### Acceptance Criteria

1. THE App SHALL menampilkan Total_Balance_Display di bagian paling atas halaman dengan label "TOTAL BALANCE" yang menunjukkan jumlah seluruh Amount dari semua Transaction dalam Transaction_List, diformat dengan simbol $ di depan, dua desimal, dan pemisah ribuan (contoh: $1,234.50).
2. WHEN sebuah Transaction ditambahkan ke Transaction_List, THE Total_Balance_Display SHALL memperbarui nilainya secara otomatis dalam waktu kurang dari 500ms tanpa reload halaman.
3. WHEN sebuah Transaction dihapus dari Transaction_List, THE Total_Balance_Display SHALL memperbarui nilainya secara otomatis dalam waktu kurang dari 500ms tanpa reload halaman.
4. WHILE Transaction_List kosong, THE Total_Balance_Display SHALL menampilkan nilai $0.00.
5. WHEN Transaction_List hanya berisi Transaction dengan Amount negatif (jika diizinkan), THE Total_Balance_Display SHALL menampilkan hasil penjumlahan yang benar meskipun hasilnya negatif, diformat dengan tanda minus di depan simbol $ (contoh: -$5.00).

---

### Requirement 4: Visualisasi Pie Chart

**User Story:** Sebagai pengguna, saya ingin melihat distribusi pengeluaran saya per kategori dalam bentuk pie chart, sehingga saya dapat memahami pola pengeluaran dengan cepat secara visual.

#### Acceptance Criteria

1. THE App SHALL menampilkan Pie_Chart menggunakan library Chart.js yang dimuat via CDN, yang merepresentasikan distribusi total Amount per Category (Food, Transport, Fun) beserta persentase tiap segmen dibulatkan ke satu desimal.
2. THE Pie_Chart SHALL menampilkan legenda yang mengidentifikasi setiap segmen dengan nama Category, warna yang konsisten dan berbeda antara satu Category dengan lainnya di seluruh tampilan aplikasi.
3. WHEN sebuah Transaction ditambahkan atau dihapus, THE Pie_Chart SHALL memperbarui tampilannya secara otomatis dalam waktu kurang dari 500ms tanpa reload halaman.
4. IF Transaction_List kosong, THEN THE App SHALL menampilkan pesan teks pengganti sebagai ganti Pie_Chart yang menginformasikan bahwa belum ada data untuk divisualisasikan.
5. WHILE Transaction_List hanya memiliki Transaction dari satu Category, THE Pie_Chart SHALL menampilkan satu segmen penuh (100%) untuk Category tersebut.
6. WHEN Category tertentu tidak memiliki Transaction, THE Pie_Chart SHALL mengecualikan segmen dan entri legenda Category tersebut dari tampilan.

---

### Requirement 5: Persistensi Data (Local Storage)

**User Story:** Sebagai pengguna, saya ingin data transaksi dan preferensi saya tersimpan secara permanen di browser, sehingga data tidak hilang saat halaman di-refresh atau browser ditutup.

#### Acceptance Criteria

1. WHEN sebuah Transaction ditambahkan atau dihapus, THE App SHALL menyimpan Transaction_List terbaru ke Local_Storage sebagai satu entri tunggal dengan key `transactions`.
2. WHEN App dimuat atau halaman di-refresh, THE App SHALL membaca Transaction_List dari Local_Storage dan menampilkan seluruh Transaction yang tersimpan dalam urutan yang sama seperti saat disimpan.
3. IF Local_Storage berisi data Transaction_List yang tidak dapat di-parse sebagai array yang valid, THEN THE App SHALL mengabaikan data tersebut, menginisialisasi Transaction_List sebagai array kosong, dan menampilkan pesan error yang menginformasikan bahwa data sebelumnya tidak dapat dimuat.
4. WHEN preferensi Theme diubah, THE App SHALL menyimpan nilai Theme ke Local_Storage dengan key `theme` (nilai: "dark" atau "light") sebelum menerapkan perubahan visual.
5. WHEN App dimuat atau halaman di-refresh, THE App SHALL membaca nilai Theme dari Local_Storage dan menerapkan Theme yang tersimpan sebelum konten halaman ditampilkan, sehingga tidak ada flash of unstyled content.
6. IF Local_Storage tidak tersedia di browser, THEN THE App SHALL tetap berjalan secara fungsional menggunakan data in-memory untuk sesi tersebut dan menampilkan pesan peringatan bahwa data tidak akan tersimpan secara permanen.

---

### Requirement 6: Pengurutan Daftar Transaksi (Optional Challenge A)

**User Story:** Sebagai pengguna, saya ingin mengurutkan daftar transaksi berdasarkan jumlah atau kategori, sehingga saya dapat dengan mudah menemukan dan menganalisis transaksi tertentu.

#### Acceptance Criteria

1. THE App SHALL menampilkan Sort_Control berupa dropdown dengan pilihan: "Default", "Amount (Tinggi ke Rendah)", "Amount (Rendah ke Tinggi)", dan "Category (A-Z)"; dengan "Default" terpilih saat aplikasi pertama kali dimuat.
2. WHEN Sort_Control diubah ke "Amount (Tinggi ke Rendah)", THE Transaction_List SHALL menampilkan seluruh Transaction diurutkan dari Amount terbesar ke terkecil; jika dua Transaction memiliki Amount yang sama, urutkan berdasarkan urutan penambahan (terbaru di atas).
3. WHEN Sort_Control diubah ke "Amount (Rendah ke Tinggi)", THE Transaction_List SHALL menampilkan seluruh Transaction diurutkan dari Amount terkecil ke terbesar; jika dua Transaction memiliki Amount yang sama, urutkan berdasarkan urutan penambahan (terbaru di atas).
4. WHEN Sort_Control diubah ke "Category (A-Z)", THE Transaction_List SHALL menampilkan seluruh Transaction diurutkan secara alfabetis berdasarkan nama Category secara case-insensitive; jika dua Transaction memiliki Category yang sama, urutkan berdasarkan urutan penambahan (terbaru di atas).
5. WHEN Sort_Control diubah ke "Default", THE Transaction_List SHALL menampilkan Transaction sesuai urutan penambahan (terbaru di atas).
6. WHEN sebuah Transaction ditambahkan atau dihapus saat Sort_Control aktif, THE Transaction_List SHALL mempertahankan urutan Sort_Control yang sedang dipilih dan memperbarui tampilan dalam waktu kurang dari 300ms.
7. IF Transaction_List kosong, THEN THE App SHALL tetap menampilkan Sort_Control namun menampilkan pesan kosong pada area daftar transaksi.

---

### Requirement 7: Highlight Transaksi Melebihi Batas (Optional Challenge B)

**User Story:** Sebagai pengguna, saya ingin transaksi dengan jumlah besar ditandai secara visual, sehingga saya dapat dengan cepat mengidentifikasi pengeluaran yang signifikan.

#### Acceptance Criteria

1. THE App SHALL mendefinisikan Threshold dengan nilai default 50, yang berlaku saat tidak ada nilai kustom tersimpan di Local_Storage.
2. WHEN Amount sebuah Transaction melebihi Threshold (Amount > Threshold), THE App SHALL menampilkan item Transaction tersebut di Transaction_List dengan penanda visual yang jelas berbeda dari item biasa (misalnya: teks merah, border merah, atau background merah muda).
3. IF Amount sebuah Transaction sama dengan atau di bawah Threshold (Amount ≤ Threshold), THEN THE App SHALL menampilkan item Transaction tersebut tanpa penanda visual khusus.
4. WHEN Transaction_List diperbarui karena penambahan atau penghapusan Transaction, THE App SHALL mengevaluasi ulang dan menerapkan atau menghapus highlight secara otomatis pada setiap item berdasarkan nilai Threshold yang berlaku saat itu.
5. WHEN nilai Threshold diubah oleh pengguna, THE App SHALL menyimpan nilai Threshold baru ke Local_Storage, mengevaluasi ulang seluruh Transaction_List, dan menerapkan atau menghapus highlight secara real-time tanpa reload halaman.

---

### Requirement 8: Dark/Light Mode Toggle (Optional Challenge C)

**User Story:** Sebagai pengguna, saya ingin beralih antara tema gelap dan terang, sehingga saya dapat menggunakan aplikasi dengan nyaman di berbagai kondisi pencahayaan.

#### Acceptance Criteria

1. THE App SHALL menampilkan tombol toggle di area header yang menunjukkan label atau ikon yang mengindikasikan Theme aktif saat ini ("Dark" atau "Light"), memungkinkan pengguna beralih antara Theme dark dan Theme light.
2. WHEN tombol toggle ditekan, THE App SHALL menerapkan Theme yang dipilih ke seluruh elemen UI dalam waktu kurang dari 100ms tanpa reload halaman.
3. WHEN Theme diubah, THE App SHALL menyimpan nilai Theme ("dark" atau "light") ke Local_Storage dengan key `theme` sebelum menerapkan perubahan visual ke UI.
4. WHEN App dimuat, THE App SHALL membaca nilai Theme dari Local_Storage dan menerapkannya sebelum browser merender konten apapun, sehingga tidak ada flash of wrong theme yang terlihat oleh pengguna.
5. WHILE Theme dark aktif, THE App SHALL menerapkan warna latar belakang gelap dan teks terang pada seluruh elemen UI termasuk header, card transaksi, form input, tombol, dropdown, dan area chart.
6. WHILE Theme light aktif, THE App SHALL menerapkan warna latar belakang terang dan teks gelap pada seluruh elemen UI termasuk header, card transaksi, form input, tombol, dropdown, dan area chart.
7. IF tidak ada nilai Theme tersimpan di Local_Storage, THEN THE App SHALL menerapkan Theme light sebagai default.

---

### Requirement 9: Kompatibilitas dan Performa

**User Story:** Sebagai pengguna, saya ingin aplikasi berjalan dengan lancar di berbagai browser modern pada perangkat mobile maupun desktop, sehingga saya dapat menggunakannya kapan saja dan di mana saja.

#### Acceptance Criteria

1. THE App SHALL berjalan tanpa JavaScript console error di Chrome, Firefox, Edge, dan Safari yang dirilis dalam 12 bulan terakhir, dengan seluruh fitur inti berfungsi normal.
2. THE App SHALL menampilkan layout yang responsif tanpa tumpang tindih elemen, tanpa horizontal scrolling, dan dengan semua elemen interaktif dapat diklik/ditap, pada layar dengan lebar 320px hingga 1280px.
3. WHEN data di Transaction_List berubah, THE App SHALL memperbarui Total_Balance_Display dan Pie_Chart dalam waktu kurang dari 100ms diukur dari selesainya penulisan ke Local_Storage hingga UI selesai diperbarui.
4. THE App SHALL memuat seluruh antarmuka dan fungsionalitas dalam waktu kurang dari 3 detik pada koneksi ≥10 Mbps; setelah Chart.js ter-cache dari sesi pertama, App SHALL berfungsi penuh secara offline untuk semua fitur kecuali update Chart.js.
5. IF Chart.js gagal dimuat dari CDN, THEN THE App SHALL tetap menjalankan semua fitur selain Pie_Chart dan menampilkan indikator bahwa visualisasi chart tidak tersedia, tanpa memblokir penggunaan App secara keseluruhan.
