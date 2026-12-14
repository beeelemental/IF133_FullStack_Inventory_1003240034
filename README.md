# Inventory Management — Tugas 5 IF133

Aplikasi full-stack untuk mengelola inventaris produk. Backend menyediakan
REST API dengan SQLite, EF Core, dan JWT Bearer Authentication; frontend
Angular menyediakan login serta alur CRUD produk.

## Teknologi

| Area | Teknologi |
|---|---|
| Backend | ASP.NET Core Web API, target `net10.0` |
| Data | Entity Framework Core SQLite `10.0.13` |
| Authentication | `Microsoft.AspNetCore.Authentication.JwtBearer` `10.0.13` |
| Frontend | Angular standalone `22.3.x`, TypeScript `6.0.x`, RxJS `7.8.x` |
| Frontend testing | Angular unit-test builder dan Vitest `5.x` |
| Backend testing | xUnit `2.9.3`, ASP.NET Core `WebApplicationFactory` `10.0.13` |

## Arsitektur

```mermaid
flowchart LR
    Browser[Browser]
    Angular[Angular 22<br/>localhost:4200]
    Proxy[Development proxy<br/>/api/*]
    API[ASP.NET Core API<br/>localhost:5149]
    Auth[AuthController<br/>POST /api/Auth/login]
    Products[ProductsController<br/>JWT required]
    EF[EF Core]
    DB[(SQLite<br/>inventory.db lokal)]

    Browser --> Angular
    Angular -->|Login: JSON credentials| Proxy
    Proxy --> API
    API --> Auth
    Auth -->|Bearer token response| Angular
    Angular -->|Products CRUD + Authorization header| Proxy
    API --> Products
    Products --> EF
    EF --> DB
```

Proxy hanya digunakan oleh Angular development server. `inventory.db` dibuat
secara lokal melalui migration dan diabaikan Git.

## Struktur repository

```text
.
├── UTS_IF133_1003240034.slnx
├── UTS_IF133_1003240034.Api/
│   ├── Controllers/       # AuthController dan ProductsController
│   ├── Data/              # AppDbContext
│   ├── Dtos/
│   ├── Entities/
│   ├── Migrations/
│   └── Properties/
├── UTS_IF133_1003240034.Api.Tests/
│   └── AuthenticationTests.cs
└── inventory-frontend/
    ├── proxy.conf.json
    └── src/app/
        ├── guards/
        ├── interceptors/
        ├── login/
        ├── models/
        └── services/
```

## Prerequisites

- .NET 10 SDK.
- EF Core CLI (`dotnet-ef`) versi 10 untuk menjalankan migration. Jika belum
  tersedia, instal secara lokal/global sesuai kebijakan mesin:
  `dotnet tool install --global dotnet-ef --version 10.0.13`.
- Node.js yang didukung Angular CLI 22 dan npm. Versi package manager pada
  frontend adalah npm `11.12.1`.
- Konfigurasi User Secrets Development yang dijelaskan di bawah.

## Konfigurasi User Secrets

API memerlukan konfigurasi berikut saat startup. `UserSecretsId` sudah ada di
project API; konfigurasi Development disimpan oleh .NET di luar repository.
Jangan menaruh nilai rahasia di `appsettings*.json`, source code, atau README.

Password hash harus berupa Identity V3 hash yang dibuat dengan
`Microsoft.AspNetCore.Identity.PasswordHasher<object>` dari ASP.NET Core,
bukan password plaintext atau hash buatan sendiri. Gunakan utility lokal yang
menerima password secara aman; jangan memasukkan password ke command history.

Contoh berikut hanya berisi placeholder. Ganti nilainya secara lokal; jangan
menyalin nilai rahasia ke repository:

```powershell
dotnet user-secrets set "DemoUser:Username" "<USERNAME_DEMO>" --project .\UTS_IF133_1003240034.Api
dotnet user-secrets set "DemoUser:PasswordHash" "<HASH_IDENTITY_V3_HASIL_GENERATOR>" --project .\UTS_IF133_1003240034.Api
dotnet user-secrets set "Jwt:Issuer" "<ISSUER>" --project .\UTS_IF133_1003240034.Api
dotnet user-secrets set "Jwt:Audience" "<AUDIENCE>" --project .\UTS_IF133_1003240034.Api
dotnet user-secrets set "Jwt:Key" "<BASE64_DARI_MINIMAL_32_BYTE_RANDOM>" --project .\UTS_IF133_1003240034.Api
```

`Jwt:Key` harus Base64 dari sekurangnya 32 byte acak kriptografis; gunakan
64 byte untuk konfigurasi demo ini. Gunakan issuer, audience, dan key yang
sama untuk penerbitan serta validasi token. Jangan mencetak atau membagikan
nilainya. Untuk deployment non-Development, masukkan konfigurasi melalui
secret manager/environment yang sesuai, bukan User Secrets.

## Menjalankan backend

Jalankan dari root repository. Pastikan User Secrets sudah diatur sebelum
menjalankan API atau EF Core tools:

