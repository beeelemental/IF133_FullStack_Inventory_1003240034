import { HttpErrorResponse } from '@angular/common/http';
import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ActivatedRoute,
  convertToParamMap,
  provideRouter,
} from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { Product } from './models/product';
import { ProductDetailPage } from './product-detail-page';
import { ProductService } from './services/product.service';

@Component({ template: '' })
class TestRouteComponent {}

describe('ProductDetailPage', () => {
  const route = {
    snapshot: {
      paramMap: convertToParamMap({ id: '42' }),
    },
  };
  const productService = {
    getProduct: vi.fn(),
  };

  beforeEach(() => {
    productService.getProduct.mockReset();
    route.snapshot.paramMap = convertToParamMap({ id: '42' });

    TestBed.configureTestingModule({
      imports: [ProductDetailPage],
      providers: [
        provideRouter([
          { path: 'products', component: TestRouteComponent },
          { path: 'products/:id/edit', component: TestRouteComponent },
          { path: 'login', component: TestRouteComponent },
        ]),
        { provide: ActivatedRoute, useValue: route },
        { provide: ProductService, useValue: productService },
      ],
    });
  });

  it('reads a valid product ID and loads the product', () => {
    const product = createProduct();
    productService.getProduct.mockReturnValue(of(product));

    const fixture = createFixture();

    expect(productService.getProduct).toHaveBeenCalledWith(42);
    expect(fixture.nativeElement.textContent).toContain('Keyboard');
    expect(fixture.nativeElement.textContent).toContain('PRD-042');
  });

  it.each(['abc', '0', '-1', '1.5', '1e2', ''])(
    'rejects invalid product ID "%s"',
    (id) => {
      route.snapshot.paramMap = convertToParamMap({ id });

      const fixture = createFixture();

      expect(productService.getProduct).not.toHaveBeenCalled();
      expect(fixture.nativeElement.textContent).toContain('ID produk tidak valid');
    },
  );

  it('shows loading and actual backend fields after a successful GET', () => {
    const response = new Subject<Product>();
    productService.getProduct.mockReturnValue(response);
    const fixture = createFixture();

    expect(fixture.nativeElement.textContent).toContain('Memuat detail produk');

    response.next(createProduct());
    response.complete();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('ID');
    expect(fixture.nativeElement.textContent).toContain('Code');
    expect(fixture.nativeElement.textContent).toContain('Name');
    expect(fixture.nativeElement.textContent).toContain('Price');
    expect(fixture.nativeElement.textContent).toContain('Stock');
    expect(fixture.nativeElement.textContent).toContain('IsActive');
    expect(fixture.nativeElement.textContent).toContain('Keyboard');
    expect(fixture.nativeElement.textContent).toContain('PRD-042');
    expect(fixture.nativeElement.textContent).toContain('Aktif');
  });

  it('shows a not-found state for a 404 response', () => {
    productService.getProduct.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 404 })),
    );

    const fixture = createFixture();

    expect(fixture.nativeElement.textContent).toContain('Produk tidak ditemukan');
  });

  it('shows an API error state for a non-404 failure', () => {
    productService.getProduct.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500 })),
    );

    const fixture = createFixture();

    expect(fixture.nativeElement.textContent).toContain(
      'Detail produk belum dapat dimuat',
    );
  });

  it('shows an unauthorized state for a 401 response', () => {
    productService.getProduct.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 401 })),
    );

    const fixture = createFixture();

    expect(fixture.nativeElement.textContent).toContain('Sesi tidak valid');
  });

  it('provides back and edit navigation links', () => {
    productService.getProduct.mockReturnValue(of(createProduct()));

    const fixture = createFixture();
    const links = Array.from(fixture.nativeElement.querySelectorAll('a')) as HTMLAnchorElement[];

    expect(links.some((link) => link.getAttribute('href') === '/products')).toBe(true);
    expect(
      links.some((link) => link.getAttribute('href') === '/products/42/edit'),
    ).toBe(true);
  });

  function createFixture(): ComponentFixture<ProductDetailPage> {
    const fixture = TestBed.createComponent(ProductDetailPage);
    fixture.detectChanges();
    return fixture;
  }

  function createProduct(): Product {
    return {
      id: 42,
      code: 'PRD-042',
      name: 'Keyboard',
      price: 250000,
      stock: 8,
      isActive: true,
    };
  }
});
