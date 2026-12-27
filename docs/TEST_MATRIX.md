# Test Matrix

## Verification evidence summary

- Backend automated tests: **10/10 passed**
- Frontend automated tests: **64/64 passed**
- Backend Release publish: **PASS**
- Frontend production build: **PASS**
- Published API smoke test: **PASS**
- Production deployment smoke testing: **NOT CLAIMED**

Evidence types:

- **Automated backend**: xUnit integration tests using isolated SQLite
  in-memory infrastructure.
- **Automated frontend**: Angular/Vitest unit tests using HTTP testing.
- **Manual UAT**: browser interaction performed during earlier UAT work.
- **Published smoke**: the Release-published DLL executed in a temporary
  isolated environment.

## UAT matrix

| ID | Objective | Expected result | Actual result | Status | Evidence type | Limitations |
|---|---|---|---|---|---|---|
| UAT-01 | Clean startup | Backend and frontend start without critical errors | Backend/frontend development startup verified | PASS | Manual UAT + published smoke | No production host deployment |
| UAT-02 | Valid login | Valid synthetic credentials return 200 and JWT | Valid login returned 200 and JWT response | PASS | Backend integration, frontend automated, published smoke | Real-user credentials were not used |
| UAT-03 | Invalid login | Invalid credentials return 401 and safe feedback | Invalid login returned 401; frontend error feedback verified | PASS | Backend integration, frontend automated, published smoke | Synthetic credentials only |
| UAT-04 | Protected endpoint without token | Products endpoint returns 401 | Direct and proxy unauthenticated requests returned 401 | PASS | Published smoke + backend integration | No browser interaction required |
| UAT-05 | Product list | Authenticated list loads or displays a valid empty state | List loading/empty behavior verified | PASS | Frontend automated + backend integration | Existing database contents were not changed |
| UAT-06 | Create valid product | Valid product is created and displayed | Create success flow verified by frontend tests | PASS | Frontend automated + manual UAT | Backend create integration test is not a separate positive CRUD test |
| UAT-07 | Invalid product validation | Empty name, negative price, negative stock return 400; duplicate code returns 409; no persistence | Backend tests asserted 400/409 and unchanged product count | PASS | Backend integration + frontend automated | Synthetic isolated database only |
| UAT-08 | Update product | Valid update succeeds and UI refreshes | Update success flow verified | PASS | Frontend automated + manual UAT | No backend positive update integration test |
| UAT-09 | Delete product | Confirmed delete succeeds and list refreshes | Delete success flow verified | PASS | Frontend automated + manual UAT | No backend positive delete integration test |
| UAT-10 | Product ID not found | Authenticated nonexistent ID returns 404; unauthenticated request returns 401 | Both exact statuses verified | PASS | Backend integration | Isolated SQLite only |
| UAT-11 | Backend unavailable | Network failure shows error, loading terminates, retry is available, no false success | Frontend tests verified network error, loading termination, retry, submit re-enable, and no false success | PASS | Frontend automated | Actual backend process termination was not used |
| UAT-12 | Regression testing | Core login, CRUD, routing, validation, and error behavior remain stable | Backend 10/10 and frontend 64/64 passed; builds/publish passed | PASS | Automated backend/frontend + build/publish | Production deployment not tested |

## Test case traceability

Backend test file:

- `UTS_IF133_1003240034.Api.Tests/AuthenticationTests.cs`

Frontend test files include:

- `inventory-frontend/src/app/auth.spec.ts`
- `inventory-frontend/src/app/app.spec.ts`
- `inventory-frontend/src/app/product-form-page.spec.ts`
- `inventory-frontend/src/app/product-detail-page.spec.ts`
- `inventory-frontend/src/app/routes.spec.ts`
- `inventory-frontend/src/app/products-navigation.spec.ts`
- `inventory-frontend/src/app/services/product.service.spec.ts`

## Verification limitations

- Production deployment was not performed.
- Browser automation was not used for every manual UAT step.
- Existing production database records were not modified.
- Published artifact smoke testing used a temporary isolated database.
