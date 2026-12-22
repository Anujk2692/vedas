import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, ElementRef, NgZone, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { LanguageService } from '../../core/services/language.service';
import { SubscriptionService } from '../../core/services/subscription.service';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (cfg: { client_id: string; callback: (resp: { credential?: string }) => void }) => void;
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
        };
      };
    };
  }
}

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="auth-wrap">
      <div class="auth-card">
        <div class="auth-brand">
          <img src="/logo.png" alt="Sanatan Gyan" width="52" height="52" />
          <h1>{{ isHi ? 'सनातन ज्ञान में प्रवेश' : 'Welcome to Sanatan Gyan' }}</h1>
          <p class="muted">
            {{ isHi
              ? 'सभी ग्रंथ, आरती, कुंडली, पंचांग, पूजा एवं AI गुरु का उपयोग करने के लिए लॉगिन करें — सभी मॉड्यूल निःशुल्क हैं।'
              : 'Sign in or create an account to access all Scriptures, Aarti, Kundli, Panchang, Puja & AI Guru — all modules are free.' }}
          </p>
        </div>

        <div class="tabs">
          <button type="button" [class.active]="mode() === 'login'" (click)="setMode('login')">
            {{ isHi ? 'लॉगिन' : 'Sign In' }}
          </button>
          <button type="button" [class.active]="mode() === 'signup'" (click)="setMode('signup')">
            {{ isHi ? 'नया खाता (Sign Up)' : 'Sign Up' }}
          </button>
          <button type="button" [class.active]="mode() === 'otp'" (click)="setMode('otp')">
            {{ isHi ? 'OTP (WhatsApp / Email)' : 'OTP Login' }}
          </button>
        </div>

        @if (error()) {
          <div class="alert error">{{ error() }}</div>
        }
        @if (info()) {
          <div class="alert info">{{ info() }}</div>
        }

        @if (needsPhone()) {
          <form (ngSubmit)="savePhone()" class="auth-form">
            <p class="muted" style="margin:0 0 0.5rem;">
              {{ isHi
                ? 'Google लॉगिन सफल! कृपया अपना मोबाइल नंबर जोड़ें:'
                : 'Signed in with Google! Add your mobile number to complete your profile:' }}
            </p>
            <label>
              <span>{{ isHi ? 'मोबाइल नंबर' : 'Mobile Number' }}</span>
              <input type="tel" [(ngModel)]="phone" name="googlePhone" required placeholder="+91 98XXXXXXXX" />
            </label>
            <button type="submit" class="btn-primary" [disabled]="busy()">
              {{ busy() ? (isHi ? 'सहेजा जा रहा है…' : 'Saving…') : (isHi ? 'सहेजें और आगे बढ़ें' : 'Save & Continue') }}
            </button>
            <button type="button" class="btn-secondary" (click)="skipPhone()">
              {{ isHi ? 'अभी छोड़ें' : 'Skip for now' }}
            </button>
          </form>
        } @else if (mode() === 'otp') {
        <form (ngSubmit)="otpSent() ? verifyOtpLogin() : sendOtpLogin()" class="auth-form">
          <label>
            <span>{{ isHi ? 'OTP भेजने का माध्यम' : 'Send OTP Via' }}</span>
            <select [(ngModel)]="otpChannel" name="otpChannel" [disabled]="otpSent()">
              <option value="auto">{{ isHi ? 'ऑटो (Email या WhatsApp)' : 'Auto (Email or WhatsApp)' }}</option>
              <option value="whatsapp">WhatsApp</option>
              <option value="email">Email</option>
            </select>
          </label>
          <label>
            <span>{{ isHi ? 'ईमेल या WhatsApp नंबर' : 'Email or WhatsApp Number' }}</span>
            <input type="text" [(ngModel)]="accountKey" name="otpAccountKey" required [disabled]="otpSent()"
              placeholder="name@example.com or +9198XXXXXXXX" />
          </label>
          @if (otpSent()) {
            <label>
              <span>{{ isHi ? '6-अंकीय OTP दर्ज करें' : 'Enter 6-digit OTP' }}</span>
              <input type="text" [(ngModel)]="otpCode" name="otpCode" required maxlength="6" placeholder="123456" />
            </label>
            <button type="submit" class="btn-primary" [disabled]="busy()">
              {{ busy() ? (isHi ? 'सत्यापित हो रहा है…' : 'Verifying…') : (isHi ? 'OTP सत्यापित करें' : 'Verify & Sign In') }}
            </button>
            <button type="button" class="btn-secondary" (click)="otpSent.set(false); otpCode = ''" [disabled]="busy()">
              {{ isHi ? 'नंबर/ईमेल बदलें' : 'Change Email / Phone' }}
            </button>
          } @else {
            <button type="submit" class="btn-primary" [disabled]="busy()">
              {{ busy() ? (isHi ? 'भेजा जा रहा है…' : 'Sending…') : (isHi ? 'OTP भेजें' : 'Send OTP') }}
            </button>
          }
        </form>
        } @else {
        <form (ngSubmit)="submit()" class="auth-form">
          @if (mode() === 'signup') {
            <label>
              <span>{{ isHi ? 'पूरा नाम' : 'Full Name' }}</span>
              <input type="text" [(ngModel)]="displayName" name="displayName" required
                [placeholder]="isHi ? 'आपका नाम' : 'Your full name'" />
            </label>
          }

          <label>
            <span>{{ isHi ? 'ईमेल या मोबाइल नंबर' : 'Email or Phone' }}</span>
            <input type="text" [(ngModel)]="accountKey" name="accountKey" required
              placeholder="name@example.com" />
          </label>

          @if (mode() === 'signup') {
            <label>
              <span>{{ isHi ? 'मोबाइल नंबर (वैकल्पिक)' : 'Phone (Optional)' }}</span>
              <input type="tel" [(ngModel)]="phone" name="phone" placeholder="+91 98XXXXXXXX" />
            </label>
          }

          <label>
            <span>{{ isHi ? 'पासवर्ड' : 'Password' }}</span>
            <input type="password" [(ngModel)]="password" name="password" required minlength="6"
              [placeholder]="isHi ? 'कम से कम 6 अक्षर' : 'At least 6 characters'" />
          </label>

          <button type="submit" class="btn-primary" [disabled]="busy()">
            {{ busy()
              ? (isHi ? 'प्रतीक्षा करें…' : 'Please wait…')
              : (mode() === 'signup'
                ? (isHi ? 'खाता बनाएँ (Sign Up)' : 'Create Account')
                : (isHi ? 'लॉगिन करें (Sign In)' : 'Sign In')) }}
          </button>
        </form>

        <div class="divider"><span>{{ isHi ? 'या' : 'OR' }}</span></div>

        <div class="google-box">
          <div #googleBtn class="google-btn-slot"></div>
          @if (!googleClientId()) {
            <p class="google-hint">
              {{ isHi
                ? 'Google लॉगिन सक्षम करने के लिए Render में VEDAS_GOOGLE_CLIENT_ID सेट करें।'
                : 'To enable 1-click Google Sign-In, set VEDAS_GOOGLE_CLIENT_ID in Render environment variables.' }}
            </p>
          }
        </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .auth-wrap {
      display: flex;
      justify-content: center;
      padding: 2rem 1rem 3rem;
    }
    .auth-card {
      width: 100%;
      max-width: 440px;
      background: var(--surface, #fffdf8);
      border: 1px solid rgba(196, 81, 0, 0.2);
      border-radius: 16px;
      padding: 2rem;
      box-shadow: 0 12px 32px rgba(44, 24, 16, 0.08);
    }
    .auth-brand {
      text-align: center;
      margin-bottom: 1.25rem;
      img { border-radius: 12px; margin-bottom: 0.5rem; }
      h1 { margin: 0.25rem 0; font-size: 1.45rem; color: #7a2d00; }
      .muted { font-size: 0.9rem; opacity: 0.8; margin: 0.35rem 0 0; line-height: 1.45; }
    }
    .tabs {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.5rem;
      margin-bottom: 1.25rem;
      button {
        padding: 0.6rem;
        border-radius: 10px;
        border: 1px solid rgba(196, 81, 0, 0.25);
        background: transparent;
        font-weight: 600;
        cursor: pointer;
        color: inherit;
        &.active {
          background: #c45100;
          color: #fff;
          border-color: #c45100;
        }
      }
    }
    .auth-form {
      display: flex;
      flex-direction: column;
      gap: 0.9rem;
      label {
        display: flex;
        flex-direction: column;
        gap: 0.3rem;
        span { font-size: 0.85rem; font-weight: 600; }
        input {
          padding: 0.65rem 0.8rem;
          border-radius: 10px;
          border: 1px solid rgba(122, 45, 0, 0.25);
          font-size: 0.95rem;
          background: #fff;
          color: #2c1810;
        }
      }
      .btn-primary {
        margin-top: 0.25rem;
        padding: 0.75rem;
        border-radius: 10px;
        border: none;
        background: linear-gradient(135deg, #c45100, #9a3900);
        color: #fff;
        font-size: 1rem;
        font-weight: 700;
        cursor: pointer;
        &:disabled { opacity: 0.6; cursor: not-allowed; }
      }
      .btn-secondary {
        padding: 0.6rem;
        border-radius: 10px;
        border: 1px solid rgba(122, 45, 0, 0.25);
        background: transparent;
        color: inherit;
        font-size: 0.9rem;
        font-weight: 600;
        cursor: pointer;
      }
    }
    .alert {
      padding: 0.65rem 0.85rem;
      border-radius: 10px;
      font-size: 0.88rem;
      margin-bottom: 0.9rem;
      &.error { background: #fdecec; color: #9c1c1c; border: 1px solid #f5b5b5; }
      &.info { background: #eef7ee; color: #1b6b28; border: 1px solid #a7d9af; }
    }
    .divider {
      text-align: center;
      margin: 1.25rem 0 1rem;
      position: relative;
      &::before {
        content: '';
        position: absolute;
        left: 0; right: 0; top: 50%;
        height: 1px;
        background: rgba(122, 45, 0, 0.18);
      }
      span {
        position: relative;
        background: var(--surface, #fffdf8);
        padding: 0 0.75rem;
        font-size: 0.8rem;
        opacity: 0.7;
      }
    }
    .google-box {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.5rem;
      .google-btn-slot { min-height: 44px; display: flex; justify-content: center; }
      .google-hint { font-size: 0.8rem; opacity: 0.72; text-align: center; margin: 0; }
    }
  `],
})
export class LoginComponent implements OnInit, AfterViewInit {
  private readonly auth = inject(AuthService);
  private readonly sub = inject(SubscriptionService);
  private readonly lang = inject(LanguageService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly zone = inject(NgZone);

  @ViewChild('googleBtn') googleBtn?: ElementRef<HTMLDivElement>;

  readonly mode = signal<'login' | 'signup' | 'otp'>('login');
  readonly busy = signal(false);
  readonly error = signal('');
  readonly info = signal('');
  readonly googleClientId = signal('');
  readonly needsPhone = signal(false);
  readonly otpSent = signal(false);

  displayName = '';
  accountKey = '';
  phone = '';
  password = '';
  otpCode = '';
  otpChannel: 'auto' | 'email' | 'whatsapp' = 'auto';
  private redirectUrl = '/';
  private appRedirect = '';

  get isHi(): boolean {
    return this.lang.lang() === 'hi';
  }

  ngOnInit(): void {
    const qMode = this.route.snapshot.queryParamMap.get('mode');
    if (qMode === 'signup' || this.router.url.startsWith('/signup')) {
      this.mode.set('signup');
    }
    const redir = this.route.snapshot.queryParamMap.get('redirect');
    if (redir) {
      this.redirectUrl = redir;
    }
    const appRedir = this.route.snapshot.queryParamMap.get('appRedirect');
    if (appRedir && appRedir.startsWith('vedasapp://')) {
      this.appRedirect = appRedir;
    }
    const existing = this.auth.user();
    if (existing && this.auth.isLoggedIn()) {
      this.finishLogin(existing);
      return;
    }
    this.auth.getConfig().subscribe({
      next: cfg => {
        const cid = (cfg?.googleClientId || '').trim();
        this.googleClientId.set(cid);
        if (cid) {
          this.initGoogleButton(cid);
        }
      },
      error: () => {},
    });
  }

  ngAfterViewInit(): void {
    const cid = this.googleClientId();
    if (cid) {
      this.initGoogleButton(cid);
    }
  }

  setMode(next: 'login' | 'signup' | 'otp'): void {
    this.mode.set(next);
    this.otpSent.set(false);
    this.otpCode = '';
    this.error.set('');
    this.info.set('');
  }

  sendOtpLogin(): void {
    this.error.set('');
    this.info.set('');
    const key = this.accountKey.trim();
    if (!key) {
      this.error.set(this.isHi ? 'कृपया ईमेल या WhatsApp नंबर दर्ज करें।' : 'Please enter your email or WhatsApp number.');
      return;
    }
    this.busy.set(true);
    this.auth.requestOtp(key, undefined, this.otpChannel).subscribe({
      next: res => {
        this.busy.set(false);
        this.otpSent.set(true);
        const preview = res.devOtpPreview ? ` (OTP: ${res.devOtpPreview})` : '';
        this.info.set(res.message + preview);
      },
      error: err => {
        this.busy.set(false);
        this.error.set(err?.error?.message || (this.isHi ? 'OTP भेजने में त्रुटि।' : 'Failed to send OTP.'));
      },
    });
  }

  verifyOtpLogin(): void {
    this.error.set('');
    this.info.set('');
    const key = this.accountKey.trim();
    const code = this.otpCode.trim();
    if (!key || !code) {
      this.error.set(this.isHi ? 'कृपया OTP दर्ज करें।' : 'Please enter the OTP.');
      return;
    }
    this.busy.set(true);
    this.auth.verifyOtp(key, code).subscribe({
      next: user => {
        this.busy.set(false);
        this.sub.refreshStatus(user.accountKey).subscribe({ error: () => {} });
        this.finishLogin(user);
      },
      error: err => {
        this.busy.set(false);
        this.error.set(err?.error?.message || (this.isHi ? 'अमान्य या समाप्त OTP।' : 'Invalid or expired OTP.'));
      },
    });
  }

  submit(): void {
    this.error.set('');
    this.info.set('');
    const key = this.accountKey.trim();
    if (!key || !this.password) {
      this.error.set(this.isHi ? 'कृपया सभी आवश्यक फ़ील्ड भरें।' : 'Please fill in all required fields.');
      return;
    }
    this.busy.set(true);
    const req$ = this.mode() === 'signup'
      ? this.auth.signup({
          accountKey: key,
          displayName: this.displayName.trim() || key,
          password: this.password,
          phone: this.phone.trim() || undefined,
        })
      : this.auth.login({ accountKey: key, password: this.password });

    req$.subscribe({
      next: user => {
        this.busy.set(false);
        this.sub.refreshStatus(user.accountKey).subscribe({ error: () => {} });
        this.finishLogin(user);
      },
      error: err => {
        this.busy.set(false);
        this.error.set(err?.error?.message || (this.isHi ? 'लॉगिन असफल रहा।' : 'Authentication failed.'));
      },
    });
  }

  savePhone(): void {
    const cleanPhone = this.phone.trim();
    if (!cleanPhone) {
      this.error.set(this.isHi ? 'कृपया मोबाइल नंबर दर्ज करें।' : 'Please enter your mobile number.');
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.auth.updateProfile({ phone: cleanPhone }).subscribe({
      next: user => {
        this.busy.set(false);
        this.needsPhone.set(false);
        this.finishLogin(user);
      },
      error: err => {
        this.busy.set(false);
        this.error.set(err?.error?.message || 'Could not save mobile number.');
      },
    });
  }

  skipPhone(): void {
    const user = this.auth.user();
    this.needsPhone.set(false);
    if (user) {
      this.finishLogin(user);
    }
  }

  private finishLogin(user: {
    accountKey: string;
    displayName: string;
    sessionToken: string;
    authProvider?: string;
  }): void {
    if (this.appRedirect) {
      const sep = this.appRedirect.includes('?') ? '&' : '?';
      const qs = new URLSearchParams({
        sessionToken: user.sessionToken,
        accountKey: user.accountKey,
        displayName: user.displayName || user.accountKey,
        authProvider: user.authProvider || 'LOCAL',
      }).toString();
      window.location.href = `${this.appRedirect}${sep}${qs}`;
      return;
    }
    this.router.navigateByUrl(this.redirectUrl);
  }

  private initGoogleButton(clientId: string): void {
    const render = () => {
      const g = window.google?.accounts?.id;
      const el = this.googleBtn?.nativeElement;
      if (!g || !el) return;
      g.initialize({
        client_id: clientId,
        callback: resp => {
          if (!resp?.credential) return;
          this.zone.run(() => {
            this.busy.set(true);
            this.error.set('');
            this.auth.googleLogin(resp.credential!).subscribe({
              next: user => {
                this.busy.set(false);
                this.sub.refreshStatus(user.accountKey).subscribe({ error: () => {} });
                if (!user.phone) {
                  this.needsPhone.set(true);
                  return;
                }
                this.finishLogin(user);
              },
              error: err => {
                this.busy.set(false);
                this.error.set(err?.error?.message || 'Google Sign-In failed.');
              },
            });
          });
        },
      });
      el.innerHTML = '';
      g.renderButton(el, { theme: 'outline', size: 'large', width: 320, text: 'continue_with' });
    };

    if (window.google?.accounts?.id) {
      render();
      return;
    }
    const existing = document.querySelector('script[data-gsi="1"]');
    if (existing) {
      existing.addEventListener('load', render, { once: true });
      return;
    }
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.dataset['gsi'] = '1';
    script.onload = render;
    document.head.appendChild(script);
  }
}
