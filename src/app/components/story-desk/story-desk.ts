import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { AttritionStore } from '../../services/attrition-store';
import { exportBusinessStoryToPdf } from '../../utils/export-utils';

@Component({
  selector: 'app-story-desk',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section
      id="business-story"
      class="saas-card scroll-mt-24 overflow-hidden"
    >
      <!-- Deep Executive Navy Briefing Masthead -->
      <div
        class="bg-[#132043] px-6 py-7 text-white sm:px-8 lg:px-10"
      >
        <div class="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div class="max-w-2xl space-y-2">
            <p class="text-xs font-semibold tracking-wide text-violet-300">
              Executive Briefing · Live Data Synthesis
            </p>
            <h2 class="text-2xl font-bold tracking-tight text-white sm:text-[28px]">
              Your Business Story
            </h2>
            <div class="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-300">
              <span>Scope: <strong class="font-semibold text-white">{{ store.businessStory().scopeLabel }}</strong></span>
              <span aria-hidden="true">·</span>
              <span class="tabular-metric">{{ store.kpis().totalHeadcount.toLocaleString() }} headcount</span>
              <span aria-hidden="true">·</span>
              <span class="tabular-metric">{{ store.kpis().totalExits.toLocaleString() }} exits ({{ store.kpis().attritionRate.toFixed(2) }}%)</span>
            </div>
          </div>

          <button
            type="button"
            (click)="downloadPdf()"
            [disabled]="isExportingPdf() || store.kpis().totalHeadcount === 0"
            class="inline-flex shrink-0 items-center justify-center gap-2 self-start whitespace-nowrap rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-[#132043] shadow-xs transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 lg:self-auto"
          >
            <mat-icon class="!h-4 !w-4 !text-[16px] text-[#6336D6]">picture_as_pdf</mat-icon>
            <span>{{ isExportingPdf() ? 'Generating PDF...' : 'Download Story (PDF)' }}</span>
          </button>
        </div>
      </div>

      <!-- 3-Part Editorial Briefing Body -->
      <div class="divide-y divide-slate-200/80 px-6 sm:px-8 lg:px-10">
        <!-- 01. CONTEXT -->
        <div class="py-8">
          <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div class="lg:col-span-3">
              <p class="tabular-metric text-xs font-semibold text-[#6336D6]">01. Context</p>
              <h3 class="mt-1.5 text-lg font-bold tracking-tight text-slate-900">
                What is happening?
              </h3>
              <p class="mt-2 text-xs leading-relaxed text-slate-500">
                Workforce volume, separation rate, voluntary share, and tenure profile in the active slice.
              </p>
            </div>

            <div class="space-y-4 lg:col-span-9">
              <p class="max-w-[72ch] text-base font-semibold leading-relaxed text-slate-900">
                {{ store.businessStory().contextLead }}
              </p>
              <div class="space-y-3 pt-1">
                @for (point of store.businessStory().contextDetails; track $index) {
                  <div class="flex items-start gap-3 text-sm leading-relaxed text-slate-700">
                    <span class="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#6336D6]"></span>
                    <p class="max-w-[72ch]">{{ point }}</p>
                  </div>
                }
              </div>
            </div>
          </div>
        </div>

        <!-- 02. INSIGHT -->
        <div class="py-8">
          <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div class="lg:col-span-3">
              <p class="tabular-metric text-xs font-semibold text-[#6336D6]">02. Insight</p>
              <h3 class="mt-1.5 text-lg font-bold tracking-tight text-slate-900">
                What does the data tell us?
              </h3>
              <p class="mt-2 text-xs leading-relaxed text-slate-500">
                Key functional, career-band, regional, and workplace associations observed in employee records (correlations, not proven causes).
              </p>
            </div>

            <div class="lg:col-span-9">
              @if (store.businessStory().insights.length === 0) {
                <p class="text-sm text-slate-500">
                  No comparative insights are available for this selection. Reset filters to view full organizational patterns.
                </p>
              } @else {
                <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
                  @for (item of store.businessStory().insights; track item.category) {
                    <div class="rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-5 transition-colors hover:border-slate-300/90">
                      <div class="flex items-baseline justify-between gap-3">
                        <span class="text-xs font-semibold text-[#1B2A59]">
                          {{ item.category }}
                        </span>
                        <span class="tabular-metric shrink-0 text-xs font-semibold text-[#6336D6]">
                          {{ item.metricCallout }}
                        </span>
                      </div>
                      <h4 class="mt-2 text-[14px] font-semibold leading-snug text-slate-900">
                        {{ item.headline }}
                      </h4>
                      <p class="mt-2 text-xs leading-relaxed text-slate-600">
                        {{ item.detail }}
                      </p>
                    </div>
                  }
                </div>
              }
            </div>
          </div>
        </div>

        <!-- 03. RECOMMENDED ACTION -->
        <div class="py-8">
          <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div class="lg:col-span-3">
              <p class="tabular-metric text-xs font-semibold text-[#6336D6]">03. Recommended Action</p>
              <h3 class="mt-1.5 text-lg font-bold tracking-tight text-slate-900">
                What should HR do next?
              </h3>
              <p class="mt-2 text-xs leading-relaxed text-slate-500">
                Three practical, cohort-level retention initiatives ranked by the strongest signals in the active view.
              </p>
            </div>

            <div class="space-y-4 lg:col-span-9">
              @if (store.businessStory().actions.length === 0) {
                <p class="text-sm text-slate-500">
                  Select a dataset slice with employee records to generate prioritized HR actions.
                </p>
              } @else {
                @for (action of store.businessStory().actions; track action.priority; let idx = $index) {
                  <div class="rounded-xl border border-slate-200/90 bg-white p-5 transition-colors hover:border-violet-200">
                    <div class="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
                      <div class="flex items-baseline gap-3">
                        <span class="tabular-metric text-xs font-semibold text-[#6336D6]">
                          {{ action.priority }}
                        </span>
                        <h4 class="text-base font-bold tracking-tight text-slate-900">
                          {{ action.title }}
                        </h4>
                      </div>
                      <span class="shrink-0 text-xs text-slate-500">
                        Focus: <strong class="font-semibold text-slate-800">{{ action.targetGroup }}</strong>
                      </span>
                    </div>

                    <div class="mt-3.5 grid grid-cols-1 gap-3 border-t border-slate-100 pt-3.5 md:grid-cols-12">
                      <div class="md:col-span-5">
                        <p class="text-[11px] font-semibold text-slate-500">Supporting Evidence</p>
                        <p class="mt-1 text-xs leading-relaxed text-slate-600">
                          {{ action.evidence }}
                        </p>
                      </div>
                      <div class="md:col-span-7">
                        <p class="text-[11px] font-semibold text-[#1B2A59]">Recommended Execution</p>
                        <p class="mt-1 text-sm leading-relaxed text-slate-800">
                          {{ action.plan }}
                        </p>
                      </div>
                    </div>

                    <div class="mt-3.5 flex items-start gap-2.5 rounded-lg border border-slate-200/80 bg-[#F8FAFC] px-3.5 py-2.5">
                      <mat-icon class="mt-0.5 !h-4 !w-4 !text-[16px] shrink-0 text-[#6336D6]">
                        track_changes
                      </mat-icon>
                      <div class="text-xs leading-relaxed text-slate-700">
                        <span class="font-semibold text-[#1B2A59]">Target Outcome: </span>
                        <span>{{ action.successMetric }}</span>
                      </div>
                    </div>
                  </div>
                }
              }
            </div>
          </div>
        </div>

        <!-- 04. SUCCESS METRICS -->
        <div class="py-8">
          <div class="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div class="lg:col-span-3">
              <p class="tabular-metric text-xs font-semibold text-[#6336D6]">04. Success Metrics</p>
              <h3 class="mt-1.5 text-lg font-bold tracking-tight text-slate-900">
                How should HR track progress?
              </h3>
              <p class="mt-2 text-xs leading-relaxed text-slate-500">
                Measurable retention indicators anchored to live baselines in the currently filtered dataset.
              </p>
            </div>

            <div class="lg:col-span-9">
              @if (store.businessStory().successMetrics.length === 0) {
                <p class="text-sm text-slate-500">
                  Adjust or reset active filters to view measurable retention tracking indicators.
                </p>
              } @else {
                <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  @for (metric of store.businessStory().successMetrics; track metric.label) {
                    <div class="flex flex-col justify-between rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-4 transition-colors hover:border-slate-300/90">
                      <div>
                        <div class="flex items-start justify-between gap-2">
                          <h4 class="text-xs font-semibold text-[#1B2A59]">
                            {{ metric.label }}
                          </h4>
                          <span class="shrink-0 text-[11px] font-medium text-slate-500">
                            {{ metric.cadence }}
                          </span>
                        </div>
                        <p class="tabular-metric mt-2 text-2xl font-bold tracking-tight text-[#132043]">
                          {{ metric.currentValue }}
                        </p>
                        <p class="mt-1 text-[11px] leading-relaxed text-slate-600">
                          {{ metric.benchmark }}
                        </p>
                      </div>
                      <p class="mt-3 border-t border-slate-200/80 pt-2.5 text-[11px] font-medium leading-relaxed text-[#6336D6]">
                        {{ metric.target }}
                      </p>
                    </div>
                  }
                </div>
              }
            </div>
          </div>
        </div>
      </div>

      @if (exportError()) {
        <div
          class="border-t border-rose-200 bg-rose-50 px-6 py-3 text-xs text-rose-800 sm:px-8 lg:px-10"
          role="alert"
        >
          {{ exportError() }}
        </div>
      }

      <!-- Analytical Integrity & Ethics Footer -->
      <div class="border-t border-slate-200/80 bg-[#F8FAFC] px-6 py-4 sm:px-8 lg:px-10">
        <p class="text-xs leading-relaxed text-slate-500">
          {{ store.businessStory().methodologyNote }}
        </p>
      </div>
    </section>
  `,
})
export class StoryDesk {
  protected readonly store = inject(AttritionStore);
  readonly isExportingPdf = signal<boolean>(false);
  readonly exportError = signal<string | null>(null);

  downloadPdf(): void {
    if (this.isExportingPdf()) return;
    this.isExportingPdf.set(true);
    this.exportError.set(null);
    try {
      exportBusinessStoryToPdf(
        this.store.businessStory(),
        this.store.kpis(),
        this.store.filters(),
        this.store.datasetName(),
        this.store.departmentMetrics(),
        this.store.exitReasons(),
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to generate PDF report.';
      this.exportError.set(`PDF export failed: ${msg}`);
    } finally {
      this.isExportingPdf.set(false);
    }
  }
}
