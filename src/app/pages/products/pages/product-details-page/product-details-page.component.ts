import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { LoadingComponent } from '../../../../components/loading/loading.component';
import { ProductDetailsComponent } from '../../components/product-details/product-details.component';
import { ProductService } from '../../services/product.service';

@Component({
  selector: 'app-product-details-page',
  imports: [LoadingComponent, ProductDetailsComponent],
  templateUrl: './product-details-page.component.html',
  styleUrl: './product-details-page.component.css',
})
export class ProductDetailsPageComponent {
  private readonly productService = inject(ProductService);
  private readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id');
  private readonly special = inject(Router).url.startsWith('/store/special/');

  private readonly products = toSignal(
    this.special
      ? this.productService.specialProducts$
      : this.productService.products$,
  );
  readonly product = computed(() =>
    this.products()?.find((product) => product.id === this.id),
  );
}
