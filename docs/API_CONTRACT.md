# API Contract

Base route: `/api`.

JSON property names are emitted in camelCase by ASP.NET Core's configured JSON
behavior.

## Authentication

### POST `/api/Auth/login`

- Authentication: none (`AllowAnonymous`)
- Request:

```json
{
  "username": "string",
  "password": "string"
}
```

- `username` and `password` are required.
- Response `200 OK`:

```json
{
  "tokenType": "Bearer",
  "accessToken": "<JWT>",
  "expiresAtUtc": "ISO-8601 UTC timestamp"
}
```

- `401 Unauthorized` for invalid credentials.
- `400 Bad Request` for an invalid/missing request body.
- `500` for an unexpected server error.
- JWT lifetime is 60 minutes.

## Product endpoints

All product endpoints require:

```http
Authorization: Bearer <accessToken>
```

The `ProductReadDto` response structure is:

```json
{
  "id": 1,
  "code": "PRD-001",
  "name": "Keyboard",
  "price": 250000,
  "stock": 8,
  "isActive": true
}
```

### GET `/api/Products`

- Returns all products.
- `200 OK`: array of `ProductReadDto`.
- `401 Unauthorized`: missing/invalid JWT.
- `500`: unexpected server error.

### GET `/api/Products/{id}`

- `{id}` must be an integer.
- `200 OK`: one `ProductReadDto`.
- `401 Unauthorized`: missing/invalid JWT.
- `404 Not Found`: product ID does not exist.
- `500`: unexpected server error.

### POST `/api/Products`

- Request:

```json
{
  "code": "PRD-001",
  "name": "Keyboard",
  "price": 250000,
  "stock": 8,
  "isActive": true
}
```

- Validation:
  - `code` required, maximum 20 characters
  - `name` required, maximum 100 characters
  - `price` must be at least 0.01
  - `stock` must be at least 0
  - `isActive` is a boolean
- `201 Created`: created `ProductReadDto`
- `400 Bad Request`: DTO validation failure
- `401 Unauthorized`: missing/invalid JWT
- `409 Conflict`: product code already exists
- `500`: unexpected server error

### PUT `/api/Products/{id}`

- `{id}` must be an integer.
- Request structure and validation are the same as POST.
- `204 No Content`: update succeeded.
- `400 Bad Request`: DTO validation failure.
- `401 Unauthorized`: missing/invalid JWT.
- `404 Not Found`: product ID does not exist.
- `409 Conflict`: another product uses the code.
- `500`: unexpected server error.

### DELETE `/api/Products/{id}`

- `{id}` must be an integer.
- `204 No Content`: deletion succeeded.
- `401 Unauthorized`: missing/invalid JWT.
- `404 Not Found`: product ID does not exist.
- `500`: unexpected server error.

## Error structure

Validation failures use ASP.NET Core validation problem details. Controller
business errors use `ProblemDetails` fields such as `status`, `title`, and
`detail`.

The global exception handler returns a generic `500` problem detail and logs
the exception.
