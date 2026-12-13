import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, Input, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

@Component({
  selector: 'app-ad-slot',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (clientId() && slotId) {
      <div class="ad-wrap" aria-label="Advertisement">
        <span class="ad-label">Advertisement</span>
        <ins
          class="adsbygoogle"
          style="display:block"
          [attr.data-ad-client]="clientId()"
          [attr.data-ad-slot]="slotId"
          [attr.data-ad-format]="format"
          data-full-width-responsive="true"
        ></ins>
      </div>
    }
  `,
  styles: [`
    .ad-wrap {
      margin: 1.5rem auto;
      padding: 0.5rem 0;
      text-align: center;
      min-height: 90px;
    }
    .ad-label {
      display: block;
      font-size: 0.7rem;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      opacity: 0.55;
      margin-bottom: 0.25rem;
    }
  `],
})
export class AdSlotComponent implements AfterViewInit {
  private readonly http = inject(HttpClient);

  @Input() slotId = '';
  @Input() format: 'auto' | 'horizontal' | 'rectangle' = 'auto';

  readonly clientId = signal('');

  ngAfterViewInit(): void {
    const win = window as unknown as { __vedasAdSenseId?: string };
    if (win.__vedasAdSenseId) {
      this.activate(win.__vedasAdSenseId);
      return;
    }
    this.http.get<{ adsenseClientId?: string }>(`${environment.apiBaseUrl}/auth/config`).subscribe({
      next: cfg => {
        const cid = (cfg?.adsenseClientId || '').trim();
        if (cid) {
          win.__vedasAdSenseId = cid;
          this.activate(cid);
        }
      },
      error: () => {},
    });
  }

  private activate(cid: string): void {
    this.clientId.set(cid);
    if (!document.querySelector('script[data-adsense="1"]')) {
      const s = document.createElement('script');
      s.async = true;
      s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(cid)}`;
      s.crossOrigin = 'anonymous';
      s.dataset['adsense'] = '1';
      document.head.appendChild(s);
    }
    setTimeout(() => {
      try {
        (window.adsbygoogle = window.adsbygoogle || []).push({});
      } catch {
        // ignore if script not ready yet
      }
    }, 300);
  }
}
