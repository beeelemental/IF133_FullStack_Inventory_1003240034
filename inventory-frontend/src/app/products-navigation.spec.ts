import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, RouterOutlet, provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { AuthService } from './services/auth.service';

@Component({
  imports: [RouterOutlet],
  template: '<router-outlet />',
})
class NavigationHost {}

describe('ProductsPage create navigation', () => {
  let httpTestingController: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NavigationHost],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(routes),
        {
          provide: AuthService,
          useValue: {
            isAuthenticated: () => true,
            logout: () => undefined,
          },
        },
      ],
    }).compileComponents();

    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('navigates to /products/new and renders ProductFormPage', async () => {
    const fixture = TestBed.createComponent(NavigationHost);
    const router = TestBed.inject(Router);
    fixture.detectChanges();

    await router.navigateByUrl('/products');
    await fixture.whenStable();
    fixture.detectChanges();
    httpTestingController.expectOne('/api/Products').flush([]);

    fixture.nativeElement.querySelector('.add-button').click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(router.url).toBe('/products/new');
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain(
      'Tambah Produk',
    );
  });
});

describe('ProductsPage detail navigation', () => {
  let httpTestingController: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [NavigationHost],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter(routes),
        {
          provide: AuthService,
          useValue: {
            isAuthenticated: () => true,
            logout: () => undefined,
          },
        },
      ],
    }).compileComponents();

    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('navigates to /products/:id and renders ProductDetailPage', async () => {
    const fixture = TestBed.createComponent(NavigationHost);
    const router = TestBed.inject(Router);
    fixture.detectChanges();

    await router.navigateByUrl('/products');
    await fixture.whenStable();
    fixture.detectChanges();
    httpTestingController.expectOne('/api/Products').flush([
      {
        id: 42,
        code: 'PRD-042',
        name: 'Keyboard',
        price: 250000,
        stock: 8,
        isActive: true,
      },
    ]);
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.detail-button').click();
    await fixture.whenStable();
    fixture.detectChanges();

    httpTestingController.expectOne('/api/Products/42').flush({
      id: 42,
      code: 'PRD-042',
      name: 'Keyboard',
      price: 250000,
      stock: 8,
      isActive: true,
    });
    fixture.detectChanges();

    expect(router.url).toBe('/products/42');
    expect(fixture.nativeElement.querySelector('h1').textContent).toContain(
      'Detail Produk',
    );
  });
});
