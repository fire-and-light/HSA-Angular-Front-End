import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, Validators, FormGroup, FormControl, AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';
import { Nav } from "../../components/nav/nav";
import { HttpClient, HttpErrorResponse, HttpResponse } from '@angular/common/http';
import { SessionService } from '../../services/session.service';

type AddFundsForm = FormGroup<{
  fundingSource: FormControl<string>;
  amount: FormControl<number>;
  description: FormControl<string>;
}>;

type AccountType = 'Checking' | 'Savings';

type CreatePaymentDto = Readonly<{
  email: string;
  routing: string;
  account: string;
  type: AccountType;
  nickname?: string;
}>;

type CreateTransactionDto = Readonly<{
  email: string;
  amount: number;
  description: string;
  expense: string;
  date: string; 
  fundingSourceId?: string;
}>;

type BankAccount = Readonly<{
  id: string;
  label: string
}>;

type ApiBankAccount = Readonly<{
  id?: string;
  routing?: string;
  account?: string,
  type?: AccountType;
  nickname?: string;
}>;

type AddBankForm = FormGroup<{
  routingNumber: FormControl<string>;
  accountNumber: FormControl<string>;
  accountNumberConfirm: FormControl<string>;
  accountType: FormControl<AccountType>;
  nickname: FormControl<string>;
}>;

function abaRoutingValidator(): ValidatorFn {
  return (control: AbstractControl<string>): ValidationErrors | null => {
    const raw = (control.value ?? '').replace(/\D/g, '');
    if (!/^\d{9}$/.test(raw)) return { routingFormat: true };
    const d = raw.split('').map(Number);
    const sum = 3 * (d[0] + d[3] + d[6]) + 7 * (d[1] + d[4] + d[7]) + (d[2] + d[5] + d[8]);
    return sum % 10 === 0 ? null : { routingChecksum: true };
  };
}

function accountNumberValidator(): ValidatorFn {
  return (control: AbstractControl<string>): ValidationErrors | null => {
    const raw = (control.value ?? '').replace(/\D/g, '');
    return /^\d{4,17}$/.test(raw) ? null : { accountNumberFormat: true };
  };
}

function accountNumbersMatch(group: AbstractControl<AddBankForm>): ValidationErrors | null {
  const a = group.get('accountNumber')?.value ?? '';
  const b = group.get('accountNumberConfirm')?.value ?? '';
  return a && b && a !== b ? { accountNumberMismatch: true } : null;
}

@Component({
  selector: 'app-payments',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, Nav],
  templateUrl: './payments.html',
  styleUrl: './payments.css',
})
export class Payments {
  private readonly fb = inject(FormBuilder);
  private readonly http = inject(HttpClient);
  private readonly session = inject(SessionService);

  readonly ADD_NEW_VALUE = 'add_new' as const;
  readonly submitted = signal(false);
  readonly lastAmount = signal<number | null>(null);
  readonly error = signal<string>('');
  readonly bankAccounts = signal<BankAccount[]>([]);
  readonly bankLoadError = signal<string>('');
  readonly bankLoading = signal<boolean>(false);
  readonly showAddBank = signal<boolean>(false);
  readonly bankSaveError = signal<string>('');
  readonly bankSaving = signal<boolean>(false);

  ngOnInit(): void {
    if (this.session.getEmail()){
      this.fetchBankAccounts(this.session.getEmail());
    }
  }

  readonly form: AddFundsForm = this.fb.group({
    fundingSource: this.fb.nonNullable.control(this.bankAccounts()[0]?.id ?? '', {
      validators: [Validators.required],
    }),
    amount: this.fb.nonNullable.control(0, {
      validators: [Validators.required, Validators.min(0.01)],
    }),
    description: this.fb.nonNullable.control('Add funds'),
  });

  readonly bankForm: AddBankForm = this.fb.group({
    routingNumber: this.fb.nonNullable.control('', { validators: [Validators.required, abaRoutingValidator()] }),
    accountNumber: this.fb.nonNullable.control('', { validators: [Validators.required, accountNumberValidator()] }),
    accountNumberConfirm: this.fb.nonNullable.control('', { validators: [Validators.required] }),
    accountType: this.fb.nonNullable.control<AccountType>('Checking', { validators: [Validators.required] }),
    nickname: this.fb.nonNullable.control('', { validators: [Validators.maxLength(32)] }),
  }, { validators: [accountNumbersMatch] });

  onFundingSourceChange(value: string): void {
    if (value === this.ADD_NEW_VALUE) {
      this.showAddBank.set(true);
    }
  }

