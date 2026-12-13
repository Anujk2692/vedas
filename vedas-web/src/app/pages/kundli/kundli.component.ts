import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { KundliRequest, KundliResponse, MilanResponse, PlaceSuggestion } from '../../core/models';
import { KundliChartComponent } from '../../shared/kundli-chart/kundli-chart.component';

@Component({
  selector: 'app-kundli',
  standalone: true,
  imports: [FormsModule, KundliChartComponent],
  template: `
    <div class="container">
      <h1>🔭 Astronomical Kundli, Charts, Predictions & 36-Guna Milan</h1>
      <p class="sub">Sidereal Lahiri Ayanamsa planetary degrees, D1 & D9 Navamsa Charts, Yoga & Life Predictions, KP Sub-Lord, Vimshottari Dasha & Ashtakoot Gun Milan.</p>

      <div class="tabs">
        <button type="button" class="btn" [class.btn-primary]="tab === 'kundli'" [class.btn-outline]="tab !== 'kundli'" (click)="tab = 'kundli'">
          🪐 Full Kundli + Chart + Predictions
        </button>
        <button type="button" class="btn" [class.btn-primary]="tab === 'milan'" [class.btn-outline]="tab !== 'milan'" (click)="tab = 'milan'">
          💍 36-Guna Kundli Milan + Charts
        </button>
      </div>

      @if (tab === 'kundli') {
        <form class="card form-grid" (ngSubmit)="runKundli()">
          <label>Name <input [(ngModel)]="form.name" name="name" placeholder="Native name" /></label>
          <label>Birth Date <input type="date" [(ngModel)]="form.birthDate" name="birthDate" required /></label>
          <label>Birth Time <input type="time" [(ngModel)]="form.birthTime" name="birthTime" required /></label>
          <label>City / Place
            <input [(ngModel)]="cityQuery" name="city" list="kundli-places" (input)="onCityInput($any($event.target).value)" (change)="onCitySelect($any($event.target).value, 'self')" placeholder="Search city..." />
          </label>
          <datalist id="kundli-places">
            @for (pl of places; track pl.displayName) {
              <option [value]="pl.displayName"></option>
            }
          </datalist>
          <label>Latitude <input type="number" step="0.0001" [(ngModel)]="form.latitude" name="lat" /></label>
          <label>Longitude <input type="number" step="0.0001" [(ngModel)]="form.longitude" name="lon" /></label>
          <button type="submit" class="btn btn-primary" [disabled]="loading">{{ loading ? 'Calculating...' : 'Generate Kundli & Predictions' }}</button>
        </form>

        @if (kundli) {
          <div class="card summary">
            <div><strong>{{ kundli.name }}</strong> · <strong>Lagna (Ascendant):</strong> {{ kundli.lagnaSign }} ({{ kundli.lagnaSignHi }}) · {{ kundli.lagnaNakshatra }}</div>
            <div><strong>Moon Rashi:</strong> {{ kundli.moonSign }} · <strong>Nakshatra:</strong> {{ kundli.nakshatra }} (Pada {{ kundli.pada }})</div>
            <div><strong>Sun Sign:</strong> {{ kundli.sunSign }} · <strong>D9 Lagna:</strong> {{ kundli.lagnaNavamsaSign }} · <strong>Ayanamsa:</strong> {{ kundli.ayanamsaFormatted }}</div>
            <div [class.warn]="kundli.manglik">{{ kundli.manglikReason }}</div>
          </div>

          <div class="section-bar">
            <h2>Kundli Charts (D1 Lagna & D9 Navamsa)</h2>
            <div class="style-toggle">
              <button type="button" class="btn btn-sm" [class.btn-primary]="chartStyle === 'north'" [class.btn-outline]="chartStyle !== 'north'" (click)="chartStyle = 'north'">North Indian</button>
              <button type="button" class="btn btn-sm" [class.btn-primary]="chartStyle === 'south'" [class.btn-outline]="chartStyle !== 'south'" (click)="chartStyle = 'south'">South Indian</button>
            </div>
          </div>
          <div class="grid-2">
            <app-kundli-chart [kundli]="kundli" chartType="d1" [style]="chartStyle" title="Lagna Chart (D1)" />
            <app-kundli-chart [kundli]="kundli" chartType="d9" [style]="chartStyle" title="Navamsa Chart (D9)" />
          </div>

          @if (kundli.predictions; as pred) {
            <h2>Detailed Person Predictions (व्यक्तिगत फलादेश)</h2>
            <div class="card prediction-hero">
              <p class="overview-text">{{ pred.overview }}</p>
              <div class="lucky-row">
                <span class="pill">🎨 Color: <strong>{{ pred.luckyColor }}</strong></span>
                <span class="pill">📅 Day: <strong>{{ pred.luckyDay }}</strong></span>
                <span class="pill">💎 Gemstone: <strong>{{ pred.luckyGemstone }}</strong></span>
                <span class="pill">🔢 Numbers: <strong>{{ pred.luckyNumber }}</strong></span>
              </div>
              @if (pred.yogas.length) {
                <div class="yoga-wrap">
                  <strong>✨ Detected Yogas:</strong>
                  <div class="yoga-list">
                    @for (y of pred.yogas; track y) {
                      <span class="yoga-badge">{{ y }}</span>
                    }
                  </div>
                </div>
              }
            </div>

            <div class="grid-2">
              @for (sec of pred.sections; track sec.category) {
                <div class="card pred-card">
                  <div class="pred-head">
                    <strong>{{ sec.titleEn }}</strong>
                    <span class="muted">{{ sec.titleHi }}</span>
                  </div>
                  <div class="pred-summary">{{ sec.summary }}</div>
                  <p class="pred-details">{{ sec.details }}</p>
                </div>
              }
            </div>
          }

          <h2>Planetary Longitudes (D1, D9 Navamsa & KP Sub-Lord)</h2>
          <div class="card table-wrap">
            <table>
              <thead>
                <tr><th>Planet</th><th>Rashi (D1)</th><th>Degree</th><th>House</th><th>Nakshatra (Pada)</th><th>KP Star / Sub-Lord</th><th>Navamsa (D9)</th></tr>
              </thead>
              <tbody>
                @for (p of kundli.planets; track p.planet) {
                  <tr>
                    <td><strong>{{ p.planet }}</strong> {{ p.retrograde ? '(R)' : '' }}</td>
                    <td>{{ p.sign }}</td>
                    <td>{{ p.degreeFormatted }}</td>
                    <td>{{ p.house }}</td>
                    <td>{{ p.nakshatra }} ({{ p.pada }})</td>
                    <td>{{ p.starLord }} / <strong>{{ p.subLord }}</strong></td>
                    <td>{{ p.navamsaSign }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <h2>Vimshottari Mahadasha Timeline</h2>
          <div class="grid-3">
            @for (d of kundli.mahadashas; track d.planet) {
              <div class="card" [class.current]="d.current">
                <strong>{{ d.planet }} {{ d.current ? '● ACTIVE' : '' }}</strong>
                <p>{{ d.startDate }} → {{ d.endDate }}</p>
                <span class="muted">{{ d.years }} years</span>
              </div>
            }
          </div>

          <h2>Lal Kitab House Insights & Remedies</h2>
          <div class="grid-2">
            @for (lk of kundli.lalKitab; track lk.planet) {
              <div class="card">
                <strong>{{ lk.planet }} (House {{ lk.house }}) — {{ lk.status }}</strong>
                <p>{{ lk.remedyEn }}</p>
                <p class="muted">{{ lk.remedyHi }}</p>
              </div>
            }
          </div>
        }
      } @else {
        <form class="card" (ngSubmit)="runMilan()">
          <div class="grid-2">
            <div class="partner-box">
              <h3>👨 Boy Details</h3>
              <label>Name <input [(ngModel)]="boy.name" name="bName" /></label>
              <label>Date <input type="date" [(ngModel)]="boy.birthDate" name="bDate" /></label>
              <label>Time <input type="time" [(ngModel)]="boy.birthTime" name="bTime" /></label>
              <label>City / Place
                <input [(ngModel)]="boyCityQuery" name="bCity" list="kundli-places" (input)="onCityInput($any($event.target).value)" (change)="onCitySelect($any($event.target).value, 'boy')" placeholder="Search boy birth city..." />
              </label>
            </div>
            <div class="partner-box">
              <h3>👩 Girl Details</h3>
              <label>Name <input [(ngModel)]="girl.name" name="gName" /></label>
              <label>Date <input type="date" [(ngModel)]="girl.birthDate" name="gDate" /></label>
              <label>Time <input type="time" [(ngModel)]="girl.birthTime" name="gTime" /></label>
              <label>City / Place
                <input [(ngModel)]="girlCityQuery" name="gCity" list="kundli-places" (input)="onCityInput($any($event.target).value)" (change)="onCitySelect($any($event.target).value, 'girl')" placeholder="Search girl birth city..." />
              </label>
            </div>
          </div>
          <datalist id="kundli-places">
            @for (pl of places; track pl.displayName) {
              <option [value]="pl.displayName"></option>
            }
          </datalist>
          <button type="submit" class="btn btn-primary" style="margin-top: 1rem;" [disabled]="loading">
            {{ loading ? 'Matching...' : 'Check 36-Guna Milan & Charts' }}
          </button>
        </form>

        @if (milan) {
          <div class="card summary">
            <h2>Score: {{ milan.totalScore }} / {{ milan.maxScore }} — {{ milan.verdict }}</h2>
            <p><strong>Boy:</strong> {{ milan.boyRashi }} ({{ milan.boyNakshatra }}) · {{ milan.boyManglik ? 'Manglik' : 'Non-Manglik' }}</p>
            <p><strong>Girl:</strong> {{ milan.girlRashi }} ({{ milan.girlNakshatra }}) · {{ milan.girlManglik ? 'Manglik' : 'Non-Manglik' }}</p>
          </div>

          @if (milan.boyKundli && milan.girlKundli) {
            <div class="section-bar">
              <h2>Partner Kundli Charts (D1 Lagna Comparison)</h2>
              <div class="style-toggle">
                <button type="button" class="btn btn-sm" [class.btn-primary]="chartStyle === 'north'" [class.btn-outline]="chartStyle !== 'north'" (click)="chartStyle = 'north'">North Indian</button>
                <button type="button" class="btn btn-sm" [class.btn-primary]="chartStyle === 'south'" [class.btn-outline]="chartStyle !== 'south'" (click)="chartStyle = 'south'">South Indian</button>
              </div>
            </div>
            <div class="grid-2">
              <app-kundli-chart [kundli]="milan.boyKundli" chartType="d1" [style]="chartStyle" [title]="milan.boyKundli.name + ' — Lagna Chart (D1)'" />
              <app-kundli-chart [kundli]="milan.girlKundli" chartType="d1" [style]="chartStyle" [title]="milan.girlKundli.name + ' — Lagna Chart (D1)'" />
            </div>
          }

          @if (milan.predictions; as mp) {
            <h2>Detailed Match Prediction & Dosha Analysis</h2>
            <div class="card prediction-hero">
              <p class="overview-text">{{ mp.overallSummary }}</p>
              <p><strong>🔥 Manglik Check:</strong> {{ mp.manglikAnalysis }}</p>
              <p><strong>⚖️ Nadi & Bhakoot Check:</strong> {{ mp.doshaAnalysis }}</p>
            </div>
            <div class="grid-3">
              @for (sec of mp.sections; track sec.category) {
                <div class="card pred-card">
                  <div class="pred-head">
                    <strong>{{ sec.titleEn }}</strong>
                    <span class="muted">{{ sec.titleHi }}</span>
                  </div>
                  <div class="pred-summary">{{ sec.summary }}</div>
                  <p class="pred-details">{{ sec.details }}</p>
                </div>
              }
            </div>
          }

          <h2>Ashtakoot 36-Guna Breakdown</h2>
          <div class="grid-2">
            @for (k of milan.kootas; track k.name) {
              <div class="card">
                <strong>{{ k.name }}: {{ k.obtained }} / {{ k.max }}</strong>
                <p class="muted">{{ k.detail }}</p>
              </div>
            }
          </div>
        }
      }
    </div>
  `,
  styles: `
    .sub { color: #6e4e37; margin-bottom: 1rem; }
    .tabs { display: flex; gap: 0.75rem; margin-bottom: 1rem; flex-wrap: wrap; }
    .form-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 0.75rem; align-items: end; margin-bottom: 1rem; }
    .partner-box { display: flex; flex-direction: column; gap: 0.55rem; }
    label { display: flex; flex-direction: column; gap: 0.25rem; font-size: 0.85rem; font-weight: 700; color: #7a3200; }
    input { padding: 0.55rem 0.75rem; border-radius: 8px; border: 1px solid rgba(196,92,0,0.25); font: inherit; }
    .summary { display: flex; flex-direction: column; gap: 0.35rem; margin-bottom: 1rem; }
    .warn { color: #b42318; font-weight: 700; }
    .section-bar { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; flex-wrap: wrap; margin: 1rem 0 0.65rem; }
    .section-bar h2 { margin: 0; }
    .style-toggle { display: flex; gap: 0.4rem; }
    .btn-sm { padding: 0.35rem 0.7rem; font-size: 0.8rem; }
    .prediction-hero { display: flex; flex-direction: column; gap: 0.7rem; background: #fffaf3; border: 1px solid rgba(196,92,0,0.25); margin-bottom: 1rem; }
    .overview-text { font-size: 1rem; line-height: 1.55; margin: 0; color: #2b180b; }
    .lucky-row { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .pill { background: #fff; border: 1px solid rgba(196,92,0,0.22); border-radius: 999px; padding: 0.28rem 0.7rem; font-size: 0.82rem; color: #5c2a08; }
    .yoga-wrap { display: flex; flex-direction: column; gap: 0.4rem; }
    .yoga-list { display: flex; flex-wrap: wrap; gap: 0.45rem; }
    .yoga-badge { background: #ffedd5; color: #9a3412; border-radius: 8px; padding: 0.25rem 0.55rem; font-size: 0.8rem; font-weight: 600; }
    .pred-card { display: flex; flex-direction: column; gap: 0.4rem; }
    .pred-head { display: flex; flex-direction: column; gap: 0.1rem; }
    .pred-summary { font-size: 0.85rem; font-weight: 700; color: #c45c00; }
    .pred-details { margin: 0; font-size: 0.92rem; line-height: 1.55; color: #374151; }
    .table-wrap { overflow-x: auto; margin-bottom: 1.25rem; }
    table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
    th, td { text-align: left; padding: 0.5rem 0.6rem; border-bottom: 1px solid rgba(196,92,0,0.12); }
    .grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.75rem; margin-bottom: 1.25rem; }
    .grid-2 { display: grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap: 0.85rem; margin-bottom: 1.25rem; }
    .current { border: 2px solid #c45c00; background: #fff8f0; }
    .muted { color: #6e4e37; font-size: 0.85rem; }
  `,
})
export class KundliComponent {
  private readonly api = inject(ApiService);
  tab: 'kundli' | 'milan' = 'kundli';
  chartStyle: 'north' | 'south' = 'north';
  loading = false;

