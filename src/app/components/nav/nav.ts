import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { SessionService } from '../../services/session.service';

type NavLink = {
  label: string;
  path: string
};

@Component({
  selector: 'app-nav',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './nav.html',
  styleUrl: './nav.css',
})
export class Nav {
  private readonly router = inject(Router);
  private readonly session = inject(SessionService);

  readonly links: readonly NavLink[] = [
    { label: 'Activity', path: '/activity' },
    { label: 'Payments', path: '/payments' },
    { label: 'Card Services', path: '/cardservices' },
  ] as const;

  logout(): void {
    try {
      this.session.clearEmail();
      this.session.clearName();

    } catch {}
    void this.router.navigateByUrl('/home');
  }
}
