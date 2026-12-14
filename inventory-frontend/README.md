# Inventory Management Frontend

Frontend Angular standalone untuk aplikasi Inventory Management Tugas 5 IF133.
Frontend mengakses ASP.NET Core API melalui relative URL `/api/...`.

## Architecture

- Angular `22.3.x`, Reactive Forms, standalone components, dan signals.
- `App` menyediakan shell `RouterOutlet`; halaman produk dan login adalah
  standalone components.
- `AuthService` memanggil `POST /api/Auth/login`, membaca
  `tokenType`, `accessToken`, dan `expiresAtUtc`, serta mengelola sesi.
- `authInterceptor` hanya menambahkan `Authorization: Bearer ...` ke request
  `/api/Products`. Login tidak menerima header token. Respons Products `401`
  menghapus sesi dan mengarahkan ke `/login`.
- `authGuard` melindungi route `/products`.
- `ProductService` mengimplementasikan GET, POST, PUT, dan DELETE Products.
  Halaman produk menyediakan daftar, loading/error/empty states, serta form
  create/edit dan konfirmasi delete.

## Routing dan authentication

| Route | Akses |
|---|---|
| `/login` | Halaman login |
| `/products` | Memerlukan sesi aktif; jika belum login diarahkan ke `/login` |
| `/` | Mengarahkan ke `/products`, lalu guard memeriksa sesi |

Setelah login valid, aplikasi berpindah ke `/products`. Username dan password
tidak disimpan frontend. Konfigurasi akun demo dilakukan di backend melalui
User Secrets; lihat [petunjuk root](../README.md#konfigurasi-user-secrets).

## Product API integration

Semua request menggunakan URL relatif:

| Method | URL | Kegunaan |
|---|---|---|
| GET | `/api/Products` | Memuat daftar |
| POST | `/api/Products` | Membuat produk |
| PUT | `/api/Products/{id}` | Memperbarui produk |
| DELETE | `/api/Products/{id}` | Menghapus setelah konfirmasi |

Interceptor mengirim Bearer token untuk seluruh operasi Products. Error
validasi, konflik kode, produk tidak ditemukan, network error, dan server error
ditampilkan di UI sesuai operasi.

## Development proxy

`angular.json` menghubungkan `ng serve` ke
[`proxy.conf.json`](proxy.conf.json). Proxy meneruskan `/api/**` ke
`http://localhost:5149`; browser tetap menggunakan URL relatif `/api/...`.
Jalankan backend lebih dahulu dan pastikan User Secrets serta database lokal
telah disiapkan (lihat [README root](../README.md)). Proxy ini khusus
development, bukan konfigurasi production.

## Menjalankan

Pastikan Node.js yang didukung Angular CLI 22 dan npm tersedia. Dari direktori
`inventory-frontend`:

```bash
npm install
npm start
```

Buka `http://localhost:4200/login`, lalu masukkan kredensial demo secara
manual. Jangan menaruh username/password atau token di source code.

## Build dan tests

```bash
npm run build
npm test -- --watch=false
```

Hasil unit tests terakhir: **30/30 passed**, termasuk pengujian auth flow dan
fitur CRUD.

## Penyimpanan token dan keterbatasan

JWT disimpan **hanya di memory** AuthService; token tidak disimpan di
`localStorage`, `sessionStorage`, cookies, atau IndexedDB. Refresh browser
menghapus sesi sehingga user harus login kembali. Logout menghapus token dari
memory browser, tetapi token yang sudah diterbitkan tetap berlaku di server
sampai kedaluwarsa. Belum ada refresh token atau revocation endpoint.

Karena token berada di memory JavaScript, XSS pada origin frontend berpotensi
mengakses token selama sesi aktif. Deployment production perlu HTTPS, secret
management yang sesuai, dan routing/CORS terpisah yang dibatasi ke origin
frontend yang dipercaya.
