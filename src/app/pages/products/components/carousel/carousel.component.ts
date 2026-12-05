import { Component, input } from '@angular/core';
import { ProductMedia } from '../../../../models/product.model';

@Component({
  selector: 'app-carousel',
  templateUrl: './carousel.component.html',
  styleUrl: './carousel.component.css',
})
export class CarouselComponent {
  readonly gallery = input.required<ProductMedia[]>();
}
