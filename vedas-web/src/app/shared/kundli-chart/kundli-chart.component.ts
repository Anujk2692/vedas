import { Component, Input, computed, signal } from '@angular/core';
import { KundliResponse } from '../../core/models';

const SIGNS_EN = [
  'Aries (Mesha)', 'Taurus (Vrishabha)', 'Gemini (Mithuna)', 'Cancer (Karka)',
  'Leo (Simha)', 'Virgo (Kanya)', 'Libra (Tula)', 'Scorpio (Vrishchika)',
  'Sagittarius (Dhanu)', 'Capricorn (Makara)', 'Aquarius (Kumbha)', 'Pisces (Meena)',
];

const SIGN_SHORT = ['Ar', 'Ta', 'Ge', 'Ca', 'Le', 'Vi', 'Li', 'Sc', 'Sg', 'Cp', 'Aq', 'Pi'];

const PLANET_ABBR: Record<string, string> = {
  Sun: 'Su',
  Moon: 'Mo',
  Mars: 'Ma',
  Mercury: 'Me',
  Jupiter: 'Ju',
  Venus: 'Ve',
  Saturn: 'Sa',
  Rahu: 'Ra',
  Ketu: 'Ke',
};

interface HouseCell {
  house: number;
  signNum: number;
  x: number;
  y: number;
  rashiX: number;
  rashiY: number;
  planets: string[];
}

interface SouthCell {
  signIdx: number;
  label: string;
  col: number;
  row: number;
  isLagna: boolean;
  planets: string[];
}

// North Indian diamond coordinates inside 300x300 viewBox
const NORTH_COORDS: { x: number; y: number; rashiX: number; rashiY: number }[] = [
  { x: 150, y: 74, rashiX: 150, rashiY: 130 },   // H1 (top diamond)
  { x: 75, y: 36, rashiX: 75, rashiY: 64 },      // H2 (top-left)
  { x: 34, y: 76, rashiX: 60, rashiY: 76 },      // H3 (left-top)
  { x: 74, y: 150, rashiX: 130, rashiY: 150 },   // H4 (left diamond)
  { x: 34, y: 224, rashiX: 60, rashiY: 224 },    // H5 (left-bottom)
  { x: 75, y: 266, rashiX: 75, rashiY: 242 },    // H6 (bottom-left)
  { x: 150, y: 226, rashiX: 150, rashiY: 174 },  // H7 (bottom diamond)
  { x: 225, y: 266, rashiX: 225, rashiY: 242 },  // H8 (bottom-right)
  { x: 266, y: 224, rashiX: 240, rashiY: 224 },  // H9 (right-bottom)
  { x: 226, y: 150, rashiX: 172, rashiY: 150 },  // H10 (right diamond)
  { x: 266, y: 76, rashiX: 240, rashiY: 76 },    // H11 (right-top)
  { x: 225, y: 36, rashiX: 225, rashiY: 64 },    // H12 (top-right)
];

const SOUTH_POSITIONS: { col: number; row: number }[] = [
  { col: 1, row: 0 }, // Aries
  { col: 2, row: 0 }, // Taurus
  { col: 3, row: 0 }, // Gemini
  { col: 3, row: 1 }, // Cancer
  { col: 3, row: 2 }, // Leo
  { col: 3, row: 3 }, // Virgo
  { col: 2, row: 3 }, // Libra
  { col: 1, row: 3 }, // Scorpio
  { col: 0, row: 3 }, // Sagittarius
  { col: 0, row: 2 }, // Capricorn
  { col: 0, row: 1 }, // Aquarius
  { col: 0, row: 0 }, // Pisces
];

