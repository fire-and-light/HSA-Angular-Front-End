import { Component, signal, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { Nav } from "../../components/nav/nav";
import { HttpClient, HttpErrorResponse, HttpResponse } from '@angular/common/http';
import { SessionService } from '../../services/session.service';

type ActivatePayload = Readonly<{
  email: string;
  name: string
}>;

@Component({
  selector: 'app-card-services',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, Nav],
  templateUrl: './card.services.html',
  styleUrl: './card.services.css',
})
export class CardServices {
  private readonly http = inject(HttpClient);
  private readonly session = inject(SessionService);

  readonly isLocked = signal<boolean>(false);
  readonly replacementRequested = signal<boolean>(false);
  readonly activating = signal(false);
  readonly activateError = signal<string>('');
  readonly activateMsg = signal<string>('');

  toggleLock(): void {
    this.isLocked.update(v => !v);
  }

  requestReplacement(): void {
    if (this.replacementRequested()) {
      return;

    } else {
      this.activateCard(this.session.getEmail(), this.session.getName());
      this.replacementRequested.set(true);
    }
  }

  activateCard(email: string, name: string): void {
    this.activateError.set('');
    this.activateMsg.set('');

    if (!email || !name) {
      this.activateError.set('Email and name are required.');
      return;
    }

    const payload: ActivatePayload = { email, name };
    this.activating.set(true);

    this.http.post('http://localhost:8080/activate', payload, { observe: 'response', responseType: 'text' }).subscribe({
      next: (res: HttpResponse<string>) => {
        const ok = res.status >= 200 && res.status < 300;

        if (!ok) {
          this.activateError.set(res.body || 'Activation failed.');
          
        } else {
          this.activateMsg.set(res.body || 'Card activation requested.');
        }

        this.activating.set(false);
      },
      error: (err: HttpErrorResponse) => {
        const msg = (typeof err.error === 'string' && err.error) ? err.error : (err.message || 'Request failed.');
        this.activateError.set(msg);
        this.activating.set(false);
      }
    });
  }
}