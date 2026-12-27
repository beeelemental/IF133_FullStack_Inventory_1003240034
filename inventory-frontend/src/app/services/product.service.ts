import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { Product, ProductWriteRequest } from '../models/product';

@Service()
export class ProductService {
  private readonly http = inject(HttpClient);

  getProducts(): Observable<Product[]> {
    return this.http.get<Product[]>('/api/Products');
  }

  getProduct(id: number): Observable<Product> {
    return this.http.get<Product>(`/api/Products/${id}`);
  }

  createProduct(product: ProductWriteRequest): Observable<Product> {
    return this.http.post<Product>('/api/Products', product);
  }

  updateProduct(id: number, product: ProductWriteRequest): Observable<void> {
    return this.http.put<void>(`/api/Products/${id}`, product);
  }

  deleteProduct(id: number): Observable<void> {
    return this.http.delete<void>(`/api/Products/${id}`);
  }
}
