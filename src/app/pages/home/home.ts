import { ChangeDetectorRef, Component } from '@angular/core';
import { HttpClient, HttpClientModule } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { SessionService } from '../../services/session.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, HttpClientModule],
  templateUrl: './home.html',
  styleUrls: ['./home.css']
})
export class Home {
  showLogin: boolean = false;
  showSignup: boolean = false;
  errorMessage: string = "";

  constructor(private http: HttpClient, private router: Router, private cdr: ChangeDetectorRef, private session: SessionService) {

  }

  openLogin(): void {
    this.showLogin = true;
  }

  closeLogin(): void {
    this.errorMessage = "";
    this.showLogin = false;
  }

  openSignup(): void {
    this.showSignup = true;
  }

  closeSignup(): void {
    this.errorMessage = "";
    this.showSignup = false;
  }

  switchBetweenSignupAndLogin(): void {
    this.errorMessage = "";
    this.showSignup = !this.showSignup;
    this.showLogin = !this.showLogin;
  }

  onLoginSubmit(event: Event): void {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const email = (form.querySelector('#email') as HTMLInputElement)?.value || '';
    const password = (form.querySelector('#password') as HTMLInputElement)?.value || '';

    const account = {
      email: email,
      password: password
    };

    this.http.post('http://localhost:8080/login', account, { responseType: 'text' }).subscribe((response: any) => {
      const success = response === 'Signed in!';

      if (success) {
        this.closeLogin();
        this.session.setEmail(email);
        this.router.navigate(['activity']);

      } else {
        this.errorMessage = response;
        this.cdr.detectChanges();
      }
    });
  }

  onSignupSubmit(event: Event): void {
    event.preventDefault();
    const form = event.target as HTMLFormElement;
    const fullName = (form.querySelector('#fullName') as HTMLInputElement)?.value || '';
    const email = (form.querySelector('#email') as HTMLInputElement)?.value || '';
    const password = (form.querySelector('#password') as HTMLInputElement)?.value || '';
    const confirm = (form.querySelector('#confirm') as HTMLInputElement)?.value || '';

    if (password !== confirm) {
      this.errorMessage = 'Passwords do not match.';
      return;
    }

    const account = {
      name: fullName,
      email: email,
      password: password
    };

    this.http.post('http://localhost:8080/signup', account, { responseType: 'text' }).subscribe((response: any) => {
      const success = response === 'Account created!';

      if (success) {
        this.closeSignup();
        this.session.setEmail(email);
        this.session.setName(fullName);
        this.router.navigate(['activity']);

      } else {
        this.errorMessage = response;
        this.cdr.detectChanges();
      }
    });
  }
}