@Component({
  selector: 'app-kundli-chart',
  standalone: true,
  template: `
    <div class="chart-card">
      <div class="chart-head">
        <div>
          <strong>{{ title }}</strong>
          <div class="chart-sub">{{ lagnaLabel() }}</div>
        </div>
        <span class="chart-badge">{{ style === 'north' ? 'North Indian' : 'South Indian' }}</span>
      </div>

      @if (style === 'north') {
        <svg viewBox="0 0 300 300" class="kundli-svg" role="img" [attr.aria-label]="title">
          <rect x="2" y="2" width="296" height="296" fill="#fffaf3" stroke="#c45c00" stroke-width="2" rx="4" />
          <line x1="2" y1="2" x2="298" y2="298" stroke="#c45c00" stroke-width="1.3" />
          <line x1="298" y1="2" x2="2" y2="298" stroke="#c45c00" stroke-width="1.3" />
          <polygon points="150,2 298,150 150,298 2,150" fill="none" stroke="#c45c00" stroke-width="1.5" />

          @for (cell of northCells(); track cell.house) {
            <text [attr.x]="cell.rashiX" [attr.y]="cell.rashiY" text-anchor="middle" class="rashi-num">
              {{ cell.signNum }}
            </text>
            @if (cell.house === 1) {
              <text [attr.x]="cell.x" [attr.y]="cell.y - 16" text-anchor="middle" class="lagna-tag">Asc</text>
            }
            @for (line of chunkPlanets(cell.planets); track $index) {
              <text
                [attr.x]="cell.x"
                [attr.y]="cell.y + ($index * 13)"
                text-anchor="middle"
                class="planet-txt">
                {{ line }}
              </text>
            }
          }
        </svg>
      } @else {
        <svg viewBox="0 0 300 300" class="kundli-svg" role="img" [attr.aria-label]="title">
          <rect x="2" y="2" width="296" height="296" fill="#fffaf3" stroke="#c45c00" stroke-width="2" rx="4" />
          @for (sc of southCells(); track sc.signIdx) {
            <rect
              [attr.x]="2 + sc.col * 74"
              [attr.y]="2 + sc.row * 74"
              width="74"
              height="74"
              [attr.fill]="sc.isLagna ? '#fff1df' : '#fffaf3'"
              stroke="#c45c00"
              stroke-width="1.2" />
            <text
              [attr.x]="6 + sc.col * 74"
              [attr.y]="15 + sc.row * 74"
              class="rashi-num">
              {{ sc.label }}{{ sc.isLagna ? ' · Asc' : '' }}
            </text>
            @for (line of chunkPlanets(sc.planets); track $index) {
              <text
                [attr.x]="39 + sc.col * 74"
                [attr.y]="34 + sc.row * 74 + ($index * 13)"
                text-anchor="middle"
                class="planet-txt">
                {{ line }}
              </text>
            }
          }
          <rect x="76" y="76" width="148" height="148" fill="#fff6eb" stroke="#c45c00" stroke-width="1.2" />
          <text x="150" y="138" text-anchor="middle" class="center-title">{{ chartType === 'd9' ? 'D9 Navamsa' : 'D1 Lagna' }}</text>
          <text x="150" y="156" text-anchor="middle" class="center-sub">{{ dataSig()?.name }}</text>
          <text x="150" y="172" text-anchor="middle" class="center-sub">{{ lagnaShort() }}</text>
        </svg>
      }
    </div>
  `,
  styles: `
    .chart-card {
      background: #fff;
      border: 1px solid rgba(196, 92, 0, 0.22);
      border-radius: 14px;
      padding: 0.9rem;
      display: flex;
      flex-direction: column;
      gap: 0.6rem;
    }
    .chart-head {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 0.5rem;
    }
    .chart-sub { font-size: 0.8rem; color: #6e4e37; }
    .chart-badge {
      font-size: 0.72rem;
      font-weight: 700;
      color: #9a3412;
      background: #ffedd5;
      padding: 0.2rem 0.5rem;
      border-radius: 999px;
      white-space: nowrap;
    }
    .kundli-svg { width: 100%; max-width: 340px; margin: 0 auto; display: block; }
    .rashi-num { font-size: 10px; font-weight: 700; fill: #9a3412; }
    .lagna-tag { font-size: 9px; font-weight: 800; fill: #b42318; }
    .planet-txt { font-size: 11px; font-weight: 700; fill: #1f2937; }
    .center-title { font-size: 13px; font-weight: 800; fill: #9a3412; }
    .center-sub { font-size: 10.5px; font-weight: 600; fill: #6e4e37; }
  `,
})
export class KundliChartComponent {
  readonly dataSig = signal<KundliResponse | null>(null);
  readonly chartTypeSig = signal<'d1' | 'd9'>('d1');

