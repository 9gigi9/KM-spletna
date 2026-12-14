import { Routes } from '@angular/router';
import { AboutUsComponent } from './pages/about-us/about-us.component';
import { AfterPurchaseHuntSpecialComponent } from './pages/after-purchase/pages/after-purchase-hunt-special/after-purchase-hunt-special.component';
import { AfterPurchaseHuntComponent } from './pages/after-purchase/pages/after-purchase-hunt/after-purchase-hunt.component';
import { AfterPurchaseComponent } from './pages/after-purchase/pages/after-purchase/after-purchase.component';
import { ContactUsComponent } from './pages/contact-us/contact-us.component';
import { EventDetailsComponent } from './pages/event-tickets/pages/event-details/event-details.component';
import { TicketsStoreComponent } from './pages/event-tickets/pages/tickets-store/tickets-store.component';
import { HireUsComponent } from './pages/hire-us/hire-us.component';
import { ProductsPageComponent } from './pages/products/pages/products-page/products-page.component';
import { SpecialProductsPageComponent } from './pages/products/pages/special-products-page/special-products-page.component';

export const routes: Routes = [
  { path: 'about-us', component: AboutUsComponent },
  //   { path: 'novice', component: NoviceComponent },
  { path: 'hire-us', component: HireUsComponent },
  { path: 'contact-us', component: ContactUsComponent },
  { path: 'tickets-store/:id', component: EventDetailsComponent },
  { path: 'tickets-store', component: TicketsStoreComponent },
  { path: 'store', component: ProductsPageComponent },
  // store/special must come before store/:id, otherwise "special" is read as an id
  { path: 'store/special', component: SpecialProductsPageComponent },
  // product details are lazy because they pull in firestore (owned quizzes)
  {
    path: 'store/special/:id',
    loadComponent: () =>
      import('./pages/products/pages/product-details-page/product-details-page.component').then(
        (m) => m.ProductDetailsPageComponent,
      ),
  },
  {
    path: 'store/:id',
    loadComponent: () =>
      import('./pages/products/pages/product-details-page/product-details-page.component').then(
        (m) => m.ProductDetailsPageComponent,
      ),
  },
  {
    path: 'my-quizzes',
    // lazy because it pulls in firestore
    loadComponent: () =>
      import('./pages/my-quizzes/my-quizzes.component').then(
        (m) => m.MyQuizzesComponent,
      ),
  },
  {
    // only for admins (admins/<email> in firestore); lazy because of firestore
    path: 'admin',
    loadComponent: () =>
      import('./pages/admin/admin.component').then((m) => m.AdminComponent),
  },
  { path: 'after-purchase', component: AfterPurchaseComponent },
  { path: 'after-purchase-hunt', component: AfterPurchaseHuntComponent },
  {
    path: 'after-purchase-hunt-special',
    component: AfterPurchaseHuntSpecialComponent,
  },
  { path: '', redirectTo: '/about-us', pathMatch: 'full' }, // privzeta stran
  { path: '**', redirectTo: 'contact-us' }, // če je napačna pot
];
