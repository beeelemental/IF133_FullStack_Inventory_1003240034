import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { TestBed } from '@angular/core/testing';
import { ProductsPage } from './products-page';

describe('App', () => {
  let httpTestingController: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ProductsPage],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    }).compileComponents();

    httpTestingController = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('loads and displays products from the API', () => {
    const fixture = TestBed.createComponent(ProductsPage);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Memuat daftar produk');
    const request = httpTestingController.expectOne('/api/Products');
    expect(request.request.method).toBe('GET');
    request.flush([
      {
        id: 1,
        code: 'PRD-001',
        name: 'Keyboard',
        price: 250000,
        stock: 8,
        isActive: true,
      },
    ]);

    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Keyboard');
    expect(fixture.nativeElement.textContent).toContain('PRD-001');
  });

  it('shows an empty state when the API returns no products', () => {
    const fixture = TestBed.createComponent(ProductsPage);
    fixture.detectChanges();
    httpTestingController.expectOne('/api/Products').flush([]);

    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Belum ada produk');
  });

  it('shows an error and retries the request', () => {
    const fixture = TestBed.createComponent(ProductsPage);
    fixture.detectChanges();
    httpTestingController.expectOne('/api/Products').flush('Unavailable', {
      status: 500,
      statusText: 'Server Error',
    });

    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Produk belum dapat dimuat');

    fixture.nativeElement.querySelector('.retry-button')?.click();
    fixture.detectChanges();
    httpTestingController.expectOne('/api/Products').flush([]);

    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Belum ada produk');
  });

  it('shows a network error, terminates loading, and allows retry', () => {
    const fixture = TestBed.createComponent(ProductsPage);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Memuat daftar produk');
    httpTestingController
      .expectOne('/api/Products')
      .error(new ProgressEvent('error'));
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Produk belum dapat dimuat');
    expect(fixture.nativeElement.textContent).not.toContain('Memuat daftar produk');
    expect(fixture.nativeElement.querySelector('.retry-button')).not.toBeNull();

    fixture.nativeElement.querySelector('.retry-button').click();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Memuat daftar produk');

    httpTestingController.expectOne('/api/Products').flush([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Belum ada produk');
  });

  it('shows a confirmation with product name and code without deleting before confirmation', () => {
    const fixture = createDeleteDialog();

    expect(fixture.nativeElement.textContent).toContain('Keyboard');
    expect(fixture.nativeElement.textContent).toContain('PRD-001');
    expect(fixture.nativeElement.querySelector('.confirm-dialog')).not.toBeNull();
    httpTestingController.expectNone('/api/Products/1');

    fixture.nativeElement.querySelector('.cancel-button').click();
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.confirm-dialog')).toBeNull();
    httpTestingController.expectNone('/api/Products/1');
  });

  it('deletes only after confirmation, prevents repeat clicks, refreshes, and shows success', () => {
    const fixture = createDeleteDialog();
    const confirmButton = fixture.nativeElement.querySelector('.delete-button');

    confirmButton.click();
    fixture.detectChanges();
    expect(confirmButton.disabled).toBe(true);
    expect(confirmButton.textContent).toContain('Menghapus');
    confirmButton.click();

    const request = httpTestingController.expectOne('/api/Products/1');
    expect(request.request.method).toBe('DELETE');
    request.flush(null, { status: 204, statusText: 'No Content' });

    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('[role="dialog"]')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('berhasil dihapus');

    httpTestingController.expectOne('/api/Products').flush([]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Belum ada produk');
  });

  it('shows a not-found error and keeps the delete dialog open', () => {
    const fixture = createDeleteDialog();
    fixture.nativeElement.querySelector('.delete-button').click();
    httpTestingController
      .expectOne('/api/Products/1')
      .flush({ title: 'Product not found' }, { status: 404, statusText: 'Not Found' });

    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Produk tidak ditemukan');
    expect(fixture.nativeElement.querySelector('.confirm-dialog')).not.toBeNull();
  });

  it('shows a network error when delete cannot reach the server', () => {
    const fixture = createDeleteDialog();
    fixture.nativeElement.querySelector('.delete-button').click();
    httpTestingController.expectOne('/api/Products/1').error(new ProgressEvent('error'));

    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Tidak dapat terhubung ke server');
  });

  it('shows a server error when delete fails unexpectedly', () => {
    const fixture = createDeleteDialog();
    fixture.nativeElement.querySelector('.delete-button').click();
    httpTestingController
      .expectOne('/api/Products/1')
      .flush({ title: 'Internal server error' }, { status: 500, statusText: 'Server Error' });

    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Terjadi kesalahan pada server');
  });

  it('creates a product, closes the form, refreshes the list, and shows success', () => {
    const fixture = TestBed.createComponent(ProductsPage);
    fixture.detectChanges();
    httpTestingController.expectOne('/api/Products').flush([]);
    fixture.detectChanges();

    openLegacyCreateForm(fixture);
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('#product-active').checked).toBe(true);
    setInput(fixture, '#product-code', 'PRD-002');
    setInput(fixture, '#product-name', 'Mouse Wireless');
    setInput(fixture, '#product-price', '125000');
    setInput(fixture, '#product-stock', '4');
    setCheckbox(fixture, '#product-active', false);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.submit-button').click();

    const createRequest = httpTestingController.expectOne('/api/Products');
    expect(createRequest.request.method).toBe('POST');
    expect(createRequest.request.body).toEqual({
      code: 'PRD-002',
      name: 'Mouse Wireless',
      price: 125000,
      stock: 4,
      isActive: false,
    });
    createRequest.flush({
      id: 2,
      code: 'PRD-002',
      name: 'Mouse Wireless',
      price: 125000,
      stock: 4,
      isActive: false,
    });

    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.create-panel')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('berhasil ditambahkan');

    httpTestingController.expectOne('/api/Products').flush([
      {
        id: 2,
        code: 'PRD-002',
        name: 'Mouse Wireless',
        price: 125000,
        stock: 4,
        isActive: false,
      },
    ]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Mouse Wireless');
  });

  it('shows frontend validation and does not post an invalid product', () => {
    const fixture = TestBed.createComponent(ProductsPage);
    fixture.detectChanges();
    httpTestingController.expectOne('/api/Products').flush([]);
    fixture.detectChanges();

    openLegacyCreateForm(fixture);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.submit-button').click();
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Code wajib diisi');
    expect(fixture.nativeElement.textContent).toContain('Price wajib diisi');
    httpTestingController.expectNone('/api/Products');
  });

  it('shows a duplicate-code message for a 409 response', () => {
    const fixture = createValidProductForm();
    fixture.nativeElement.querySelector('.submit-button').click();
    httpTestingController
      .expectOne('/api/Products')
      .flush({ title: 'Kode produk sudah digunakan' }, { status: 409, statusText: 'Conflict' });

    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Kode produk sudah digunakan');
    expect(fixture.nativeElement.querySelector('.create-panel')).not.toBeNull();
  });

  it('shows API validation details for a 400 response', () => {
    const fixture = createValidProductForm();
    fixture.nativeElement.querySelector('.submit-button').click();
    httpTestingController
      .expectOne('/api/Products')
      .flush(
        { errors: { Code: ['Kode produk maksimal 20 karakter.'] } },
        { status: 400, statusText: 'Bad Request' },
      );

    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Kode produk maksimal 20 karakter.');
  });

  it('shows a network error message when the server is unreachable', () => {
    const fixture = createValidProductForm();
    const submitButton = fixture.nativeElement.querySelector('.submit-button');
    submitButton.click();
    fixture.detectChanges();
    expect(submitButton.disabled).toBe(true);

    httpTestingController.expectOne('/api/Products').error(new ProgressEvent('error'));

    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Tidak dapat terhubung ke server');
    expect(submitButton.disabled).toBe(false);
    expect(fixture.nativeElement.textContent).not.toContain('berhasil ditambahkan');
  });

  it('shows a server error message for unexpected API failures', () => {
    const fixture = createValidProductForm();
    fixture.nativeElement.querySelector('.submit-button').click();
    httpTestingController
      .expectOne('/api/Products')
      .flush({ title: 'Internal server error' }, { status: 500, statusText: 'Server Error' });

    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Terjadi kesalahan pada server');
  });

  it('prefills the edit form, sends PUT, closes, refreshes, and shows success', () => {
    const fixture = createEditForm();
    expect(fixture.nativeElement.querySelector('#product-code').value).toBe('PRD-001');
    expect(fixture.nativeElement.querySelector('#product-active').checked).toBe(true);

    setInput(fixture, '#product-code', 'PRD-010');
    setInput(fixture, '#product-name', 'Keyboard Pro');
    setInput(fixture, '#product-price', '350000');
    setInput(fixture, '#product-stock', '11');
    setCheckbox(fixture, '#product-active', false);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.submit-button').click();

    const request = httpTestingController.expectOne('/api/Products/1');
    expect(request.request.method).toBe('PUT');
    expect(request.request.body).toEqual({
      code: 'PRD-010',
      name: 'Keyboard Pro',
      price: 350000,
      stock: 11,
      isActive: false,
    });
    request.flush(null, { status: 204, statusText: 'No Content' });

    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.create-panel')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('berhasil diperbarui');

    httpTestingController.expectOne('/api/Products').flush([
      {
        id: 1,
        code: 'PRD-010',
        name: 'Keyboard Pro',
        price: 350000,
        stock: 11,
        isActive: false,
      },
    ]);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Keyboard Pro');
  });

  it('shows API validation details for a failed update', () => {
    const fixture = createEditForm();
    fixture.nativeElement.querySelector('.submit-button').click();
    httpTestingController
      .expectOne('/api/Products/1')
      .flush(
        { errors: { Name: ['Nama produk wajib diisi.'] } },
        { status: 400, statusText: 'Bad Request' },
      );

    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Nama produk wajib diisi.');
    expect(fixture.nativeElement.querySelector('.create-panel')).not.toBeNull();
  });

  it('shows a not-found message when the edited product no longer exists', () => {
    const fixture = createEditForm();
    fixture.nativeElement.querySelector('.submit-button').click();
    httpTestingController
      .expectOne('/api/Products/1')
      .flush({ title: 'Product not found' }, { status: 404, statusText: 'Not Found' });

    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Produk tidak ditemukan');
  });

  it('shows a duplicate-code message for a failed update', () => {
    const fixture = createEditForm();
    fixture.nativeElement.querySelector('.submit-button').click();
    httpTestingController
      .expectOne('/api/Products/1')
      .flush({ title: 'Kode produk sudah digunakan' }, { status: 409, statusText: 'Conflict' });

    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Kode produk sudah digunakan');
  });

  it('shows a network error message when an update cannot reach the server', () => {
    const fixture = createEditForm();
    fixture.nativeElement.querySelector('.submit-button').click();
    httpTestingController.expectOne('/api/Products/1').error(new ProgressEvent('error'));

    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Tidak dapat terhubung ke server');
  });

  it('shows a server error message when an update fails unexpectedly', () => {
    const fixture = createEditForm();
    fixture.nativeElement.querySelector('.submit-button').click();
    httpTestingController
      .expectOne('/api/Products/1')
      .flush({ title: 'Internal server error' }, { status: 500, statusText: 'Server Error' });

    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Terjadi kesalahan pada server');
  });

  function createValidProductForm() {
    const fixture = TestBed.createComponent(ProductsPage);
    fixture.detectChanges();
    httpTestingController.expectOne('/api/Products').flush([]);
    fixture.detectChanges();
    openLegacyCreateForm(fixture);
    fixture.detectChanges();
    setInput(fixture, '#product-code', 'PRD-003');
    setInput(fixture, '#product-name', 'Headset');
    setInput(fixture, '#product-price', '89000');
    setInput(fixture, '#product-stock', '2');
    fixture.detectChanges();
    return fixture;
  }

  function createEditForm() {
    const fixture = TestBed.createComponent(ProductsPage);
    fixture.detectChanges();
    httpTestingController.expectOne('/api/Products').flush([
      {
        id: 1,
        code: 'PRD-001',
        name: 'Keyboard',
        price: 250000,
        stock: 8,
        isActive: true,
      },
    ]);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.edit-button').click();
    fixture.detectChanges();
    return fixture;
  }

  function openLegacyCreateForm(
    fixture: ReturnType<typeof TestBed.createComponent<ProductsPage>>,
  ): void {
    const openCreateForm = Reflect.get(fixture.componentInstance, 'openCreateForm') as
      | (() => void)
      | undefined;
    openCreateForm?.call(fixture.componentInstance);
    fixture.detectChanges();
  }

  function createDeleteDialog() {
    const fixture = TestBed.createComponent(ProductsPage);
    fixture.detectChanges();
    httpTestingController.expectOne('/api/Products').flush([
      {
        id: 1,
        code: 'PRD-001',
        name: 'Keyboard',
        price: 250000,
        stock: 8,
        isActive: true,
      },
    ]);
    fixture.detectChanges();
    fixture.nativeElement.querySelector('.delete-row-button').click();
    fixture.detectChanges();
    return fixture;
  }

  function setInput(
    fixture: ReturnType<typeof TestBed.createComponent<ProductsPage>>,
    selector: string,
    value: string,
  ): void {
    const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  function setCheckbox(
    fixture: ReturnType<typeof TestBed.createComponent<ProductsPage>>,
    selector: string,
    checked: boolean,
  ): void {
    const input = fixture.nativeElement.querySelector(selector) as HTMLInputElement;
    input.checked = checked;
    input.dispatchEvent(new Event('change', { bubbles: true }));
  }
});
