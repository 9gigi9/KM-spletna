import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map } from 'rxjs';
import { useStripeTestLinks } from '../../../../environments/environment';
import { Product } from '../../../models/product.model';

@Injectable({ providedIn: 'root' })
export class ProductService {
  private readonly http = inject(HttpClient);

  readonly products$ = this.http
    .get<Product[]>('assets/data/produkti.json')
    .pipe(
      map((products) => products.map(withStripeLink).map(withDiscountPrice)),
    );
  readonly specialProducts$ = this.http.get<Product[]>(
    'assets/data/special-produkti.json',
  );
}

// in development, sandbox links replace live ones so test purchases hit the dev webhook
function withStripeLink(product: Product): Product {
  return useStripeTestLinks && product.stripeTestLink
    ? { ...product, stripeLink: product.stripeTestLink }
    : product;
}

// matches Stripe's rounding to the cent, e.g. 19,99 - 25 % = 14,99
function withDiscountPrice(product: Product): Product {
  if (!product.onDiscount) {
    return product;
  }
  const cents = Math.round(Number(product.price.replace(',', '.')) * 100);
  const discountCents = Math.round(
    (cents * Number(product.discountPercentage)) / 100,
  );
  const discountPrice = ((cents - discountCents) / 100)
    .toFixed(2)
    .replace('.', ',');
  return { ...product, discountPrice };
}
