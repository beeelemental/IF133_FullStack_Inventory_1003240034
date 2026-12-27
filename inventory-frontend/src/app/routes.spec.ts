import { routes } from './app.routes';
import { authGuard } from './guards/auth.guard';
import { ProductDetailPage } from './product-detail-page';
import { ProductFormPage } from './product-form-page';

describe('Product route foundation', () => {
  it('preserves the existing products route', () => {
    const productsRoute = routes.find((route) => route.path === 'products');

    expect(productsRoute).toBeDefined();
    expect(productsRoute?.canActivate).toEqual([authGuard]);
  });

  it('defines protected create, detail, and edit routes', () => {
    const newRoute = routes.find((route) => route.path === 'products/new');
    const detailRoute = routes.find((route) => route.path === 'products/:id');
    const editRoute = routes.find((route) => route.path === 'products/:id/edit');

    expect(newRoute?.component).toBe(ProductFormPage);
    expect(detailRoute?.component).toBe(ProductDetailPage);
    expect(editRoute?.component).toBe(ProductFormPage);
    expect(newRoute?.data?.['mode']).toBe('create');
    expect(editRoute?.data?.['mode']).toBe('edit');
    expect(newRoute?.canActivate).toEqual([authGuard]);
    expect(detailRoute?.canActivate).toEqual([authGuard]);
    expect(editRoute?.canActivate).toEqual([authGuard]);
  });

  it('matches the static new route before the dynamic product ID route', () => {
    const newRouteIndex = routes.findIndex((route) => route.path === 'products/new');
    const detailRouteIndex = routes.findIndex((route) => route.path === 'products/:id');

    expect(newRouteIndex).toBeGreaterThan(-1);
    expect(detailRouteIndex).toBeGreaterThan(newRouteIndex);
  });
});
