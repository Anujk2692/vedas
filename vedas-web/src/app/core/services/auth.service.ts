import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { ApiService } from './api.service';
import { SubscriptionService } from './subscription.service';

export interface AuthUser {
  accountKey: string;
  displayName: string;
  sessionToken: string;
  verified: boolean;
  authProvider?: string;
  avatarUrl?: string;
  phone?: string;
}

const AUTH_STORAGE_KEY = 'sanatan_auth_user';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly api = inject(ApiService);
  private readonly sub = inject(SubscriptionService);

  readonly user = signal<AuthUser | null>(this.loadStoredUser());
  readonly isLoggedIn = computed(() => Boolean(this.user()?.sessionToken && this.user()?.accountKey));

  private loadStoredUser(): AuthUser | null {
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as AuthUser;
      return parsed?.sessionToken && parsed?.accountKey ? parsed : null;
    } catch {
      return null;
    }
  }

  private saveUser(next: AuthUser | null): void {
    this.user.set(next);
    try {
      if (next) {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(next));
        this.sub.saveAccountKey(next.accountKey);
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }

  getConfig(): Observable<{ googleClientId: string }> {
    return this.api.getAuthConfig();
  }

  signup(payload: { accountKey: string; displayName: string; password: string; phone?: string }): Observable<AuthUser> {
    return this.api.signup(payload).pipe(tap(res => this.saveUser(res)));
  }

  login(payload: { accountKey: string; password: string }): Observable<AuthUser> {
    return this.api.login(payload).pipe(tap(res => this.saveUser(res)));
  }

  googleLogin(idToken: string, accessToken?: string): Observable<AuthUser> {
    return this.api.googleLogin(idToken, accessToken).pipe(tap(res => this.saveUser(res)));
  }

  updateProfile(payload: { displayName?: string; phone?: string }): Observable<AuthUser> {
    const token = this.user()?.sessionToken || '';
    return this.api.updateProfile(token, payload).pipe(tap(res => this.saveUser(res)));
  }

  requestOtp(accountKey: string, displayName?: string, channel: 'auto' | 'email' | 'whatsapp' = 'auto') {
    return this.api.requestOtp(accountKey, displayName, channel);
  }

  verifyOtp(accountKey: string, otp: string): Observable<AuthUser> {
    return this.api.verifyOtp(accountKey, otp).pipe(tap(res => this.saveUser(res)));
  }

  logout(): void {
    const token = this.user()?.sessionToken;
    this.saveUser(null);
    if (token) {
      this.api.logout(token).subscribe({ error: () => {} });
    }
  }
}
