# IF133 Full-Stack Inventory

Individual academic project by **Budi Slamet Riyadi** (NIM **1003240034**).

This repository contains an inventory management application with an ASP.NET
Core REST API, Entity Framework Core/SQLite persistence, JWT authentication,
and an Angular frontend for product CRUD.

## Technology stack

| Area | Technology |
|---|---|
| Backend | ASP.NET Core Web API, .NET 10 |
| Persistence | Entity Framework Core 10, SQLite |
| Authentication | JWT Bearer, HS256, ASP.NET Core Identity password hashing |
| Frontend | Angular standalone, TypeScript, Reactive Forms, RxJS |
| Backend tests | xUnit, `WebApplicationFactory`, SQLite in-memory |
| Frontend tests | Angular unit-test builder, Vitest |

## Architecture summary

```mermaid
flowchart LR
    Browser[Browser]
    Angular[Angular frontend]
    Proxy[Development proxy]
    API[ASP.NET Core API]
    Auth[AuthController]
    Products[ProductsController]
    EF[Entity Framework Core]
    DB[(SQLite)]

    Browser --> Angular
    Angular -->|/api/Auth/login| Proxy
    Proxy --> API --> Auth
    Auth -->|JWT| Angular
    Angular -->|Bearer + /api/Products| Proxy
    Proxy --> API --> Products
    Products --> EF --> DB
```

The development proxy forwards `/api/**` to `http://localhost:5149`.
Production frontend/API hosting requires an explicit deployment strategy;
the backend currently has no application CORS policy.

## Repository structure

```text
.
├── UTS_IF133_1003240034.slnx
├── UTS_IF133_1003240034.Api/
├── UTS_IF133_1003240034.Api.Tests/
├── inventory-frontend/
├── docs/
└── README.md
```

## Prerequisites

- .NET 10 SDK
- Node.js compatible with Angular CLI 22
- npm 11 or a compatible npm version
- EF Core CLI 10 when database migration commands are needed
- Local User Secrets or environment variables for authentication settings

## Authentication configuration

The API requires:

- `DemoUser:Username`
- `DemoUser:PasswordHash`
- `Jwt:Issuer`
- `Jwt:Audience`
- `Jwt:Key`

`DemoUser:PasswordHash` must be an ASP.NET Core Identity V3 password hash.
`Jwt:Key` must be Base64-encoded and contain at least 32 random bytes.

For local development, configure values through .NET User Secrets. Never put
real passwords, hashes, or signing keys in source files or this README.

Example placeholders:

```powershell
dotnet user-secrets set "DemoUser:Username" "<USERNAME>" --project .\UTS_IF133_1003240034.Api
dotnet user-secrets set "DemoUser:PasswordHash" "<IDENTITY_V3_HASH>" --project .\UTS_IF133_1003240034.Api
dotnet user-secrets set "Jwt:Issuer" "<ISSUER>" --project .\UTS_IF133_1003240034.Api
dotnet user-secrets set "Jwt:Audience" "<AUDIENCE>" --project .\UTS_IF133_1003240034.Api
dotnet user-secrets set "Jwt:Key" "<BASE64_RANDOM_KEY>" --project .\UTS_IF133_1003240034.Api
```

For non-development hosting, provide the same settings through the hosting
platform's secret/environment configuration.

## Backend setup and run

From the repository root:

```powershell
dotnet restore UTS_IF133_1003240034.slnx
dotnet build UTS_IF133_1003240034.slnx
dotnet run --project .\UTS_IF133_1003240034.Api --launch-profile http
```

The HTTP launch profile uses `http://localhost:5149`.

The existing migration can be applied when an initialized database is needed:

```powershell
dotnet ef database update --project .\UTS_IF133_1003240034.Api
```

The API does not automatically migrate or seed the database during startup.

## Frontend setup and run

From `inventory-frontend`:

```powershell
npm install
npm start
```

Open `http://localhost:4200/login`. The development proxy forwards `/api/**`
to `http://localhost:5149`.

## Tests

From the repository root:

```powershell
dotnet test UTS_IF133_1003240034.slnx
```

From `inventory-frontend`:

```powershell
npm test -- --watch=false
```

Verified baseline:

- Backend: 10/10 tests passed
- Frontend: 64/64 tests passed

## Build and publish

Backend build:

```powershell
dotnet build UTS_IF133_1003240034.slnx
```

Backend Release publish:

```powershell
dotnet publish .\UTS_IF133_1003240034.Api\UTS_IF133_1003240034.Api.csproj --configuration Release --output <PUBLISH_DIRECTORY>
```

Frontend production build:

```powershell
Set-Location .\inventory-frontend
npm run build
```

Verified baseline:

- Backend Release publish passed
- Frontend production build passed
- Published API smoke test passed

Publishing does not prove production deployment or runtime hosting works.

## Security considerations

- JWT is stored only in Angular memory.
- Authentication routes are anonymous; product routes require a valid JWT.
- Login failure responses are generic.
- The JWT signing key and password hash are external configuration.
- HTTPS and a bounded CORS policy are required for separate-origin production
  hosting.
- No refresh-token or revocation flow is implemented.
- A browser XSS vulnerability could expose an in-memory token.

## Known limitations

- Single demo account; no multi-user registration or role management.
- Refreshing the browser requires login again.
- No refresh-token or server-side revocation flow.
- SQLite is local-file persistence; backup and production concurrency require
  a deployment-specific strategy.
- The development proxy is not a production routing solution.
- No production CORS policy is configured.
- Production deployment and hosting were not verified.

## Detailed documentation

- [Architecture](docs/ARCHITECTURE.md)
- [API contract](docs/API_CONTRACT.md)
- [Test matrix](docs/TEST_MATRIX.md)
- [Defect report](docs/DEFECT_REPORT.md)
- [Individual contribution](docs/INDIVIDUAL_CONTRIBUTION.md)
- [Deployment](docs/DEPLOYMENT.md)
