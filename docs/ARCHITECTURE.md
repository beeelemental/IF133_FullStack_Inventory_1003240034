# Architecture

## System overview

```mermaid
flowchart LR
    Browser[Browser]
    Angular[Angular standalone frontend]
    AuthSvc[AuthService]
    Guard[Auth guard]
    Interceptor[Auth interceptor]
    ProductSvc[ProductService]
    API[ASP.NET Core Web API]
    AuthCtrl[AuthController]
    ProductCtrl[ProductsController]
    JWT[JWT validation]
    EF[EF Core DbContext]
    SQLite[(SQLite inventory.db)]

    Browser --> Angular
    Angular --> Guard
    Angular --> AuthSvc
    Angular --> ProductSvc
    AuthSvc -->|POST /api/Auth/login| API
    API --> AuthCtrl
    AuthCtrl -->|JWT response| AuthSvc
    ProductSvc --> Interceptor
    Interceptor -->|Bearer token| API
    API --> JWT
    JWT --> ProductCtrl
    ProductCtrl --> EF --> SQLite
```

## Component responsibilities

### Angular frontend

- `app.routes.ts` defines login, product list, create, detail, and edit routes.
- `auth.guard.ts` redirects unauthenticated users to `/login`.
- `auth.service.ts` calls the login endpoint and keeps the access token in
  memory.
- `auth.interceptor.ts` adds the Bearer token to `/api/Products` requests.
- `product.service.ts` performs GET, POST, PUT, and DELETE calls.
- Product pages provide reactive forms, loading/error/empty states, and CRUD
  navigation.

### ASP.NET Core API

- `Program.cs` registers controllers, JWT authentication, authorization,
  EF Core SQLite, OpenAPI, exception handling, and middleware.
- `AuthController` verifies a configured demo username/password hash and
  issues a 60-minute JWT.
- `ProductsController` exposes authorized product CRUD endpoints.
- DTO classes apply ASP.NET Core validation attributes.
- `AppDbContext` maps the `Product` entity and unique `Code` index.

### SQLite persistence

- `AppDbContext` has a `DbSet<Product>`.
- `InitialCreate` creates `Products` and its unique `Code` index.
- The application does not migrate or seed during startup.

## Authentication flow

```mermaid
sequenceDiagram
    participant User
    participant Angular
    participant API
    participant Auth as AuthController

    User->>Angular: Enter username/password
    Angular->>API: POST /api/Auth/login
    API->>Auth: Validate request
    Auth->>Auth: Verify configured username and Identity hash
    Auth-->>Angular: 200 with tokenType, accessToken, expiresAtUtc
    Angular->>Angular: Store token in memory
    Angular->>API: GET/POST/PUT/DELETE /api/Products<br/>Authorization: Bearer token
    API-->>Angular: 200/201/204 or validation/error response
```

## Product data flow

1. Angular creates a typed request from the reactive form.
2. `ProductService` sends the request to `/api/Products`.
3. `auth.interceptor.ts` attaches the in-memory JWT.
4. `ProductsController` validates the DTO and checks business rules.
5. EF Core queries or updates `AppDbContext.Products`.
6. SQLite persists the change.
7. The API returns DTO/`ProblemDetails` data.
8. Angular updates loading, success, or error UI state.

## Development and production boundaries

- Development uses Angular's proxy to reach the API.
- The API's OpenAPI/Swagger UI is enabled only in Development.
- Production hosting is not configured by the repository.
- Separate-origin deployment requires an explicit bounded CORS policy.