```powershell
dotnet restore
dotnet ef database update --project .\UTS_IF133_1003240034.Api
dotnet build
dotnet run --project .\UTS_IF133_1003240034.Api --launch-profile http
```

Migration `InitialCreate` membuat tabel `Products` dan unique index untuk
`Code`. API tersedia di `http://localhost:5149`; OpenAPI/Swagger UI hanya
diaktifkan pada Development.

## Menjalankan frontend

```powershell
Set-Location .\inventory-frontend
npm install
npm start
```

Buka `http://localhost:4200/login`. Development server memakai
[`proxy.conf.json`](inventory-frontend/proxy.conf.json) dari konfigurasi
`serve` di `angular.json`; request relatif `/api/...` diteruskan ke
`http://localhost:5149`. Proxy ini khusus development, bukan konfigurasi
deployment production. Tidak ada kebijakan CORS luas yang diaktifkan backend.

## API contract

Semua endpoint `ProductsController` memerlukan header
`Authorization: Bearer <accessToken>`. Login bersifat anonymous.

### Authentication

| Method dan route | Request | Sukses | Kegagalan |
|---|---|---|---|
| `POST /api/Auth/login` | `{ "username": "...", "password": "..." }` | `200 OK`, JSON `tokenType`, `accessToken`, `expiresAtUtc` | `400 Bad Request` untuk request tidak valid; `401 Unauthorized` untuk kredensial salah; `500` untuk error tak terduga |

JWT berlaku 60 menit. Jangan menaruh token di repository atau log.

### Products

Create dan update menerima `code`, `name`, `price`, `stock`, dan `isActive`.
`code` wajib dan maksimal 20 karakter; `name` wajib dan maksimal 100
karakter; `price` harus lebih dari 0; `stock` harus minimal 0. `Code` unik.
Response `ProductReadDto` berisi `id`, `code`, `name`, `price`, `stock`, dan
`isActive`. Frontend mengirim `isActive` (default form Create adalah `true`).

| Method dan route | Hasil utama | Status penting |
|---|---|---|
| `GET /api/Products` | Daftar `ProductReadDto` | `200`, `401`, `500` |
| `GET /api/Products/{id}` | Satu produk | `200`, `401`, `404`, `500` |
| `POST /api/Products` | Membuat produk | `201`, `400`, `401`, `409`, `500` |
| `PUT /api/Products/{id}` | Memperbarui produk | `204`, `400`, `401`, `404`, `409`, `500` |
| `DELETE /api/Products/{id}` | Menghapus produk | `204`, `401`, `404`, `500` |

## Authentication dan authorization flow

1. User mengirim username/password ke `POST /api/Auth/login`.
2. API memverifikasi password dengan `PasswordHasher<object>`. Login valid
   menerima JWT Bearer; login gagal menerima respons generik `401`.
3. Angular menyimpan token **hanya di memory** dan interceptor menambahkan
   Bearer header pada request `/api/Products`.
4. Route guard melindungi `/products`; API juga melindungi seluruh endpoint
   Products. Respons API `401` atau token kedaluwarsa menghapus sesi frontend
   dan mengarahkan user ke `/login`.
5. Logout menghapus token dari memory browser.

## Testing

Jalankan backend integration tests dari root:

```powershell
dotnet test .\UTS_IF133_1003240034.Api.Tests\UTS_IF133_1003240034.Api.Tests.csproj
```

Jalankan Angular unit tests:

```powershell
Set-Location .\inventory-frontend
npm test -- --watch=false
```

Backend integration tests menggunakan kredensial sintetis dan SQLite in-memory,
terpisah dari User Secrets serta `inventory.db` lokal.

Hasil yang sudah diverifikasi untuk versi proyek ini:

- Backend integration tests: **4/4 passed**.
- Angular unit tests: **30/30 passed**.
- Pengujian browser yang dilaporkan untuk CRUD dan login: berhasil.

## Known issues dan limitations

- Authentication memakai satu akun demonstrasi; belum ada ASP.NET Core Identity
  database, registrasi, role, atau multi-user management.
- Token hanya disimpan di memory, sehingga refresh browser meminta login ulang.
  Logout menghapus salinan di browser, tetapi tidak mencabut token yang sudah
  diterbitkan sebelum masa berlaku berakhir. Belum ada refresh/revocation flow.
- XSS pada origin frontend berpotensi mengakses token selama sesi aktif.
- Proxy hanya untuk development. Deployment terpisah frontend/API masih
  memerlukan HTTPS, secret management, dan konfigurasi origin/CORS yang
  dibatasi sesuai domain deployment.
- SQLite adalah database lokal; backup, strategi deployment, dan concurrency
  production belum dikonfigurasi.

## Next milestone menuju UAS

- Tentukan kebutuhan multi-user dan lifecycle token; implementasikan refresh,
  revocation, rate limiting, dan kontrol akses bila dibutuhkan.
- Siapkan deployment HTTPS, secret manager, CORS allowlist, serta backup dan
  pemulihan database.
- Tambahkan CI untuk backend/frontend build dan tests serta browser E2E yang
  berjalan di environment terisolasi.
