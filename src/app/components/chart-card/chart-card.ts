import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  effect,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { Chart, ChartConfiguration, registerables } from 'chart.js';

let chartRegistered = false;

@Component({
  selector: 'app-chart-card',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <article
      class="flex h-full flex-col"
      [class.saas-card]="!frameless()"
      [class.p-6]="!frameless()"
    >
      @if (title() || subtitle() || metaText()) {
        <div class="mb-5 flex items-start justify-between gap-4">
          <div class="min-w-0">
            @if (kicker()) {
              <p class="text-[11px] font-medium text-slate-500">{{ kicker() }}</p>
            }
            @if (title()) {
              <h3 class="text-[15px] font-semibold tracking-tight text-slate-900">
                {{ title() }}
              </h3>
            }
            @if (subtitle()) {
              <p class="mt-1 text-xs leading-relaxed text-slate-500">
                {{ subtitle() }}
              </p>
            }
          </div>
          @if (metaText()) {
            <span class="tabular-metric shrink-0 pt-0.5 text-xs font-semibold text-[#1B2A59]">
              {{ metaText() }}
            </span>
          }
        </div>
      }

      <div class="relative flex-1" [style.min-height.px]="height()">
        @if (isEmpty()) {
          <div
            class="flex h-full min-h-[210px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 px-6 text-center"
          >
            <div class="mb-2.5 flex h-10 w-10 items-center justify-center rounded-xl bg-white text-slate-400 shadow-xs">
              <mat-icon class="!h-5 !w-5 !text-[20px]">bar_chart</mat-icon>
            </div>
            <p class="text-sm font-semibold text-slate-700">No data in active view</p>
            <p class="mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
              {{ emptyMessage() }}
            </p>
          </div>
        } @else {
          <div class="relative w-full" [style.height.px]="height()">
            <canvas #chartCanvas [attr.aria-label]="title() || 'HR Analytics Chart'" role="img"></canvas>
          </div>
        }
      </div>

      @if (footnote()) {
        <p class="mt-4 border-t border-slate-100 pt-3 text-xs leading-relaxed text-slate-500">
          {{ footnote() }}
        </p>
      }
    </article>
  `,
})
export class ChartCard {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  readonly title = input<string>('');
  readonly kicker = input<string>('');
  readonly subtitle = input<string>('');
  readonly metaText = input<string>('');
  readonly footnote = input<string>('');
  readonly height = input<number>(270);
  readonly frameless = input<boolean>(false);
  readonly isEmpty = input<boolean>(false);
  readonly emptyMessage = input<string>(
    'Adjust or reset your active filters to display records for this dimension.',
  );
  readonly config = input<ChartConfiguration | null>(null);

  private readonly canvasRef = viewChild<ElementRef<HTMLCanvasElement>>('chartCanvas');
  private chartInstance: Chart | null = null;

  constructor() {
    if (isPlatformBrowser(this.platformId) && !chartRegistered) {
      Chart.register(...registerables);
      Chart.defaults.font.family = "'DM Sans', system-ui, -apple-system, sans-serif";
      Chart.defaults.color = '#475569';
      chartRegistered = true;
    }

    effect(() => {
      const cfg = this.config();
      const empty = this.isEmpty();
      const canvasEl = this.canvasRef()?.nativeElement;

      if (!isPlatformBrowser(this.platformId)) {
        return;
      }

      if (empty || !cfg || !canvasEl) {
        this.destroyChart();
        return;
      }

      this.destroyChart();
      this.chartInstance = new Chart(canvasEl, cfg);
    });

    this.destroyRef.onDestroy(() => {
      this.destroyChart();
    });
  }

  private destroyChart(): void {
    if (this.chartInstance) {
      this.chartInstance.destroy();
      this.chartInstance = null;
    }
  }
}
