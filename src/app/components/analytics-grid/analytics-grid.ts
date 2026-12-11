import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { ChartConfiguration } from 'chart.js';
import { AttritionStore } from '../../services/attrition-store';
import { ChartCard } from '../chart-card/chart-card';

type ChartViewTab = 'all' | 'core' | 'structure' | 'drivers';

const NAVY_DEEP = '#132043';
const NAVY = '#1B2A59';
const NAVY_SOFT = '#3B4D7A';
const PURPLE = '#6336D6';
const PURPLE_MID = '#7C52E8';
const PURPLE_FILL = 'rgba(99, 54, 214, 0.10)';
const INDIGO = '#4338CA';
const TEAL = '#0F766E';
const AMBER = '#B45309';
const ROSE = '#BE123C';
const SLATE_400 = '#94A3B8';
const GRID_COLOR = '#EDF1F7';
const TICK_COLOR = '#64748B';

const DONUT_PALETTE = [
  '#1B2A59', // Executive Navy
  '#6336D6', // Royal Purple
  '#4F46E5', // Deep Indigo
  '#0F766E', // Deep Teal
  '#B45309', // Warm Ochre
  '#BE123C', // Crimson
  '#64748B', // Slate
];

const RATING_LABELS: Record<string, string> = {
  '1': '1 · Very Low',
  '2': '2 · Low',
  '3': '3 · Moderate',
  '4': '4 · High',
  '5': '5 · Very High',
};

const PERF_LABELS: Record<string, string> = {
  '1': '1 · Focus',
  '2': '2 · Developing',
  '3': '3 · Meets',
  '4': '4 · Exceeds',
  '5': '5 · Exceptional',
};

const TOOLTIP_STYLE = {
  backgroundColor: '#0F172A',
  titleColor: '#F8FAFC',
  bodyColor: '#E2E8F0',
  borderColor: 'rgba(148, 163, 184, 0.2)',
  borderWidth: 1,
  padding: 12,
  cornerRadius: 8,
  displayColors: true,
  boxPadding: 5,
};

