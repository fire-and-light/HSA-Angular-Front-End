import { Component, computed, Signal, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { HttpClientModule, HttpErrorResponse, HttpResponse } from '@angular/common/http';
import { Nav } from "../../components/nav/nav";
import { HttpClient } from '@angular/common/http';
import { ActivatedRoute } from '@angular/router';
import { SessionService } from '../../services/session.service';

type ApiTransaction = Readonly<{
  id: number | string;
  date: string;         
  description: string;
  amount: number | string;
}>;

type Transaction = Readonly<{
  id: number;
  date: string;             
  description: string;
  amount: number;
}>;

@Component({
  selector: 'app-activity',
  standalone: true,
  imports: [CommonModule, CurrencyPipe, DatePipe, Nav, HttpClientModule],
  templateUrl: './activity.html',
  styleUrl: './activity.css'
})
export class Activity {
  readonly loading = signal<boolean>(false);
  readonly error = signal<string>('');
  readonly transactions = signal<readonly Transaction[]>([]);
  readonly query = signal<string>('');
  readonly sort = signal<{ by: 'date' | 'amount', dir: 'asc' | 'desc' }>({ by: 'date', dir: 'desc' });

  constructor(private http: HttpClient, private route: ActivatedRoute, private session: SessionService) {

  }

  ngOnInit(): void {
    this.fetchTransactions(this.session.getEmail());
  }

  readonly sorted: Signal<Transaction[]> = computed(() => {
    const { by, dir } = this.sort();

    return [...this.transactions()].sort((a, b) => {
      const av = by === 'date' ? new Date(a.date).getTime() : a.amount;
      const bv = by === 'date' ? new Date(b.date).getTime() : b.amount;
      return dir === 'asc' ? av - bv : bv - av;
    });
  });

  readonly filtered: Signal<Transaction[]> = computed(() => {
    const q = this.query().toLowerCase().trim();

    if (!q) {
      return this.sorted();

    } else {
      return this.sorted().filter(t =>
        t.description.toLowerCase().includes(q)
        || new Date(t.date).toLocaleDateString().toLowerCase().includes(q)
        || String(t.amount).includes(q)
      );
    }
  });

  setQuery(v: string): void {
    this.query.set(v);
  }

  toggleSort(by: 'date' | 'amount'): void {
    const cur = this.sort();
    const dir = (cur.by === by && cur.dir === 'desc') ? 'asc' : 'desc';
    this.sort.set({ by, dir });
  }

  isSorted(by: 'date' | 'amount', dir: 'asc' | 'desc'): boolean {
    const s = this.sort();
    return s.by === by && s.dir === dir;
  }

  readonly totalCredits: Signal<number> = computed(() =>
    this.transactions().reduce((sum, t) => sum + (t.amount > 0 ? t.amount : 0), 0)
  );

  readonly totalDebits: Signal<number> = computed(() =>
    Math.abs(this.transactions().reduce((sum, t) => sum + (t.amount < 0 ? t.amount : 0), 0))
  );

  readonly totalBalance: Signal<number> = computed(() =>
    this.transactions().reduce((sum, t) => sum + t.amount, 0)
  );

  readonly lastActivity: Signal<Date | null> = computed(() => {
    const list = this.transactions();

    if (!list.length) {
      return null;

    } else {
      return new Date(Math.max(...list.map(t => new Date(t.date).getTime())));
    }
  });

  asDate(value: string | Date | null | undefined): Date | null {
    if (!value) return null;
    const d = value instanceof Date ? value : new Date(value);
    return Number.isNaN(d.getTime()) ? null : d;
  }

  fetchTransactions(email: string): void {
    this.loading.set(true);
    this.error.set('');
    const url = `http://localhost:8080/transactions/${encodeURIComponent(email)}`;

    this.http.get<ApiTransaction[]>(url, { observe: 'response' })
      .subscribe({
        next: (res: HttpResponse<ApiTransaction[]>) => {
          const ok = res.status >= 200 && res.status < 300;
          const body = res.body;
          if (!ok || !Array.isArray(body)) {
            this.error.set('Failed to load transactions.');
            this.transactions.set([]);
            this.loading.set(false);
            return;
          }

          const normalized = body.map((t): Transaction => ({
            id: typeof t.id === 'string' ? Number(t.id) : t.id,
            date: t.date,
            description: String(t.description ?? ''),
            amount: typeof t.amount === 'string' ? Number(t.amount) : t.amount,
          })).filter(t => Number.isFinite(t.id) && Number.isFinite(t.amount));

          this.transactions.set(normalized);
          this.loading.set(false);
        },
        error: (err: HttpErrorResponse) => {
          const msg = (typeof err.error === 'string' && err.error) ? err.error : (err.message || 'Request failed.');
          this.error.set(msg);
          this.transactions.set([]);
          this.loading.set(false);
        }
      });
  }
}
