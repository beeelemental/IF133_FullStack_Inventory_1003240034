import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { LoginResponse } from './models/auth';
import { authGuard } from './guards/auth.guard';
import { LoginPage } from './login/login-page';
import { ProductsPage } from './products-page';
import { authInterceptor } from './interceptors/auth.interceptor';
import { AuthService } from './services/auth.service';

describe('Authentication', () => {
  let httpTestingController: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [LoginPage, ProductsPage],
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
        provideRouter([]),
      ],
    }).compileComponents();

    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    TestBed.inject(AuthService).logout();
    httpTestingController.verify();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('stores the returned access token only in memory and clears it on logout', () => {
    const auth = TestBed.inject(AuthService);
    auth.login({ username: 'demo-user', password: 'test-password' }).subscribe();

    const request = httpTestingController.expectOne('/api/Auth/login');
    expect(request.request.method).toBe('POST');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush(loginResponse());

    expect(auth.authenticated()).toBe(true);
    expect(auth.getAccessToken()).toBe('memory-only-test-token');
    expect(window.localStorage.getItem('accessToken')).toBeNull();
    expect(window.sessionStorage.getItem('accessToken')).toBeNull();

    auth.logout();
    expect(auth.authenticated()).toBe(false);
    expect(auth.getAccessToken()).toBeNull();
  });

  it('rejects an already-expired login response', () => {
    const auth = TestBed.inject(AuthService);
    let loginError: unknown;
    auth.login({ username: 'demo-user', password: 'test-password' }).subscribe({
      error: (error: unknown) => (loginError = error),
    });

    httpTestingController.expectOne('/api/Auth/login').flush(loginResponse(-1000));

    expect(loginError).toBeInstanceOf(Error);
    expect(auth.authenticated()).toBe(false);
    expect(auth.getAccessToken()).toBeNull();
  });

  it('clears an authenticated session and redirects when the token expires', () => {
    vi.useFakeTimers();
    const auth = TestBed.inject(AuthService);
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    auth.login({ username: 'demo-user', password: 'test-password' }).subscribe();
    httpTestingController.expectOne('/api/Auth/login').flush(loginResponse(1000));

    vi.advanceTimersByTime(1001);

    expect(auth.authenticated()).toBe(false);
    expect(auth.getAccessToken()).toBeNull();
    expect(navigate).toHaveBeenCalledWith('/login');
  });

  it('attaches a bearer token to Products requests', () => {
    const auth = TestBed.inject(AuthService);
    auth.login({ username: 'demo-user', password: 'test-password' }).subscribe();
    httpTestingController.expectOne('/api/Auth/login').flush(loginResponse());

    TestBed.inject(HttpClient).get('/api/Products').subscribe();
    const request = httpTestingController.expectOne('/api/Products');

    expect(request.request.headers.get('Authorization')).toBe(
      'Bearer memory-only-test-token',
    );
    request.flush([]);
  });

  it('clears the session and redirects after a protected API returns 401', () => {
    const auth = TestBed.inject(AuthService);
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    auth.login({ username: 'demo-user', password: 'test-password' }).subscribe();
    httpTestingController.expectOne('/api/Auth/login').flush(loginResponse());

    let requestError: unknown;
    TestBed.inject(HttpClient).get('/api/Products').subscribe({
      error: (error: unknown) => (requestError = error),
    });
    httpTestingController
      .expectOne('/api/Products')
      .flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(requestError).toBeDefined();
    expect(auth.authenticated()).toBe(false);
    expect(navigate).toHaveBeenCalledWith('/login');
  });

  it('redirects unauthenticated users and allows authenticated users through the guard', () => {
    const auth = TestBed.inject(AuthService);
    const router = TestBed.inject(Router);
    const route = {} as ActivatedRouteSnapshot;
    const state = { url: '/products' } as RouterStateSnapshot;

    const redirect = TestBed.runInInjectionContext(() => authGuard(route, state));
    expect(redirect).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(redirect as UrlTree)).toBe('/login');

    auth.login({ username: 'demo-user', password: 'test-password' }).subscribe();
    httpTestingController.expectOne('/api/Auth/login').flush(loginResponse());
    expect(TestBed.runInInjectionContext(() => authGuard(route, state))).toBe(true);
  });

  it('shows an invalid-credentials message for login 401', () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    setInput(fixture, '#username', 'demo-user');
    setInput(fixture, '#password', 'wrong-password');
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.login-button').click();
    fixture.detectChanges();

    const request = httpTestingController.expectOne('/api/Auth/login');
    expect(fixture.nativeElement.textContent).toContain('Memeriksa');
    request.flush({}, { status: 401, statusText: 'Unauthorized' });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Username atau password tidak valid.',
    );
    expect(fixture.nativeElement.querySelector('.login-button').disabled).toBe(false);
  });

  it('shows a network error and returns to idle after login fails', () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    setInput(fixture, '#username', 'demo-user');
    setInput(fixture, '#password', 'test-password');
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.login-button').click();

    httpTestingController
      .expectOne('/api/Auth/login')
      .error(new ProgressEvent('error'));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Tidak dapat terhubung ke server.',
    );
    expect(fixture.nativeElement.querySelector('.login-button').disabled).toBe(false);
  });

  it('shows a safe message for login server errors', () => {
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    setInput(fixture, '#username', 'demo-user');
    setInput(fixture, '#password', 'test-password');
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.login-button').click();

    httpTestingController
      .expectOne('/api/Auth/login')
      .flush({}, { status: 500, statusText: 'Server Error' });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Login tidak dapat diproses. Silakan coba lagi.',
    );
    expect(fixture.nativeElement.querySelector('.login-button').disabled).toBe(false);
  });

  it('routes to products after login and logs out from the products page', () => {
    const auth = TestBed.inject(AuthService);
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(LoginPage);
    fixture.detectChanges();
    setInput(fixture, '#username', 'demo-user');
    setInput(fixture, '#password', 'test-password');
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.login-button').click();

    httpTestingController.expectOne('/api/Auth/login').flush(loginResponse());
    fixture.detectChanges();

    expect(auth.authenticated()).toBe(true);
    expect(navigate).toHaveBeenCalledWith('/products');

    const productsFixture = TestBed.createComponent(ProductsPage);
    productsFixture.detectChanges();
    httpTestingController.expectOne('/api/Products').flush([]);
    productsFixture.detectChanges();
    productsFixture.nativeElement.querySelector('.logout-button').click();

    expect(auth.authenticated()).toBe(false);
    expect(navigate).toHaveBeenCalledWith('/login');
  });
});

function loginResponse(expirationOffsetMs = 60_000): LoginResponse {
  return {
    tokenType: 'Bearer',
    accessToken: 'memory-only-test-token',
    expiresAtUtc: new Date(Date.now() + expirationOffsetMs).toISOString(),
  };
}

function setInput(
  fixture: ReturnType<typeof TestBed.createComponent<LoginPage>>,
  selector: string,
  value: string,
): void {
  const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}
