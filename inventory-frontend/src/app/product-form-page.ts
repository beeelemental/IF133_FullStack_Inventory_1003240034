import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { Product, ProductWriteRequest } from './models/product';
import { ProductService } from './services/product.service';

type FormMode = 'create' | 'edit';
type LoadState = 'form' | 'loading' | 'not-found' | 'unauthorized' | 'error';

const wholeNumberValidator: ValidatorFn = (control) => {
  const value = control.value;
  return value === null || Number.isInteger(value) ? null : { wholeNumber: true };
};

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-product-form-page',
  styleUrl: './product-form-page.css',
  templateUrl: './product-form-page.html',
})
export class ProductFormPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly productService = inject(ProductService);

  protected readonly mode = signal<FormMode>('create');
  protected readonly loadState = signal<LoadState>('form');
  protected readonly isSubmitting = signal(false);
  protected readonly saveError = signal<string | null>(null);
  protected readonly saveSuccess = signal<string | null>(null);
  protected readonly productId = signal<number | null>(null);

  protected readonly productForm = new FormGroup({
    code: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(20), Validators.pattern(/\S/)],
    }),
    name: new FormControl('', {
      nonNullable: true,
      validators: [Validators.required, Validators.maxLength(100), Validators.pattern(/\S/)],
    }),
    price: new FormControl<number | null>(null, [
      Validators.required,
      Validators.min(0.01),
    ]),
    stock: new FormControl<number | null>(0, [
      Validators.required,
      Validators.min(0),
      wholeNumberValidator,
    ]),
    isActive: new FormControl(true, { nonNullable: true }),
  });

  ngOnInit(): void {
    const mode = this.route.snapshot.data['mode'];
    if (mode !== 'edit') {
      this.mode.set('create');
      return;
    }

    this.mode.set('edit');
    const id = this.parseProductId(this.route.snapshot.paramMap.get('id'));
    if (id === null) {
      this.loadState.set('not-found');
      return;
    }

    this.productId.set(id);
    this.loadProduct(id);
  }

  protected loadProduct(id: number): void {
    this.loadState.set('loading');
    this.productService.getProduct(id).subscribe({
      next: (product) => {
        this.productForm.reset({
          code: product.code,
          name: product.name,
          price: product.price,
          stock: product.stock,
          isActive: product.isActive,
        });
        this.loadState.set('form');
      },
      error: (error: unknown) => {
        this.loadState.set(this.getLoadErrorState(error));
      },
    });
  }

  protected saveProduct(): void {
    if (this.isSubmitting()) {
      return;
    }

    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      return;
    }

    const { code, name, price, stock, isActive } = this.productForm.getRawValue();
    if (price === null || stock === null) {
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
    this.saveSuccess.set(null);

    if (this.mode() === 'create') {
      this.productService.createProduct(request).subscribe({
        next: (product) => this.handleSuccess(`Produk "${product.name}" berhasil ditambahkan.`),
        error: (error: unknown) => this.handleSaveError(error),
      });
      return;
    }

    const id = this.productId();
    if (id === null) {
      this.isSubmitting.set(false);
      this.saveError.set('Produk yang akan diperbarui tidak ditemukan.');
      return;
    }

    this.productService.updateProduct(id, request).subscribe({
      next: () => this.handleSuccess(`Produk "${name}" berhasil diperbarui.`),
      error: (error: unknown) => this.handleSaveError(error),
    });
  }

  protected cancel(): void {
    void this.router.navigateByUrl('/products');
  }

  private handleSuccess(message: string): void {
    this.isSubmitting.set(false);
    this.saveSuccess.set(message);
    void this.router.navigateByUrl('/products');
  }

  private handleSaveError(error: unknown): void {
    this.isSubmitting.set(false);
    this.saveError.set(this.getSaveErrorMessage(error));
  }

  private parseProductId(rawId: string | null): number | null {
    if (rawId === null || !/^\d+$/.test(rawId)) {
      return null;
    }

    const id = Number(rawId);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
  }

  private getLoadErrorState(error: unknown): LoadState {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 404) {
        return 'not-found';
      }

      if (error.status === 401) {
        return 'unauthorized';
      }
    }

    return 'error';
  }

  private getSaveErrorMessage(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'Produk tidak dapat disimpan. Silakan coba lagi.';
    }

    if (error.status === 400) {
      return (
        this.getValidationErrorMessage(error.error) ??
        'Data produk tidak valid. Periksa kembali isian Anda.'
      );
    }

    if (error.status === 404) {
      return 'Produk tidak ditemukan. Periksa kembali daftar produk.';
    }

    if (error.status === 409) {
      return 'Kode produk sudah digunakan. Gunakan kode lain.';
    }

    if (error.status === 401) {
      return 'Sesi tidak valid. Silakan login kembali.';
    }

    if (error.status === 0) {
      return 'Tidak dapat terhubung ke server. Periksa koneksi Anda.';
    }

    return 'Terjadi kesalahan pada server. Silakan coba lagi.';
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
