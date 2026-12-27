import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { LoginPage } from './login/login-page';
import { ProductDetailPage } from './product-detail-page';
import { ProductFormPage } from './product-form-page';
import { ProductsPage } from './products-page';

export const routes: Routes = [
  { path: 'login', component: LoginPage },
  { path: 'products', component: ProductsPage, canActivate: [authGuard] },
  {
    path: 'products/new',
    component: ProductFormPage,
    canActivate: [authGuard],
    data: { mode: 'create' },
  },
  {
    path: 'products/:id/edit',
    component: ProductFormPage,
    canActivate: [authGuard],
    data: { mode: 'edit' },
  },
  {
    path: 'products/:id',
    component: ProductDetailPage,
    canActivate: [authGuard],
  },
  { path: '', pathMatch: 'full', redirectTo: 'products' },
  { path: '**', redirectTo: 'products' },
];
