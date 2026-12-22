import { Component } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { LanguageService } from '../../core/services/language.service';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
})
export class ShellComponent {
  readonly year = new Date().getFullYear();
  menuOpen = false;

  constructor(
    readonly langService: LanguageService,
    readonly themeService: ThemeService,
    readonly authService: AuthService,
    private readonly router: Router,
  ) {}

  setLang(code: string): void {
    this.langService.setLang(code);
    location.reload();
  }

  logout(): void {
    this.authService.logout();
    this.router.navigateByUrl('/login');
  }
}