@Component({
  selector: 'app-analytics-grid',
  imports: [ChartCard, MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section id="analytics" class="scroll-mt-24 space-y-6">
      <!-- Section Header + Segmented View Selector -->
      <div class="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p class="text-xs font-semibold text-[#6336D6]">Workforce Diagnostics</p>
          <h2 class="mt-1 text-2xl font-bold tracking-tight text-slate-900">
            Interactive Attrition Analytics
          </h2>
          <p class="mt-1 text-sm text-slate-600">
            Explore separation rates, documented exit reasons, monthly momentum, and associated workplace factors.
          </p>
        </div>

        <div
          class="inline-flex items-center gap-1 self-start rounded-xl border border-slate-200/90 bg-slate-100/90 p-1 sm:self-auto"
          role="tablist"
          aria-label="Chart group view"
        >
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="activeTab() === 'all'"
            (click)="activeTab.set('all')"
            class="shrink-0 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all"
            [class.bg-white]="activeTab() === 'all'"
            [class.text-[#132043]]="activeTab() === 'all'"
            [class.shadow-xs]="activeTab() === 'all'"
            [class.text-slate-600]="activeTab() !== 'all'"
          >
            All Charts (9)
          </button>
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="activeTab() === 'core'"
            (click)="activeTab.set('core')"
            class="shrink-0 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all"
            [class.bg-white]="activeTab() === 'core'"
            [class.text-[#132043]]="activeTab() === 'core'"
            [class.shadow-xs]="activeTab() === 'core'"
            [class.text-slate-600]="activeTab() !== 'core'"
          >
            Core Trio (3)
          </button>
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="activeTab() === 'structure'"
            (click)="activeTab.set('structure')"
            class="shrink-0 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all"
            [class.bg-white]="activeTab() === 'structure'"
            [class.text-[#132043]]="activeTab() === 'structure'"
            [class.shadow-xs]="activeTab() === 'structure'"
            [class.text-slate-600]="activeTab() !== 'structure'"
          >
            Org Footprint (3)
          </button>
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="activeTab() === 'drivers'"
            (click)="activeTab.set('drivers')"
            class="shrink-0 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all"
            [class.bg-white]="activeTab() === 'drivers'"
            [class.text-[#132043]]="activeTab() === 'drivers'"
            [class.shadow-xs]="activeTab() === 'drivers'"
            [class.text-slate-600]="activeTab() !== 'drivers'"
          >
            Work Factors (3)
          </button>
        </div>
      </div>

      <!-- GROUP 1: CORE EXECUTIVE CHARTS -->
      @if (activeTab() === 'all' || activeTab() === 'core') {
        <div class="space-y-6">
          <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <!-- 1. Bar Chart: Attrition Rate by Department -->
            <div class="lg:col-span-7">
              <article class="saas-card flex h-full flex-col p-6">
                <div class="mb-5 flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h3 class="text-[15px] font-semibold tracking-tight text-slate-900">
                      Attrition Rate by Department
                    </h3>
                    <p class="mt-1 text-xs text-slate-500">
                      Ranked highest to lowest across functions in the active selection.
                    </p>
                  </div>
                  <div class="flex items-center gap-4 text-[11px] font-medium text-slate-600">
                    <span class="inline-flex items-center gap-1.5">
                      <span class="h-2.5 w-2.5 rounded-xs bg-[#6336D6]"></span>
                      <span>Above avg ({{ store.kpis().attritionRate.toFixed(1) }}%)</span>
                    </span>
                    <span class="inline-flex items-center gap-1.5">
                      <span class="h-2.5 w-2.5 rounded-xs bg-[#1B2A59]"></span>
                      <span>At or below avg</span>
                    </span>
                  </div>
                </div>

                <div class="flex-1">
                  <app-chart-card
                    [frameless]="true"
                    [height]="305"
                    [isEmpty]="store.departmentMetrics().length === 0"
                    [config]="deptBarConfig()"
                  />
                </div>

                @if (deptFootnote()) {
                  <p class="mt-4 border-t border-slate-100 pt-3 text-xs text-slate-500">
                    {{ deptFootnote() }}
                  </p>
                }
              </article>
            </div>

            <!-- 2. Donut Chart: Employee Exit Reasons with Center KPI & Ranked Bars -->
            <div class="lg:col-span-5">
              <article class="saas-card flex h-full flex-col p-6">
                <div class="mb-5 flex items-start justify-between gap-3">
                  <div>
                    <h3 class="text-[15px] font-semibold tracking-tight text-slate-900">
                      Employee Exit Reasons
                    </h3>
                    <p class="mt-1 text-xs text-slate-500">
                      Documented primary reasons cited in recorded departures.
                    </p>
                  </div>
                  <span class="tabular-metric shrink-0 text-xs font-semibold text-[#1B2A59]">
                    {{ store.kpis().totalExits }} exits
                  </span>
                </div>

                @if (store.exitReasons().length === 0) {
                  <div
                    class="flex flex-1 min-h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 text-center"
                  >
                    <mat-icon class="mb-2 text-slate-400">donut_large</mat-icon>
                    <p class="text-sm font-semibold text-slate-700">No exits recorded in view</p>
                    <p class="mt-1 text-xs text-slate-500">
                      Reset or broaden filters to examine documented exit reasons.
                    </p>
                  </div>
                } @else {
                  <div class="grid flex-1 grid-cols-1 items-center gap-6 sm:grid-cols-12">
                    <div class="relative sm:col-span-5">
                      <app-chart-card
                        [frameless]="true"
                        [height]="225"
                        [isEmpty]="false"
                        [config]="exitReasonDonutConfig()"
                      />
                      <!-- Center Metric Overlay inside Donut Hole -->
                      <div
                        class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center"
                      >
                        <span class="tabular-metric text-2xl font-semibold leading-none text-[#132043]">
                          {{ store.kpis().totalExits }}
                        </span>
                        <span class="mt-1 text-[11px] font-medium text-slate-500">Exits</span>
                      </div>
                    </div>

                    <div class="space-y-3 sm:col-span-7">
                      @for (item of store.exitReasons(); track item.reason; let idx = $index) {
                        <div class="space-y-1">
                          <div class="flex items-center justify-between gap-2 text-xs">
                            <div class="flex min-w-0 items-center gap-2">
                              <span
                                class="h-2.5 w-2.5 shrink-0 rounded-xs"
                                [style.background-color]="getDonutColor(idx)"
                              ></span>
                              <span class="truncate font-medium text-slate-800" [title]="item.reason">
                                {{ item.reason }}
                              </span>
                            </div>
                            <span class="tabular-metric shrink-0 font-semibold text-slate-900">
                              {{ item.count }}
                              <span class="font-normal text-slate-400">
                                · {{ item.sharePct.toFixed(1) }}%
                              </span>
                            </span>
                          </div>
                          <div class="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              class="h-full rounded-full transition-all duration-300"
                              [style.width.%]="item.sharePct"
                              [style.background-color]="getDonutColor(idx)"
                            ></div>
                          </div>
                        </div>
                      }
                    </div>
                  </div>
                }
              </article>
            </div>
          </div>

          <!-- 3. Line Chart: Employee Exits Over Time -->
          <article class="saas-card p-6">
            <div class="mb-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 class="text-[15px] font-semibold tracking-tight text-slate-900">
                  Employee Exits Over Time
                </h3>
                <div class="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-500">
                  <span>Monthly separation volume from Exit_Date ({{ store.kpis().dateRangeLabel }})</span>
                  @if (timelineStats()) {
                    <span aria-hidden="true">·</span>
                    <span class="tabular-metric font-medium text-slate-700">
                      Peak: {{ timelineStats()!.peakLabel }} ({{ timelineStats()!.peakCount }})
                    </span>
                    <span aria-hidden="true">·</span>
                    <span class="tabular-metric font-medium text-slate-700">
                      Avg: {{ timelineStats()!.avgPerMonth.toFixed(1) }}/mo
                    </span>
                  }
                </div>
              </div>

              <div class="inline-flex items-center gap-1 self-start rounded-xl border border-slate-200/80 bg-slate-100/90 p-1 sm:self-auto">
                <button
                  type="button"
                  (click)="timelineMode.set('total')"
                  class="shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-all"
                  [class.bg-white]="timelineMode() === 'total'"
                  [class.text-[#132043]]="timelineMode() === 'total'"
                  [class.shadow-xs]="timelineMode() === 'total'"
                  [class.text-slate-600]="timelineMode() !== 'total'"
                >
                  Total Exits
                </button>
                <button
                  type="button"
                  (click)="timelineMode.set('split')"
                  class="shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-all"
                  [class.bg-white]="timelineMode() === 'split'"
                  [class.text-[#132043]]="timelineMode() === 'split'"
                  [class.shadow-xs]="timelineMode() === 'split'"
                  [class.text-slate-600]="timelineMode() !== 'split'"
                >
                  Voluntary vs. Involuntary
                </button>
              </div>
            </div>

            <app-chart-card
              [frameless]="true"
              [height]="275"
              [isEmpty]="store.monthlyExits().length === 0"
              emptyMessage="No dated exits exist in this filtered slice."
              [config]="timelineLineConfig()"
            />

            @if (store.kpis().missingExitDates > 0) {
              <p class="mt-3 border-t border-slate-100 pt-2.5 text-xs text-amber-700">
                Note: {{ store.kpis().missingExitDates }} exit record(s) do not contain a valid Exit_Date and are excluded from the monthly trend.
              </p>
            }
          </article>
        </div>
      }

      <!-- GROUP 2: ORGANIZATIONAL FOOTPRINT -->
      @if (activeTab() === 'all' || activeTab() === 'structure') {
        <div class="space-y-4 pt-2">
          @if (activeTab() === 'all') {
            <div class="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200/80 pb-2.5">
              <h3 class="text-base font-semibold tracking-tight text-slate-900">
                Organizational Footprint
              </h3>
              <span class="text-xs text-slate-500">Job Level · Office Location · Separation Classification</span>
            </div>
          }
          <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <app-chart-card
              title="Attrition by Job Level"
              subtitle="Exit rate progression across L1 Entry through L4 Senior Manager."
              [metaText]="topLevelMeta()"
              [height]="255"
              [isEmpty]="store.jobLevelMetrics().length === 0"
              [config]="jobLevelConfig()"
            />
            <app-chart-card
              title="Attrition by Location"
              subtitle="Regional attrition rate across office hubs."
              [metaText]="topLocationMeta()"
              [height]="255"
              [isEmpty]="store.locationMetrics().length === 0"
              [config]="locationConfig()"
            />
            <app-chart-card
              title="Voluntary vs. Involuntary Exits"
              subtitle="Employee-initiated departures versus company-initiated exits."
              [metaText]="voluntaryRatioText()"
              [height]="255"
              [isEmpty]="store.voluntarySplit().length === 0"
              emptyMessage="No exit records available in the active slice."
              [config]="voluntaryConfig()"
            />
          </div>
        </div>
      }

      <!-- GROUP 3: WORKPLACE & EXPERIENCE DRIVERS -->
      @if (activeTab() === 'all' || activeTab() === 'drivers') {
        <div class="space-y-4 pt-2">
          @if (activeTab() === 'all') {
            <div class="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200/80 pb-2.5">
              <h3 class="text-base font-semibold tracking-tight text-slate-900">
                Workplace & Experience Factors
              </h3>
              <span class="text-xs text-slate-500">Overtime Load · Job Satisfaction · Performance Rating</span>
            </div>
          }
          <div class="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <app-chart-card
              title="Attrition by Overtime Status"
              subtitle="Exit rate comparison between regular overtime and standard schedules."
              [metaText]="overtimeGapText()"
              [footnote]="overtimeFootnote()"
              [height]="245"
              [isEmpty]="store.overtimeMetrics().length === 0"
              [config]="overtimeConfig()"
            />
            <app-chart-card
              title="Attrition by Job Satisfaction"
              subtitle="Exit rate across self-reported satisfaction ratings (1 to 5)."
              [footnote]="satisfactionFootnote()"
              [height]="245"
              [isEmpty]="store.jobSatisfactionMetrics().length === 0"
              [config]="satisfactionConfig()"
            />
            <app-chart-card
              title="Attrition by Performance Rating"
              subtitle="Exit rate across formal performance appraisal tiers (1 to 5)."
              [footnote]="performanceFootnote()"
              [height]="245"
              [isEmpty]="store.performanceMetrics().length === 0"
              [config]="performanceConfig()"
            />
          </div>
        </div>
      }
    </section>
  `,
})
export class AnalyticsGrid {
  protected readonly store = inject(AttritionStore);

  readonly activeTab = signal<ChartViewTab>('all');
  readonly timelineMode = signal<'total' | 'split'>('total');

  getDonutColor(index: number): string {
    return DONUT_PALETTE[index % DONUT_PALETTE.length];
  }

  readonly deptFootnote = computed(() => {
    const depts = this.store.departmentMetrics();
    if (depts.length === 0) return '';
    const top = depts[0];
    const bottom = depts[depts.length - 1];
    if (depts.length === 1) {
      return `${top.label}: ${top.exits} exits out of ${top.total} employees (${top.rate.toFixed(2)}%).`;
    }
    return `Highest: ${top.label} (${top.rate.toFixed(1)}%, ${top.exits}/${top.total}) · Lowest: ${bottom.label} (${bottom.rate.toFixed(1)}%, ${bottom.exits}/${bottom.total})`;
  });

  readonly timelineStats = computed(() => {
    const pts = this.store.monthlyExits();
    if (pts.length === 0) return null;
    const peak = [...pts].sort((a, b) => b.total - a.total)[0];
    const total = pts.reduce((sum, p) => sum + p.total, 0);
    return {
      peakLabel: peak.label,
      peakCount: peak.total,
      avgPerMonth: total / pts.length,
    };
  });

  readonly topLevelMeta = computed(() => {
    const items = this.store.jobLevelMetrics();
    if (items.length === 0) return '';
    const highest = [...items].sort((a, b) => b.rate - a.rate)[0];
    return `Peak ${highest.rate.toFixed(1)}%`;
  });

  readonly topLocationMeta = computed(() => {
    const items = this.store.locationMetrics();
    if (items.length === 0) return '';
    return `${items[0].label} ${items[0].rate.toFixed(1)}%`;
  });

  readonly voluntaryRatioText = computed(() => {
    const k = this.store.kpis();
    if (k.totalExits === 0) return '0 exits';
    const pct = (k.voluntaryExits / k.totalExits) * 100;
    return `${pct.toFixed(1)}% Voluntary`;
  });

  readonly overtimeGapText = computed(() => {
    const ot = this.store.overtimeMetrics();
    const yes = ot.find((x) => x.label === 'Yes');
    const no = ot.find((x) => x.label === 'No');
    if (!yes || !no) return '';
    const diff = yes.rate - no.rate;
    return `${diff >= 0 ? '+' : ''}${diff.toFixed(1)} pp`;
  });

  readonly overtimeFootnote = computed(() => {
    const ot = this.store.overtimeMetrics();
    const yes = ot.find((x) => x.label === 'Yes');
    const no = ot.find((x) => x.label === 'No');
    if (!yes || !no) return '';
    return `Overtime Yes: ${yes.exits}/${yes.total} (${yes.rate.toFixed(1)}%) · Overtime No: ${no.exits}/${no.total} (${no.rate.toFixed(1)}%).`;
  });

  readonly satisfactionFootnote = computed(() => {
    const items = this.store.jobSatisfactionMetrics();
    if (items.length === 0) return '';
    const low = items.filter((i) => i.label === '1' || i.label === '2');
    const lowTotal = low.reduce((s, x) => s + x.total, 0);
    const lowExits = low.reduce((s, x) => s + x.exits, 0);
    if (lowTotal === 0) return '';
    const rate = (lowExits / lowTotal) * 100;
    return `Ratings 1–2 combined: ${rate.toFixed(1)}% attrition (${lowExits} of ${lowTotal} employees).`;
  });

  readonly performanceFootnote = computed(() => {
    const items = this.store.performanceMetrics();
    if (items.length === 0) return '';
    const high = items.filter((i) => i.label === '4' || i.label === '5');
    const highTotal = high.reduce((s, x) => s + x.total, 0);
    const highExits = high.reduce((s, x) => s + x.exits, 0);
    if (highTotal === 0) return '';
    const rate = (highExits / highTotal) * 100;
    return `High performers (ratings 4–5): ${rate.toFixed(1)}% attrition (${highExits} of ${highTotal}).`;
  });

  // 1. Department Bar Chart
  readonly deptBarConfig = computed<ChartConfiguration<'bar'> | null>(() => {
    const items = this.store.departmentMetrics();
    if (items.length === 0) return null;
    const avgRate = this.store.kpis().attritionRate;

    return {
      type: 'bar',
      data: {
        labels: items.map((d) => d.label),
        datasets: [
          {
            label: 'Attrition Rate (%)',
            data: items.map((d) => d.rate),
            backgroundColor: items.map((d) => (d.rate >= avgRate ? PURPLE : NAVY)),
            hoverBackgroundColor: items.map((d) => (d.rate >= avgRate ? PURPLE_MID : NAVY_DEEP)),
            borderRadius: 6,
            borderSkipped: false,
            maxBarThickness: 32,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: 'y',
        plugins: {
          legend: { display: false },
          tooltip: {
            ...TOOLTIP_STYLE,
            callbacks: {
              label: (ctx) => {
                const m = items[ctx.dataIndex];
                return ` ${m.rate.toFixed(2)}% (${m.exits} exits of ${m.total} employees)`;
              },
            },
          },
        },
        scales: {
          x: {
            beginAtZero: true,
            suggestedMax: Math.max(40, Math.ceil((items[0]?.rate ?? 35) / 10) * 10),
            border: { display: false },
            grid: { color: GRID_COLOR },
            ticks: {
              color: TICK_COLOR,
              font: { family: "'IBM Plex Mono', monospace", size: 11 },
              callback: (v) => `${v}%`,
            },
          },
          y: {
            border: { display: false },
            grid: { display: false },
            ticks: {
              color: '#0F172A',
              font: { size: 12, weight: 600 },
              padding: 8,
            },
          },
        },
      },
    };
  });

  // 2. Exit Reasons Donut Chart
  readonly exitReasonDonutConfig = computed<ChartConfiguration<'doughnut'> | null>(() => {
    const items = this.store.exitReasons();
    if (items.length === 0) return null;

    return {
      type: 'doughnut',
      data: {
        labels: items.map((r) => r.reason),
        datasets: [
          {
            data: items.map((r) => r.count),
            backgroundColor: items.map((_, i) => this.getDonutColor(i)),
            borderColor: '#FFFFFF',
            borderWidth: 2.5,
            hoverOffset: 5,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '68%',
        plugins: {
          legend: { display: false },
          tooltip: {
            ...TOOLTIP_STYLE,
            callbacks: {
              label: (ctx) => {
                const item = items[ctx.dataIndex];
                return ` ${item.reason}: ${item.count} exits (${item.sharePct.toFixed(1)}%)`;
              },
            },
          },
        },
      },
    };
  });

  // 3. Monthly Exits Line Chart
  readonly timelineLineConfig = computed<ChartConfiguration<'line'> | null>(() => {
    const points = this.store.monthlyExits();
    if (points.length === 0) return null;
    const mode = this.timelineMode();

    const datasets =
      mode === 'total'
        ? [
            {
              label: 'Total Exits',
              data: points.map((p) => p.total),
              borderColor: PURPLE,
              backgroundColor: PURPLE_FILL,
              borderWidth: 2.5,
              fill: true,
              tension: 0.34,
              pointRadius: 4,
              pointHoverRadius: 6,
              pointBackgroundColor: '#FFFFFF',
              pointBorderColor: PURPLE,
              pointBorderWidth: 2.5,
            },
          ]
        : [
            {
              label: 'Voluntary Exits',
              data: points.map((p) => p.voluntary),
              borderColor: NAVY,
              backgroundColor: 'rgba(27, 42, 89, 0.08)',
              borderWidth: 2.5,
              fill: true,
              tension: 0.34,
              pointRadius: 3.5,
              pointHoverRadius: 6,
              pointBackgroundColor: '#FFFFFF',
              pointBorderColor: NAVY,
              pointBorderWidth: 2,
            },
            {
              label: 'Involuntary Exits',
              data: points.map((p) => p.involuntary),
              borderColor: ROSE,
              backgroundColor: 'rgba(190, 18, 60, 0.06)',
              borderWidth: 2,
              fill: false,
              tension: 0.34,
              pointRadius: 3.5,
              pointHoverRadius: 6,
              pointBackgroundColor: '#FFFFFF',
              pointBorderColor: ROSE,
              pointBorderWidth: 2,
              borderDash: [5, 4],
            },
          ];

    return {
      type: 'line',
      data: {
        labels: points.map((p) => p.label),
        datasets,
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: {
            display: mode === 'split',
            position: 'top',
            align: 'end',
            labels: {
              usePointStyle: true,
              boxWidth: 8,
              color: '#334155',
              font: { size: 12, weight: 500 },
              padding: 16,
            },
          },
          tooltip: {
            ...TOOLTIP_STYLE,
            callbacks: {
              afterBody: (items) => {
                if (mode === 'total' && items.length > 0) {
                  const pt = points[items[0].dataIndex];
                  return `Voluntary: ${pt.voluntary}  ·  Involuntary: ${pt.involuntary}`;
                }
                return '';
              },
            },
          },
        },
        scales: {
          x: {
            border: { display: false },
            grid: { display: false },
            ticks: { color: TICK_COLOR, font: { size: 11 }, padding: 6 },
          },
          y: {
            beginAtZero: true,
            border: { display: false },
            grid: { color: GRID_COLOR },
            ticks: {
              precision: 0,
              color: TICK_COLOR,
              font: { family: "'IBM Plex Mono', monospace", size: 11 },
              padding: 8,
            },
          },
        },
      },
    };
  });

  // 4. Job Level Bar Chart
  readonly jobLevelConfig = computed<ChartConfiguration<'bar'> | null>(() => {
    const items = this.store.jobLevelMetrics();
    if (items.length === 0) return null;

    return {
      type: 'bar',
      data: {
        labels: items.map((d) => d.label),
        datasets: [
          {
            label: 'Attrition Rate (%)',
            data: items.map((d) => d.rate),
            backgroundColor: [PURPLE, INDIGO, NAVY, NAVY_SOFT],
            borderRadius: 6,
            maxBarThickness: 42,
          },
        ],
      },
      options: this.makeRateBarOptions(items),
    };
  });

  // 5. Location Bar Chart
  readonly locationConfig = computed<ChartConfiguration<'bar'> | null>(() => {
    const items = this.store.locationMetrics();
    if (items.length === 0) return null;
    const avgRate = this.store.kpis().attritionRate;

    return {
      type: 'bar',
      data: {
        labels: items.map((d) => d.label),
        datasets: [
          {
            label: 'Attrition Rate (%)',
            data: items.map((d) => d.rate),
            backgroundColor: items.map((d) => (d.rate >= avgRate ? PURPLE : NAVY)),
            borderRadius: 6,
            maxBarThickness: 40,
          },
        ],
      },
      options: this.makeRateBarOptions(items),
    };
  });

  // 6. Voluntary vs Involuntary Donut Chart
  readonly voluntaryConfig = computed<ChartConfiguration<'doughnut'> | null>(() => {
    const items = this.store.voluntarySplit();
    if (items.length === 0) return null;

    return {
      type: 'doughnut',
      data: {
        labels: items.map((d) => `${d.label} (${d.exits})`),
        datasets: [
          {
            data: items.map((d) => d.exits),
            backgroundColor: items.map((d) => {
              const lower = d.label.toLowerCase();
              if (lower === 'voluntary') return NAVY;
              if (lower === 'involuntary') return PURPLE;
              return SLATE_400;
            }),
            borderColor: '#FFFFFF',
            borderWidth: 2.5,
            hoverOffset: 5,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '64%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: {
              usePointStyle: true,
              padding: 16,
              color: '#0F172A',
              font: { size: 12, weight: 500 },
            },
          },
          tooltip: {
            ...TOOLTIP_STYLE,
            callbacks: {
              label: (ctx) => {
                const m = items[ctx.dataIndex];
                return ` ${m.label}: ${m.exits} exits (${m.rate.toFixed(1)}% of exits)`;
              },
            },
          },
        },
      },
    };
  });

  // 7. Overtime Bar Chart
  readonly overtimeConfig = computed<ChartConfiguration<'bar'> | null>(() => {
    const items = this.store.overtimeMetrics();
    if (items.length === 0) return null;

    return {
      type: 'bar',
      data: {
        labels: items.map((d) => (d.label === 'Yes' ? 'Overtime: Yes' : 'Overtime: No')),
        datasets: [
          {
            label: 'Attrition Rate (%)',
            data: items.map((d) => d.rate),
            backgroundColor: items.map((d) => (d.label === 'Yes' ? PURPLE : TEAL)),
            borderRadius: 6,
            maxBarThickness: 58,
          },
        ],
      },
      options: this.makeRateBarOptions(items),
    };
  });

  // 8. Job Satisfaction Bar Chart
  readonly satisfactionConfig = computed<ChartConfiguration<'bar'> | null>(() => {
    const items = this.store.jobSatisfactionMetrics();
    if (items.length === 0) return null;

    return {
      type: 'bar',
      data: {
        labels: items.map((d) => RATING_LABELS[d.label] ?? d.label),
        datasets: [
          {
            label: 'Attrition Rate (%)',
            data: items.map((d) => d.rate),
            backgroundColor: items.map((d) =>
              d.label === '1' || d.label === '2' ? PURPLE : NAVY,
            ),
            borderRadius: 6,
            maxBarThickness: 36,
          },
        ],
      },
      options: this.makeRateBarOptions(items),
    };
  });

  // 9. Performance Rating Bar Chart
  readonly performanceConfig = computed<ChartConfiguration<'bar'> | null>(() => {
    const items = this.store.performanceMetrics();
    if (items.length === 0) return null;

    return {
      type: 'bar',
      data: {
        labels: items.map((d) => PERF_LABELS[d.label] ?? d.label),
        datasets: [
          {
            label: 'Attrition Rate (%)',
            data: items.map((d) => d.rate),
            backgroundColor: items.map((d) =>
              d.label === '4' || d.label === '5'
                ? INDIGO
                : d.label === '1' || d.label === '2'
                  ? AMBER
                  : NAVY,
            ),
            borderRadius: 6,
            maxBarThickness: 36,
          },
        ],
      },
      options: this.makeRateBarOptions(items),
    };
  });

  private makeRateBarOptions(
    items: { label: string; total: number; exits: number; rate: number }[],
  ): ChartConfiguration<'bar'>['options'] {
    const maxVal = Math.max(...items.map((x) => x.rate), 25);
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          ...TOOLTIP_STYLE,
          callbacks: {
            label: (ctx) => {
              const m = items[ctx.dataIndex];
              return ` ${m.rate.toFixed(2)}% (${m.exits} exits of ${m.total})`;
            },
          },
        },
      },
      scales: {
        x: {
          border: { display: false },
          grid: { display: false },
          ticks: { color: TICK_COLOR, font: { size: 11, weight: 500 }, padding: 4 },
        },
        y: {
          beginAtZero: true,
          suggestedMax: Math.ceil(maxVal / 10) * 10 + 5,
          border: { display: false },
          grid: { color: GRID_COLOR },
          ticks: {
            color: TICK_COLOR,
            font: { family: "'IBM Plex Mono', monospace", size: 11 },
            padding: 6,
            callback: (v) => `${v}%`,
          },
        },
      },
    };
  }
}
