import { Injectable, inject } from '@angular/core';
import { LOCAL_STORAGE } from '../tokens/local-storage.token';

@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly storage = inject(LOCAL_STORAGE);
  private static readonly EMAIL = 'email';
  private static readonly NAME = 'name';

  setEmail(email: string): void {
    try { this.storage?.setItem(SessionService.EMAIL, email); } catch {}
  }

  getEmail(): string {
    try { return this.storage?.getItem(SessionService.EMAIL) ?? ''; } catch { return ''; }
  }

  clearEmail(): void {
    try { this.storage?.removeItem(SessionService.EMAIL); } catch {}
  }

  setName(name: string): void {
    try { this.storage?.setItem(SessionService.NAME, name); } catch {}
  }

  getName(): string {
    try { return this.storage?.getItem(SessionService.NAME) ?? ''; } catch { return ''; }
  }

  clearName(): void {
    try { this.storage?.removeItem(SessionService.NAME); } catch {}
  }
}
