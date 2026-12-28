# Fantasy MPL Indonesia

Aplikasi fantasy untuk MPL Indonesia. Pengguna dapat mengelola skuad per gameweek,
melihat pemain dan poin, bergabung ke liga, serta membaca aturan permainan.

## Persiapan

- Node.js `>= 22.11.0`
- npm
- Android Studio dan Android SDK untuk menjalankan aplikasi Android
- Xcode untuk menjalankan aplikasi iOS (macOS)
- Proyek Supabase untuk autentikasi dan penyimpanan data

Ikuti panduan [React Native environment setup](https://reactnative.dev/docs/set-up-your-environment)
untuk menyiapkan Android atau iOS.

## Instalasi

```sh
npm install
```

Buat konfigurasi Supabase lokal dari template:

```powershell
Copy-Item src/config.example.ts src/config.ts
```

Kemudian isi `SUPABASE_URL` dan `SUPABASE_ANON_KEY` di `src/config.ts` menggunakan
nilai dari proyek Supabase Anda. File tersebut tidak dilacak Git; jangan masukkan
service-role key atau kredensial rahasia ke aplikasi.

Siapkan skema dan data Supabase menggunakan berkas di `supabase/migrations/` sesuai
urutan nomor, lalu jalankan `supabase/seed.sql` bila diperlukan untuk data contoh.
Fungsi Edge `score-gameweek` berada di `supabase/functions/score-gameweek/`.

## Menjalankan aplikasi

Mulai Metro:

```sh
npm start
```

Di terminal lain:

```sh
npm run android
# macOS saja:
npm run ios
```

## Pemeriksaan

```sh
npm test -- --runInBand
npm run lint
```

Data statistik dan harga contoh di aplikasi dapat berupa data simulasi; verifikasi
data Supabase sebelum menggunakannya sebagai informasi pertandingan resmi.
