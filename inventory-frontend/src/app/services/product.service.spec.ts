import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Product } from '../models/product';
import { ProductService } from './product.service';

describe('ProductService', () => {
  let httpTestingController: HttpTestingController;
  let productService: ProductService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    httpTestingController = TestBed.inject(HttpTestingController);
    productService = TestBed.inject(ProductService);
  });

  afterEach(() => {
    httpTestingController.verify();
  });

  it('gets a product by ID from the backend contract', () => {
    const product: Product = {
      id: 42,
      code: 'PRD-042',
      name: 'Keyboard',
      price: 250000,
      stock: 8,
      isActive: true,
    };
    let response: Product | undefined;

    productService.getProduct(42).subscribe((value) => (response = value));

    const request = httpTestingController.expectOne('/api/Products/42');
    expect(request.request.method).toBe('GET');
    request.flush(product);

    expect(response).toEqual(product);
  });
});
