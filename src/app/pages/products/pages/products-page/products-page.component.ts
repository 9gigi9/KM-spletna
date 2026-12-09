import { Component, inject } from '@angular/core';

import { AsyncPipe } from '@angular/common';
import { LoadingComponent } from '../../../../components/loading/loading.component';
import { ProductsComponent } from '../../components/products/products.component';
import { ProductService } from '../../services/product.service';

@Component({
  selector: 'app-products-page',
  imports: [ProductsComponent, AsyncPipe, LoadingComponent],
  templateUrl: './products-page.component.html',
})
export class ProductsPageComponent {
  readonly productService = inject(ProductService);
}
