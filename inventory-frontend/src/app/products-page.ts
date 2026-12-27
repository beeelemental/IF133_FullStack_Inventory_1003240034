import { HttpErrorResponse } from '@angular/common/http';
import { CurrencyPipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from './services/auth.service';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Product, ProductWriteRequest } from './models/product';
import { ProductService } from './services/product.service';

const wholeNumberValidator: ValidatorFn = (control) => {
  const value = control.value;
  return value === null || Number.isInteger(value) ? null : { wholeNumber: true };
};

@Component({
  imports: [CurrencyPipe, ReactiveFormsModule],
  selector: 'app-products-page',
  styleUrl: './products-page.css',
  templateUrl: './products-page.html',
})
export class ProductsPage implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly products = signal<Product[]>([]);
  protected readonly loadState = signal<'loading' | 'loaded' | 'error'>('loading');
  protected readonly formMode = signal<'create' | 'edit' | null>(null);
  protected readonly selectedProductId = signal<number | null>(null);
  protected readonly isSubmitting = signal(false);
  protected readonly saveError = signal<string | null>(null);
  protected readonly saveSuccess = signal<string | null>(null);
  protected readonly deleteTarget = signal<Product | null>(null);
  protected readonly isDeleting = signal(false);
  protected readonly deleteError = signal<string | null>(null);

  protected readonly productForm = new FormGroup({
    code: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(20), Validators.pattern(/\S/)],
    }),
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100), Validators.pattern(/\S/)],
    }),
    price: new FormControl<number | null>(null, [Validators.required, Validators.min(0.01)]),
    stock: new FormControl<number | null>(0, [
      Validators.required,
      Validators.min(0),
      wholeNumberValidator,
    ]),
    isActive: new FormControl(true, { nonNullable: true }),
  });

  ngOnInit(): void {
    this.loadProducts();
  }

  protected logout(): void {
    this.authService.logout();
    void this.router.navigateByUrl('/login');
  }

  protected openCreateForm(): void {
    this.productForm.reset({ code: '', name: '', price: null, stock: 0, isActive: true });
    this.selectedProductId.set(null);
    this.saveError.set(null);
    this.saveSuccess.set(null);
    this.formMode.set('create');
  }

  protected navigateToCreate(): void {
    void this.router.navigateByUrl('/products/new');
  }

  protected navigateToDetail(id: number): void {
    void this.router.navigateByUrl(`/products/${id}`);
  }

  protected openEditForm(product: Product): void {
    this.productForm.reset({
      code: product.code,
      name: product.name,
      price: product.price,
      stock: product.stock,
      isActive: product.isActive,
    });
    this.selectedProductId.set(product.id);
    this.saveError.set(null);
    this.saveSuccess.set(null);
    this.formMode.set('edit');
  }

  protected closeProductForm(): void {
    this.formMode.set(null);
    this.selectedProductId.set(null);
    this.saveError.set(null);
  }

  protected openDeleteDialog(product: Product): void {
    this.deleteTarget.set(product);
    this.deleteError.set(null);
    this.saveSuccess.set(null);
  }

  protected closeDeleteDialog(): void {
    if (this.isDeleting()) {
      return;
    }

    this.deleteTarget.set(null);
    this.deleteError.set(null);
  }

  protected confirmDelete(): void {
    const product = this.deleteTarget();
    if (product === null || this.isDeleting()) {
      return;
    }

    this.isDeleting.set(true);
    this.deleteError.set(null);

    this.productService.deleteProduct(product.id).subscribe({
      next: () => {
        this.isDeleting.set(false);
        this.deleteTarget.set(null);
        this.loadProducts();
        this.saveSuccess.set(`Produk "${product.name}" (${product.code}) berhasil dihapus.`);
      },
      error: (error: unknown) => {
        this.isDeleting.set(false);
        this.deleteError.set(this.getDeleteErrorMessage(error));
      },
    });
  }

  protected saveProduct(): void {
    const mode = this.formMode();
    const productId = this.selectedProductId();
    const { code, name, price, stock, isActive } = this.productForm.getRawValue();

    if (mode === null) {
      return;
    }

    if (this.productForm.invalid || price === null || stock === null) {
      this.productForm.markAllAsTouched();
      return;
    }

    const request: ProductWriteRequest = {
      code: code.trim(),
      name: name.trim(),
      price,
      stock,
      isActive,
    };

    this.isSubmitting.set(true);
    this.saveError.set(null);

    const handleError = (error: unknown): void => {
      this.isSubmitting.set(false);
      this.saveError.set(this.getSaveErrorMessage(error, mode));
    };

    if (mode === 'create') {
      this.productService.createProduct(request).subscribe({
        next: (createdProduct) => {
          this.handleSaveSuccess(`Produk "${createdProduct.name}" berhasil ditambahkan.`);
        },
        error: handleError,
      });
      return;
    }

    if (productId === null) {
      this.isSubmitting.set(false);
      this.saveError.set('Produk yang akan diperbarui tidak ditemukan.');
      return;
    }

    this.productService.updateProduct(productId, request).subscribe({
      next: () => {
        this.handleSaveSuccess(`Produk "${name}" berhasil diperbarui.`);
      },
      error: handleError,
    });
  }

  protected loadProducts(): void {
    this.loadState.set('loading');

    this.productService.getProducts().subscribe({
      next: (products) => {
        this.products.set(products);
        this.loadState.set('loaded');
      },
      error: () => {
        this.loadState.set('error');
      },
    });
  }

  private handleSaveSuccess(message: string): void {
    this.isSubmitting.set(false);
    this.closeProductForm();
    this.productForm.reset({ code: '', name: '', price: null, stock: 0, isActive: true });
    this.loadProducts();
    this.saveSuccess.set(message);
  }

  private getSaveErrorMessage(error: unknown, mode: 'create' | 'edit'): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'Produk tidak dapat disimpan. Silakan coba lagi.';
    }

    if (error.status === 400) {
      return (
        this.getValidationErrorMessage(error.error) ??
        'Data produk tidak valid. Periksa kembali isian Anda.'
      );
    }

    if (error.status === 404 && mode === 'edit') {
      return 'Produk tidak ditemukan. Periksa kembali daftar produk.';
    }

    if (error.status === 409) {
      return 'Kode produk sudah digunakan. Gunakan kode lain.';
    }

    if (error.status === 0) {
      return 'Tidak dapat terhubung ke server. Periksa koneksi Anda.';
    }

    return 'Terjadi kesalahan pada server. Silakan coba lagi.';
  }

  private getDeleteErrorMessage(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'Produk tidak dapat dihapus. Silakan coba lagi.';
    }

    if (error.status === 404) {
      return 'Produk tidak ditemukan. Daftar produk mungkin sudah berubah.';
    }

    if (error.status === 0) {
      return 'Tidak dapat terhubung ke server. Periksa koneksi Anda.';
    }

    return 'Terjadi kesalahan pada server. Produk belum dihapus.';
  }

  private getValidationErrorMessage(responseBody: unknown): string | null {
    if (typeof responseBody !== 'object' || responseBody === null) {
      return null;
    }

    if ('errors' in responseBody) {
      const errors = responseBody.errors;
      if (typeof errors === 'object' && errors !== null) {
        for (const messages of Object.values(errors)) {
          if (Array.isArray(messages)) {
            const message = messages.find(
              (item): item is string => typeof item === 'string' && item.length > 0,
            );
            if (message) {
              return message;
            }
          }
        }
      }
    }

    if ('detail' in responseBody && typeof responseBody.detail === 'string') {
      return responseBody.detail;
    }

    return null;
  }
}
