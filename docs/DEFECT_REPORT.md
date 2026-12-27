# Defect Report

## Confirmed defects

No confirmed application defects were established by the verified checkpoints.

## Resolved defects

No defect requiring production-code repair was confirmed.

The following test gaps were resolved by adding test-only coverage:

- Product-not-found authenticated/unauthenticated behavior now has dedicated
  backend integration tests.
- Invalid DTO scenarios now verify HTTP 400 and unchanged isolated database
  count.
- Duplicate product code now verifies HTTP 409 and unchanged isolated database
  count.
- Product-list network failure now verifies loading termination and retry.
- Create network failure now verifies submit re-enable and no false success.

These are test coverage improvements, not confirmed production defects.

## Known limitations

- Single demo account; no multi-user or role model.
- Token is held only in memory.
- No refresh-token or server-side revocation mechanism.
- No production CORS policy.
- SQLite is local-file persistence.
- No production deployment or hosting smoke test.
- No browser automation evidence for every manual UAT step.

## Remaining verification gaps

- Positive backend CRUD integration tests for create/update/delete.
- Production HTTPS, CORS, and hosting verification.
- Production database backup/recovery strategy.
- Multi-user authentication lifecycle.
- Full browser automation across all UAT scenarios.

Unverified behavior is recorded as a gap, not as a defect.
