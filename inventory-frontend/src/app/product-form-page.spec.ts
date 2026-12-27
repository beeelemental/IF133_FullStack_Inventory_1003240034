import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { Subject, of, throwError } from 'rxjs';
import { Product } from './models/product';
import { ProductFormPage } from './product-form-page';
import { ProductService } from './services/product.service';

describe('ProductFormPage', () => {
  const route = {
    snapshot: {
      data: {} as Record<string, unknown>,
      paramMap: convertToParamMap({ id: '42' }),
    },
  };
  const productService = {
    getProduct: vi.fn(),
    createProduct: vi.fn(),
    updateProduct: vi.fn(),
  };

  beforeEach(() => {
    productService.getProduct.mockReset();
    productService.createProduct.mockReset();
    productService.updateProduct.mockReset();
    route.snapshot.data = { mode: 'create' };
    route.snapshot.paramMap = convertToParamMap({ id: '42' });

    TestBed.configureTestingModule({
      imports: [ProductFormPage],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: route },
        { provide: ProductService, useValue: productService },
      ],
    });
  });

  it('initializes create mode with empty/default form values', () => {
    const fixture = createFixture();

    expect(fixture.nativeElement.querySelector('h1').textContent).toContain('Tambah Produk');
    expect(fixture.nativeElement.querySelector('#product-code').value).toBe('');
    expect(fixture.nativeElement.querySelector('#product-name').value).toBe('');
    expect(fixture.nativeElement.querySelector('#product-price').value).toBe('');
    expect(fixture.nativeElement.querySelector('#product-stock').value).toBe('0');
    expect(fixture.nativeElement.querySelector('#product-active').checked).toBe(true);
    expect(productService.getProduct).not.toHaveBeenCalled();
  });

  it('initializes edit mode and requests the product by ID', () => {
    route.snapshot.data = { mode: 'edit' };
    productService.getProduct.mockReturnValue(new Subject<Product>());

    const fixture = createFixture();

    expect(productService.getProduct).toHaveBeenCalledWith(42);
    expect(fixture.nativeElement.textContent).toContain('Memuat data produk');
  });

  it('prefills the edit form from the API response', () => {
    route.snapshot.data = { mode: 'edit' };
    productService.getProduct.mockReturnValue(of(createProduct()));

    const fixture = createFixture();

    expect(fixture.nativeElement.querySelector('#product-code').value).toBe('PRD-042');
    expect(fixture.nativeElement.querySelector('#product-name').value).toBe('Keyboard');
    expect(fixture.nativeElement.querySelector('#product-price').value).toBe('250000');
    expect(fixture.nativeElement.querySelector('#product-stock').value).toBe('8');
    expect(fixture.nativeElement.querySelector('#product-active').checked).toBe(true);
  });

  it('rejects invalid edit IDs', () => {
    route.snapshot.data = { mode: 'edit' };
    route.snapshot.paramMap = convertToParamMap({ id: '0' });

    const fixture = createFixture();

    expect(productService.getProduct).not.toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('Produk tidak ditemukan');
  });

  it('shows required field validation and prevents create', () => {
    const fixture = createFixture();

    fixture.nativeElement.querySelector('.submit-button').click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Code wajib diisi');
    expect(fixture.nativeElement.textContent).toContain('Name wajib diisi');
    expect(fixture.nativeElement.textContent).toContain('Price wajib diisi');
    expect(productService.createProduct).not.toHaveBeenCalled();
  });

  it('shows price validation and prevents create', () => {
    const fixture = createFixture();
    fillValidForm(fixture);
    setInput(fixture, '#product-price', '0');
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.submit-button').click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Price harus lebih besar dari 0');
    expect(productService.createProduct).not.toHaveBeenCalled();
  });

  it('shows stock validation and prevents create', () => {
    const fixture = createFixture();
    fillValidForm(fixture);
    setInput(fixture, '#product-stock', '1.5');
    fixture.detectChanges();

    fixture.nativeElement.querySelector('.submit-button').click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Stock harus berupa bilangan bulat',
    );
    expect(productService.createProduct).not.toHaveBeenCalled();
  });

  it('posts a valid create request and navigates to products', () => {
    const fixture = createFixture();
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    productService.createProduct.mockReturnValue(of(createProduct()));
    fillValidForm(fixture);

    fixture.nativeElement.querySelector('.submit-button').click();

    expect(productService.createProduct).toHaveBeenCalledWith({
      code: 'PRD-043',
      name: 'Mouse',
      price: 125000,
      stock: 4,
      isActive: true,
    });
    expect(navigate).toHaveBeenCalledWith('/products');
  });

  it('puts a valid edit request and navigates to products', () => {
    route.snapshot.data = { mode: 'edit' };
    productService.getProduct.mockReturnValue(of(createProduct()));
    productService.updateProduct.mockReturnValue(of(undefined));
    const fixture = createFixture();
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    setInput(fixture, '#product-code', 'PRD-010');
    setInput(fixture, '#product-name', 'Keyboard Pro');
    setInput(fixture, '#product-price', '350000');
    setInput(fixture, '#product-stock', '11');

    fixture.nativeElement.querySelector('.submit-button').click();

    expect(productService.updateProduct).toHaveBeenCalledWith(42, {
      code: 'PRD-010',
      name: 'Keyboard Pro',
      price: 350000,
      stock: 11,
      isActive: true,
    });
    expect(navigate).toHaveBeenCalledWith('/products');
  });

  it('shows duplicate-code error for 409', () => {
    const fixture = createFixture();
    productService.createProduct.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 409 })),
    );
    fillValidForm(fixture);

    fixture.nativeElement.querySelector('.submit-button').click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain(
      'Kode produk sudah digunakan',
    );
  });

  it('shows product-not-found error for 404', () => {
    route.snapshot.data = { mode: 'edit' };
    productService.getProduct.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 404 })),
    );

    const fixture = createFixture();

    expect(fixture.nativeElement.textContent).toContain('Produk tidak ditemukan');
  });

  it('shows unauthorized error for 401', () => {
    route.snapshot.data = { mode: 'edit' };
    productService.getProduct.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 401 })),
    );

    const fixture = createFixture();

    expect(fixture.nativeElement.textContent).toContain('Sesi tidak valid');
  });

  it('shows API error for a non-404 failure', () => {
    route.snapshot.data = { mode: 'edit' };
    productService.getProduct.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500 })),
    );

    const fixture = createFixture();

    expect(fixture.nativeElement.textContent).toContain(
      'Data produk belum dapat dimuat',
    );
  });

  it('prevents duplicate submissions while save is in progress', () => {
    const fixture = createFixture();
    const response = new Subject<Product>();
    productService.createProduct.mockReturnValue(response);
    fillValidForm(fixture);
    const submitButton = fixture.nativeElement.querySelector('.submit-button');

    submitButton.click();
    fixture.detectChanges();
    submitButton.click();

    expect(productService.createProduct).toHaveBeenCalledTimes(1);
    expect(submitButton.disabled).toBe(true);
  });

  it('navigates to products when cancel is clicked', () => {
    const fixture = createFixture();
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    fixture.nativeElement.querySelector('.cancel-button').click();

    expect(navigate).toHaveBeenCalledWith('/products');
  });

  function createFixture(): ComponentFixture<ProductFormPage> {
    const fixture = TestBed.createComponent(ProductFormPage);
    fixture.detectChanges();
    return fixture;
  }

  function fillValidForm(fixture: ComponentFixture<ProductFormPage>): void {
    setInput(fixture, '#product-code', 'PRD-043');
    setInput(fixture, '#product-name', 'Mouse');
    setInput(fixture, '#product-price', '125000');
    setInput(fixture, '#product-stock', '4');
    fixture.detectChanges();
  }

  function setInput(
    fixture: ComponentFixture<ProductFormPage>,
    selector: string,
    value: string,
  ): void {
    const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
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
