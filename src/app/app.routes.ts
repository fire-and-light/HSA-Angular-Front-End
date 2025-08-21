import { Routes } from '@angular/router';
import { Home } from './pages/home/home';
import { Activity } from './pages/activity/activity';
import { Payments } from './pages/payments/payments';
import { CardServices } from './pages/card.services/card.services';

export const routes: Routes = [
    {path: "", component: Home},
    {path: "home", component: Home},
    {path: 'activity', component: Activity},
    {path: 'payments', component: Payments},
    {path: 'cardservices', component: CardServices}
];
