import { Routes } from '@angular/router';
import { authGuard } from './guards/auth.guard';
import { LoginPage } from './login/login-page';
import { ProductsPage } from './products-page';

export const routes: Routes = [
  { path: 'login', component: LoginPage },
  { path: 'products', component: ProductsPage, canActivate: [authGuard] },
  { path: '', pathMatch: 'full', redirectTo: 'products' },
  { path: '**', redirectTo: 'products' },
];
