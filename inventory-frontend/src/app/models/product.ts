export interface Product {
  id: number;
  code: string;
  name: string;
  price: number;
  stock: number;
  isActive: boolean;
}

export type ProductWriteRequest = Omit<Product, 'id'>;
