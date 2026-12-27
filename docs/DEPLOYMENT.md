# Deployment

## Scope

This document distinguishes tested local procedures from untested production
deployment.

## Local development

Backend:

```powershell
dotnet restore UTS_IF133_1003240034.slnx
dotnet build UTS_IF133_1003240034.slnx
dotnet run --project .\UTS_IF133_1003240034.Api --launch-profile http
```

Frontend:

```powershell
Set-Location .\inventory-frontend
npm install
npm start
```

Development API: `http://localhost:5149`
Development frontend: `http://localhost:4200`

The Angular development proxy forwards `/api/**` to the backend.

## Release build and publish

Backend:

```powershell
dotnet build UTS_IF133_1003240034.slnx --configuration Release
dotnet publish .\UTS_IF133_1003240034.Api\UTS_IF133_1003240034.Api.csproj --configuration Release --output <PUBLISH_DIRECTORY>
```

Frontend:

```powershell
Set-Location .\inventory-frontend
npm run build
```

The verified frontend output is `inventory-frontend/dist/inventory-frontend`.

## Runtime requirements

- .NET 10 runtime
- ASP.NET Core 10 shared framework
- SQLite native runtime for the target platform
- Environment-specific authentication configuration
- Writable SQLite database location or a separately managed database strategy

The published runtime configuration targets `net10.0`.

## Required environment variables

The API requires:

- `DemoUser__Username`
- `DemoUser__PasswordHash`
- `Jwt__Issuer`
- `Jwt__Audience`
- `Jwt__Key`
- `ConnectionStrings__DefaultConnection`

The environment-variable names use double underscores for configuration
sections.

Do not place real credentials or signing keys in source files or documentation.

## SQLite considerations

- The local configuration uses `Data Source=inventory.db`.
- Startup does not automatically migrate or seed the database.
- Apply the existing migration deliberately before first use.
- Ensure the runtime account can create/read/write the database and directory.
- Back up the database before deployment or schema changes.
- SQLite concurrency and availability may require a different database provider
  for a production workload.

## Deployment prerequisites

For a real production deployment:

1. Provide HTTPS termination.
2. Supply authentication configuration through a secret manager/environment.
3. Configure a bounded CORS allowlist if frontend and API are separate origins.
4. Configure database location and backups.
5. Apply migrations deliberately.
6. Configure logging and monitoring.
7. Test the actual host, URL routing, and frontend/API integration.

## Tested versus untested

Tested locally:

- Backend Release publish
- Published DLL startup using synthetic configuration
- Temporary isolated SQLite database
- Unauthorized, invalid-login, valid-login, and authenticated Products GET
- Frontend production build

Not tested:

- Production hosting platform
- Production HTTPS certificate and redirect behavior
- Production CORS policy
- Production secret-manager integration
- Production database backup/recovery
- Full browser E2E against a production deployment

Production deployment remains a separate verification checkpoint.
