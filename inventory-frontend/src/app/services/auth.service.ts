import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { LoginRequest, LoginResponse } from '../models/auth';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly authenticatedState = signal(false);
  private accessToken: string | null = null;
  private expiresAt = 0;
  private expirationTimer: ReturnType<typeof setTimeout> | null = null;

  readonly authenticated = this.authenticatedState.asReadonly();

  login(credentials: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>('/api/Auth/login', credentials).pipe(
      tap((response) => this.startSession(response)),
    );
  }

  isAuthenticated(): boolean {
    if (this.accessToken === null) {
      return false;
    }

    if (this.expiresAt <= Date.now()) {
      this.clearSession();
      return false;
    }

    return true;
  }

  getAccessToken(): string | null {
    return this.isAuthenticated() ? this.accessToken : null;
  }

  logout(): void {
    this.clearSession();
  }

  private startSession(response: LoginResponse): void {
    const expiresAt = Date.parse(response.expiresAtUtc);
    if (
      response.tokenType.toLowerCase() !== 'bearer' ||
      response.accessToken.trim().length === 0 ||
      !Number.isFinite(expiresAt) ||
      expiresAt <= Date.now()
    ) {
      throw new Error('The login response is invalid or expired.');
    }

    this.clearSession();
    this.accessToken = response.accessToken;
    this.expiresAt = expiresAt;
    this.authenticatedState.set(true);
    this.expirationTimer = setTimeout(
      () => {
        this.clearSession();
        void this.router.navigateByUrl('/login');
      },
      Math.max(0, expiresAt - Date.now()),
    );
  }

  private clearSession(): void {
    if (this.expirationTimer !== null) {
      clearTimeout(this.expirationTimer);
      this.expirationTimer = null;
    }

    this.accessToken = null;
    this.expiresAt = 0;
    this.authenticatedState.set(false);
  }
}