  closeAddBank(): void {
    this.showAddBank.set(false);
    const first = this.bankAccounts()[0]?.id ?? '';
    this.form.controls.fundingSource.setValue(first);
  }

  saveBank(): void {
    this.bankSaveError.set('');

    if (!this.session.getEmail()) {
      this.bankSaveError.set('Missing user email.');
      return;
    }

    if (this.bankForm.invalid) {
      this.bankForm.markAllAsTouched();
      return;
    }

    const { routingNumber, accountNumber, accountType, nickname } = this.bankForm.getRawValue();

    const payload: CreatePaymentDto = {
      email: this.session.getEmail(),
      routing: routingNumber,
      account: accountNumber,
      type: accountType,
      nickname: nickname
    };

    this.bankSaving.set(true);

    this.http.post('http://localhost:8080/payments', payload, { observe: 'response', responseType: 'text' }).subscribe({
      next: (res: HttpResponse<string>) => {
        const ok = res.status >= 200 && res.status < 300;
        if (!ok) {
          this.bankSaveError.set(res.body || 'Failed to save bank account.');
          this.bankSaving.set(false);
          return;
        }

        const label = `${nickname}`;
        const account = { id: `ba_${Date.now()}`, label };

        this.bankAccounts.update((list: any) => [account, ...list]);
        this.form.controls.fundingSource.setValue(account.id);

        this.showAddBank.set(false);
        this.bankForm.reset({
          routingNumber: '',
          accountNumber: '',
          accountNumberConfirm: '',
          accountType: 'Checking',
          nickname: '',
        });
        this.bankSaving.set(false);
      },
      error: (err: HttpErrorResponse) => {
        const msg = (typeof err.error === 'string' && err.error) ? err.error : (err.message || 'Request failed.');
        this.bankSaveError.set(msg);
        this.bankSaving.set(false);
      }
    });
  }

  submit(): void {
    this.submitted.set(false);
    this.error.set('');

    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    if (!this.session.getEmail()) {
      this.error.set('Missing user email.');
      return;
    }

    const { amount, description, fundingSource } = this.form.getRawValue();
    const payload: CreateTransactionDto = {
      email: this.session.getEmail(),
      amount: Math.abs(amount),
      description: description || 'Add funds',
      expense: 'Fund',
      date: new Date().toISOString(),
      fundingSourceId: fundingSource || undefined,
    };

    this.http.post('http://localhost:8080/transactions', payload, { observe: 'response', responseType: 'text' }).subscribe({
      next: (res: HttpResponse<string>) => {
        const ok = res.status >= 200 && res.status < 300;
        
        if (!ok) {
          this.error.set(res.body || 'Failed to create transaction.');
          return;
        }

        this.lastAmount.set(amount);
        this.submitted.set(true);
        this.form.reset({ fundingSource, amount: 0, description: 'Add funds' });
      },
      error: (err: HttpErrorResponse) => {
        const msg = (typeof err.error === 'string' && err.error) ? err.error : (err.message || 'Request failed.');
        this.error.set(msg);
      }
    });
  }

  fetchBankAccounts(email: string): void {
    this.bankLoading.set(true);
    this.bankLoadError.set('');

    const url = `http://localhost:8080/payments/${encodeURIComponent(email)}`;

    this.http.get<ApiBankAccount[] | { accounts: ApiBankAccount[] }>(url).subscribe({
      next: (data) => {
        const raw: ApiBankAccount[] = Array.isArray(data) ? data : (data?.accounts ?? []);
        const normalized: BankAccount[] = raw.map((a, i) => {
          const id = a.id?.toString().trim() || `ba_${Date.now()}_${i}`;
          const last4 = (a.account ?? '').toString().replace(/\D/g, '').slice(-4);
          const base = a.nickname?.trim() || (last4 ? `${a.type ?? 'Account'} •••• ${last4}` : `${a.type ?? 'Account'}`);
          return { id, label: base };
        }).filter(a => !!a.id && !!a.label);

        this.bankAccounts.set(normalized);

        const fs = this.form.controls.fundingSource.value;

        if ((!fs || fs === this.ADD_NEW_VALUE) && normalized.length) {
          this.form.controls.fundingSource.setValue(normalized[0].id);
        }

        this.bankLoading.set(false);
      },
      error: (err: HttpErrorResponse) => {
        const msg = (typeof err.error === 'string' && err.error) ? err.error : (err.message || 'Failed to load bank accounts.');
        this.bankLoadError.set(msg);
        this.bankAccounts.set([]);
        this.bankLoading.set(false);
      }
    });
  }
}
