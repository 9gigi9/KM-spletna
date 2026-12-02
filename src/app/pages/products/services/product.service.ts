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
    .pipe(map((products) => products.map(withStripeLink)));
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