  @Input() title = 'Lagna Kundli (D1)';
  @Input() style: 'north' | 'south' = 'north';

  @Input() set chartType(val: 'd1' | 'd9') {
    this.chartTypeSig.set(val);
  }
  get chartType(): 'd1' | 'd9' {
    return this.chartTypeSig();
  }

  @Input() set kundli(val: KundliResponse | null) {
    this.dataSig.set(val);
  }

  private signIdx(signName: string | undefined): number {
    if (!signName) return 0;
    const idx = SIGNS_EN.indexOf(signName);
    return idx >= 0 ? idx : 0;
  }

  readonly lagnaIdx = computed(() => {
    const k = this.dataSig();
    if (!k) return 0;
    return this.chartTypeSig() === 'd9'
      ? this.signIdx(k.lagnaNavamsaSign || k.lagnaSign)
      : this.signIdx(k.lagnaSign);
  });

  readonly lagnaLabel = computed(() => {
    const k = this.dataSig();
    if (!k) return '';
    return this.chartTypeSig() === 'd9'
      ? `D9 Ascendant: ${k.lagnaNavamsaSign || k.lagnaSign}`
      : `Ascendant: ${k.lagnaSign} (${k.lagnaNakshatra})`;
  });

  readonly lagnaShort = computed(() => SIGN_SHORT[this.lagnaIdx()] + ' Lagna');

  readonly northCells = computed<HouseCell[]>(() => {
    const k = this.dataSig();
    const lIdx = this.lagnaIdx();
    const byHouse = new Map<number, string[]>();
    for (let h = 1; h <= 12; h++) byHouse.set(h, []);

    if (k) {
      for (const p of k.planets) {
        const pSignIdx = this.chartTypeSig() === 'd9'
          ? this.signIdx(p.navamsaSign)
          : this.signIdx(p.sign);
        const h = ((pSignIdx - lIdx + 12) % 12) + 1;
        const code = (PLANET_ABBR[p.planet] || p.planet.slice(0, 2)) + (p.retrograde ? '(R)' : '');
        byHouse.get(h)?.push(code);
      }
    }

    return NORTH_COORDS.map((coord, i) => {
      const house = i + 1;
      const signNum = ((lIdx + i) % 12) + 1;
      return {
        house,
        signNum,
        ...coord,
        planets: byHouse.get(house) || [],
      };
    });
  });

  readonly southCells = computed<SouthCell[]>(() => {
    const k = this.dataSig();
    const lIdx = this.lagnaIdx();
    const bySign = new Map<number, string[]>();
    for (let s = 0; s < 12; s++) bySign.set(s, []);

    if (k) {
      for (const p of k.planets) {
        const sIdx = this.chartTypeSig() === 'd9'
          ? this.signIdx(p.navamsaSign)
          : this.signIdx(p.sign);
        const code = (PLANET_ABBR[p.planet] || p.planet.slice(0, 2)) + (p.retrograde ? '(R)' : '');
        bySign.get(sIdx)?.push(code);
      }
    }

    return SOUTH_POSITIONS.map((pos, signIdx) => ({
      signIdx,
      label: SIGN_SHORT[signIdx],
      col: pos.col,
      row: pos.row,
      isLagna: signIdx === lIdx,
      planets: bySign.get(signIdx) || [],
    }));
  });

  chunkPlanets(list: string[]): string[] {
    if (!list.length) return [];
    const lines: string[] = [];
    for (let i = 0; i < list.length; i += 2) {
      lines.push(list.slice(i, i + 2).join(' '));
    }
    return lines;
  }
}