  form: KundliRequest = { name: 'Anuj', birthDate: '1992-06-26', birthTime: '09:15', latitude: 28.6139, longitude: 77.209, timezoneOffset: 5.5 };
  boy: KundliRequest = { name: 'Boy', birthDate: '1992-06-26', birthTime: '09:15', latitude: 28.6139, longitude: 77.209, timezoneOffset: 5.5 };
  girl: KundliRequest = { name: 'Girl', birthDate: '1994-08-15', birthTime: '14:30', latitude: 28.6139, longitude: 77.209, timezoneOffset: 5.5 };

  kundli: KundliResponse | null = null;
  milan: MilanResponse | null = null;
  cityQuery = 'New Delhi, Delhi, India';
  boyCityQuery = 'New Delhi, Delhi, India';
  girlCityQuery = 'New Delhi, Delhi, India';
  places: PlaceSuggestion[] = [];

  onCityInput(q: string): void {
    if (q.trim().length < 2) return;
    this.api.searchPlaces(q.trim()).subscribe(list => (this.places = list));
  }

  onCitySelect(val: string, target: 'self' | 'boy' | 'girl'): void {
    const match = this.places.find(p => p.displayName === val);
    if (!match) return;
    const dest = target === 'self' ? this.form : target === 'boy' ? this.boy : this.girl;
    dest.latitude = match.latitude;
    dest.longitude = match.longitude;
    dest.timezoneOffset = match.timezoneOffset;
  }

  runKundli(): void {
    this.loading = true;
    this.api.computeKundli(this.form).subscribe({
      next: res => { this.kundli = res; this.loading = false; },
      error: () => { this.loading = false; },
    });
  }

  runMilan(): void {
    this.loading = true;
    this.api.computeMilan(this.boy, this.girl).subscribe({
      next: res => { this.milan = res; this.loading = false; },
      error: () => { this.loading = false; },
    });
  }
}
