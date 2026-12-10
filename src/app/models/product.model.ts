export interface ProductMedia {
  type: 'image' | 'video';
  src: string;
}

export interface TextPart {
  isBold: boolean;
  newLine: boolean;
  text: string;
}

export interface Product {
  id: string;
  title: string;
  shortDesc: string;
  price: string;
  onDiscount: boolean;
  // computed from price and discountPercentage for produkti.json
  discountPrice?: string;
  discountPercentage: string;
  promoCode?: string;
  imgUrl: string;
  isDescArray: boolean;
  isDescHtml?: boolean;
  longDescArray: TextPart[];
  longDesc: string;
  gallery: ProductMedia[];
  stripeLink: string;
  stripeTestLink?: string;
  isHomeQuiz?: boolean;
  bundleSize?: number;
}
