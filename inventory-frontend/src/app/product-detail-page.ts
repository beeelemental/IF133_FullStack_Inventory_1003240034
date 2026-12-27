import { CurrencyPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Product } from './models/product';
import { ProductService } from './services/product.service';

type DetailLoadState =
  | 'loading'
  | 'loaded'
  | 'not-found'
  | 'unauthorized'
  | 'error'
  | 'invalid-id';

@Component({
  imports: [CurrencyPipe, RouterLink],
  selector: 'app-product-detail-page',
  styleUrl: './product-detail-page.css',
  templateUrl: './product-detail-page.html',
})
export class ProductDetailPage implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly productService = inject(ProductService);

  protected readonly loadState = signal<DetailLoadState>('loading');
  protected readonly product = signal<Product | null>(null);
  protected readonly productId = signal<number | null>(null);

  ngOnInit(): void {
    const id = this.parseProductId(this.route.snapshot.paramMap.get('id'));
    if (id === null) {
      this.loadState.set('invalid-id');
      return;
    }

    this.productId.set(id);
    this.loadProduct();
  }

  protected loadProduct(): void {
    const id = this.productId();
    if (id === null) {
      return;
    }

    this.loadState.set('loading');
    this.product.set(null);

    this.productService.getProduct(id).subscribe({
      next: (product) => {
        this.product.set(product);
        this.loadState.set('loaded');
      },
      error: (error: unknown) => {
        this.loadState.set(this.getErrorState(error));
      },
    });
  }

  private parseProductId(rawId: string | null): number | null {
    if (rawId === null || !/^\d+$/.test(rawId)) {
      return null;
    }

    const id = Number(rawId);
    return Number.isSafeInteger(id) && id > 0 ? id : null;
  }

  private getErrorState(error: unknown): DetailLoadState {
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
}
