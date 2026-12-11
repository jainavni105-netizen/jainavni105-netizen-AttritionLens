import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { EmployeeRecord } from '../../models/attrition';
import { AttritionStore } from '../../services/attrition-store';
import { exportFilteredToCsv, exportFilteredToExcel } from '../../utils/export-utils';

type ExplorerTab = 'records' | 'dictionary';
type SortField = 'employeeId' | 'department' | 'jobLevel' | 'location' | 'tenureYears' | 'attrition' | 'exitDate';

@Component({
  selector: 'app-data-explorer',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section id="data-explorer" class="saas-card scroll-mt-24 overflow-hidden">
      <!-- Header & Controls -->
      <div
        class="flex flex-col gap-4 border-b border-slate-200/80 px-6 py-5 lg:flex-row lg:items-center lg:justify-between"
      >
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-5">
          <div>
            <h2 class="text-base font-bold tracking-tight text-slate-900">
              Dataset Explorer & Reference
            </h2>
            <p class="mt-0.5 text-xs text-slate-500">
              Inspect underlying employee rows or review the 21-column data dictionary.
            </p>
          </div>

          <div class="inline-flex items-center gap-1 self-start rounded-xl border border-slate-200/80 bg-slate-100/90 p-1 sm:self-auto">
            <button
              type="button"
              (click)="activeTab.set('records')"
              class="shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-all"
              [class.bg-white]="activeTab() === 'records'"
              [class.text-[#132043]]="activeTab() === 'records'"
              [class.shadow-xs]="activeTab() === 'records'"
              [class.text-slate-600]="activeTab() !== 'records'"
            >
              Employee Records ({{ store.filteredRecords().length.toLocaleString() }})
            </button>
            <button
              id="dictionary"
              type="button"
              (click)="activeTab.set('dictionary')"
              class="shrink-0 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-all"
              [class.bg-white]="activeTab() === 'dictionary'"
              [class.text-[#132043]]="activeTab() === 'dictionary'"
              [class.shadow-xs]="activeTab() === 'dictionary'"
              [class.text-slate-600]="activeTab() !== 'dictionary'"
            >
              Data Dictionary ({{ store.dictionaryEntries().length }})
            </button>
          </div>
        </div>

        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            (click)="downloadCsv()"
            [disabled]="store.filteredRecords().length === 0"
            class="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300/90 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <mat-icon class="!h-4 !w-4 !text-[16px] text-slate-500">download</mat-icon>
            <span>Download CSV</span>
          </button>
          <button
            type="button"
            (click)="downloadExcel()"
            [disabled]="isExportingExcel() || store.filteredRecords().length === 0"
            class="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-300/90 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:border-slate-400 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <mat-icon class="!h-4 !w-4 !text-[16px] text-slate-500">table_view</mat-icon>
            <span>{{ isExportingExcel() ? 'Exporting...' : 'Download Excel (.xlsx)' }}</span>
          </button>
        </div>
      </div>

      @if (activeTab() === 'records') {
        <!-- Search & Attrition Sub-filter -->
        <div
          class="flex flex-col gap-3 border-b border-slate-200/70 bg-[#F8FAFC] px-6 py-3.5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div class="relative w-full sm:max-w-sm">
            <mat-icon
              class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 !h-4 !w-4 !text-[16px] text-slate-400"
            >
              search
            </mat-icon>
            <input
              type="search"
              [value]="searchQuery()"
              (input)="onSearchInput($event)"
              placeholder="Search Employee ID, department, exit reason..."
              aria-label="Search employee records"
              class="w-full rounded-lg border border-slate-300/90 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 transition-colors hover:border-slate-400 focus:border-[#6336D6] focus:outline-none"
            />
          </div>

          <div class="flex items-center gap-2.5">
            <span class="text-xs font-medium text-slate-500">Employment Status:</span>
            <div class="inline-flex items-center gap-1 rounded-lg border border-slate-200/80 bg-slate-100 p-0.5">
              <button
                type="button"
                (click)="setAttritionFilter('All')"
                class="rounded-md px-2.5 py-1 text-xs font-semibold transition-colors"
                [class.bg-white]="attritionFilter() === 'All'"
                [class.text-[#132043]]="attritionFilter() === 'All'"
                [class.shadow-2xs]="attritionFilter() === 'All'"
                [class.text-slate-600]="attritionFilter() !== 'All'"
              >
                All
              </button>
              <button
                type="button"
                (click)="setAttritionFilter('Yes')"
                class="rounded-md px-2.5 py-1 text-xs font-semibold transition-colors"
                [class.bg-white]="attritionFilter() === 'Yes'"
                [class.text-[#132043]]="attritionFilter() === 'Yes'"
                [class.shadow-2xs]="attritionFilter() === 'Yes'"
                [class.text-slate-600]="attritionFilter() !== 'Yes'"
              >
                Exited Only
              </button>
              <button
                type="button"
                (click)="setAttritionFilter('No')"
                class="rounded-md px-2.5 py-1 text-xs font-semibold transition-colors"
                [class.bg-white]="attritionFilter() === 'No'"
                [class.text-[#132043]]="attritionFilter() === 'No'"
                [class.shadow-2xs]="attritionFilter() === 'No'"
                [class.text-slate-600]="attritionFilter() !== 'No'"
              >
                Active Only
              </button>
            </div>
          </div>
        </div>

        <!-- High-Density Table -->
        <div class="overflow-x-auto">
          @if (searchedRecords().length === 0) {
            <div class="px-6 py-14 text-center">
              <p class="text-sm font-semibold text-slate-800">No matching employee records</p>
              <p class="mt-1 text-xs text-slate-500">
                Try clearing your search query or adjusting the active dashboard filters.
              </p>
            </div>
          } @else {
            <table class="w-full min-w-[940px] border-collapse text-left text-xs">
              <thead>
                <tr class="border-b border-slate-200 bg-slate-50/90 text-slate-600">
                  <th class="px-5 py-3.5 font-semibold">
                    <button type="button" (click)="toggleSort('employeeId')" class="inline-flex items-center gap-1 hover:text-slate-900">
                      <span>Employee ID</span>
                      <mat-icon class="!h-3.5 !w-3.5 !text-[14px]">{{ sortIcon('employeeId') }}</mat-icon>
                    </button>
                  </th>
                  <th class="px-4 py-3.5 font-semibold">
                    <button type="button" (click)="toggleSort('department')" class="inline-flex items-center gap-1 hover:text-slate-900">
                      <span>Department</span>
                      <mat-icon class="!h-3.5 !w-3.5 !text-[14px]">{{ sortIcon('department') }}</mat-icon>
                    </button>
                  </th>
                  <th class="px-4 py-3.5 font-semibold">
                    <button type="button" (click)="toggleSort('jobLevel')" class="inline-flex items-center gap-1 hover:text-slate-900">
                      <span>Job Level</span>
                      <mat-icon class="!h-3.5 !w-3.5 !text-[14px]">{{ sortIcon('jobLevel') }}</mat-icon>
                    </button>
                  </th>
                  <th class="px-4 py-3.5 font-semibold">
                    <button type="button" (click)="toggleSort('location')" class="inline-flex items-center gap-1 hover:text-slate-900">
                      <span>Location</span>
                      <mat-icon class="!h-3.5 !w-3.5 !text-[14px]">{{ sortIcon('location') }}</mat-icon>
                    </button>
                  </th>
                  <th class="px-4 py-3.5 text-right font-semibold">
                    <button type="button" (click)="toggleSort('tenureYears')" class="inline-flex items-center gap-1 hover:text-slate-900">
                      <span>Tenure (Yrs)</span>
                      <mat-icon class="!h-3.5 !w-3.5 !text-[14px]">{{ sortIcon('tenureYears') }}</mat-icon>
                    </button>
                  </th>
                  <th class="px-4 py-3.5 font-semibold">Overtime</th>
                  <th class="px-4 py-3.5 text-right font-semibold">Job Sat.</th>
                  <th class="px-4 py-3.5 text-right font-semibold">Perf.</th>
                  <th class="px-4 py-3.5 font-semibold">
                    <button type="button" (click)="toggleSort('attrition')" class="inline-flex items-center gap-1 hover:text-slate-900">
                      <span>Status</span>
                      <mat-icon class="!h-3.5 !w-3.5 !text-[14px]">{{ sortIcon('attrition') }}</mat-icon>
                    </button>
                  </th>
                  <th class="px-4 py-3.5 font-semibold">
                    <button type="button" (click)="toggleSort('exitDate')" class="inline-flex items-center gap-1 hover:text-slate-900">
                      <span>Exit Date</span>
                      <mat-icon class="!h-3.5 !w-3.5 !text-[14px]">{{ sortIcon('exitDate') }}</mat-icon>
                    </button>
                  </th>
                  <th class="px-5 py-3.5 font-semibold">Exit Reason & Type</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @for (row of pagedRecords(); track row.employeeId + '-' + $index) {
                  <tr class="transition-colors hover:bg-slate-50/90">
                    <td class="tabular-metric px-5 py-3 font-semibold text-[#132043]">
                      {{ row.employeeId }}
                    </td>
                    <td class="px-4 py-3 font-medium text-slate-800">{{ row.department }}</td>
                    <td class="px-4 py-3 text-slate-600">{{ row.jobLevel }}</td>
                    <td class="px-4 py-3 text-slate-600">{{ row.location }}</td>
                    <td class="tabular-metric px-4 py-3 text-right font-medium text-slate-800">
                      {{ row.tenureYears !== null ? row.tenureYears.toFixed(1) : '—' }}
                    </td>
                    <td class="px-4 py-3 text-slate-700" [class.font-semibold]="row.overtime === 'Yes'" [class.text-[#6336D6]]="row.overtime === 'Yes'">
                      {{ row.overtime === 'Unknown' ? '—' : row.overtime }}
                    </td>
                    <td class="tabular-metric px-4 py-3 text-right text-slate-700">
                      {{ row.jobSatisfaction !== null ? row.jobSatisfaction : '—' }}
                    </td>
                    <td class="tabular-metric px-4 py-3 text-right text-slate-700">
                      {{ row.performanceRating !== null ? row.performanceRating : '—' }}
                    </td>
                    <td
                      class="px-4 py-3 font-semibold"
                      [class.text-rose-700]="row.attrition === 'Yes'"
                      [class.text-emerald-700]="row.attrition === 'No'"
                    >
                      {{ row.attrition === 'Yes' ? 'Exited' : 'Active' }}
                    </td>
                    <td class="tabular-metric px-4 py-3 text-slate-600">
                      {{ row.exitDateRaw || '—' }}
                    </td>
                    <td class="px-5 py-3 text-slate-600">
                      @if (row.attrition === 'Yes') {
                        <span class="font-medium text-slate-900">{{ row.exitReason }}</span>
                        <span class="text-slate-400"> · {{ row.exitType }}</span>
                      } @else {
                        <span class="text-slate-400">—</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          }
        </div>

        <!-- Pagination Bar -->
        @if (searchedRecords().length > 0) {
          <div
            class="flex flex-col items-center justify-between gap-3 border-t border-slate-200/80 bg-[#F8FAFC] px-6 py-3.5 text-xs text-slate-600 sm:flex-row"
          >
            <span class="tabular-metric">
              Showing <strong class="font-semibold text-slate-900">{{ pageStart() }}–{{ pageEnd() }}</strong> of {{ searchedRecords().length.toLocaleString() }} records
            </span>
            <div class="flex items-center gap-2">
              <button
                type="button"
                (click)="prevPage()"
                [disabled]="safePage() <= 1"
                class="inline-flex items-center gap-1 rounded-lg border border-slate-300/90 bg-white px-3 py-1.5 font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <mat-icon class="!h-4 !w-4 !text-[16px]">chevron_left</mat-icon>
                <span>Previous</span>
              </button>
              <span class="tabular-metric px-2 font-semibold text-slate-800">
                Page {{ safePage() }} / {{ totalPages() }}
              </span>
              <button
                type="button"
                (click)="nextPage()"
                [disabled]="safePage() >= totalPages()"
                class="inline-flex items-center gap-1 rounded-lg border border-slate-300/90 bg-white px-3 py-1.5 font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <span>Next</span>
                <mat-icon class="!h-4 !w-4 !text-[16px]">chevron_right</mat-icon>
              </button>
            </div>
          </div>
        }
      } @else {
        <!-- Data Dictionary Reference Table -->
        <div class="overflow-x-auto">
          <table class="w-full min-w-[820px] border-collapse text-left text-xs">
            <thead>
              <tr class="border-b border-slate-200 bg-slate-50/90 text-slate-600">
                <th class="px-6 py-3.5 font-semibold">Column Name</th>
                <th class="px-5 py-3.5 font-semibold">Type & Requirement</th>
                <th class="px-5 py-3.5 font-semibold">Business Definition</th>
                <th class="px-5 py-3.5 font-semibold">Observed Values / Range</th>
                <th class="px-6 py-3.5 font-semibold">Missing Data Handling</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              @for (entry of store.dictionaryEntries(); track entry.column) {
                <tr class="transition-colors hover:bg-slate-50/80">
                  <td class="tabular-metric px-6 py-3.5 font-semibold text-[#1B2A59]">
                    {{ entry.column }}
                  </td>
                  <td class="px-5 py-3.5 text-slate-700">
                    <span class="font-medium text-slate-800">{{ entry.type }}</span>
                    <span class="text-slate-400"> · {{ entry.required ? 'Required' : 'Optional' }}</span>
                  </td>
                  <td class="px-5 py-3.5 leading-relaxed text-slate-700">
                    {{ entry.description }}
                  </td>
                  <td class="px-5 py-3.5 text-slate-600">{{ entry.valuesOrRange }}</td>
                  <td class="px-6 py-3.5 text-slate-500">{{ entry.missingHandling }}</td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>
  `,
})
export class DataExplorer {
  protected readonly store = inject(AttritionStore);

  readonly activeTab = signal<ExplorerTab>('records');
  readonly searchQuery = signal<string>('');
  readonly attritionFilter = signal<'All' | 'Yes' | 'No'>('All');
  readonly sortField = signal<SortField>('employeeId');
  readonly sortDir = signal<'asc' | 'desc'>('asc');
  readonly currentPage = signal<number>(1);
  readonly pageSize = 15;
  readonly isExportingExcel = signal<boolean>(false);

  readonly searchedRecords = computed<EmployeeRecord[]>(() => {
    const base = this.store.filteredRecords();
    const query = this.searchQuery().trim().toLowerCase();
    const status = this.attritionFilter();

    let rows = base;
    if (status !== 'All') {
      rows = rows.filter((r) => r.attrition === status);
    }
    if (query) {
      rows = rows.filter(
        (r) =>
          r.employeeId.toLowerCase().includes(query) ||
          r.department.toLowerCase().includes(query) ||
          r.jobLevel.toLowerCase().includes(query) ||
          r.location.toLowerCase().includes(query) ||
          r.exitReason.toLowerCase().includes(query) ||
          r.exitType.toLowerCase().includes(query),
      );
    }

    const field = this.sortField();
    const dir = this.sortDir() === 'asc' ? 1 : -1;

    return [...rows].sort((a, b) => {
      if (field === 'tenureYears') {
        const av = a.tenureYears ?? -1;
        const bv = b.tenureYears ?? -1;
        return (av - bv) * dir;
      }
      if (field === 'exitDate') {
        const av = a.exitDate ? a.exitDate.getTime() : 0;
        const bv = b.exitDate ? b.exitDate.getTime() : 0;
        return (av - bv) * dir;
      }
      const as = String(a[field] ?? '');
      const bs = String(b[field] ?? '');
      return as.localeCompare(bs) * dir;
    });
  });

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.searchedRecords().length / this.pageSize)),
  );

  readonly safePage = computed(() => Math.min(this.currentPage(), this.totalPages()));

  readonly pagedRecords = computed(() => {
    const page = this.safePage();
    const start = (page - 1) * this.pageSize;
    return this.searchedRecords().slice(start, start + this.pageSize);
  });

  readonly pageStart = computed(() => {
    if (this.searchedRecords().length === 0) return 0;
    return (this.safePage() - 1) * this.pageSize + 1;
  });

  readonly pageEnd = computed(() =>
    Math.min(this.safePage() * this.pageSize, this.searchedRecords().length),
  );

  sortIcon(field: SortField): string {
    if (this.sortField() !== field) return 'unfold_more';
    return this.sortDir() === 'asc' ? 'arrow_upward' : 'arrow_downward';
  }

  onSearchInput(event: Event): void {
    const val = (event.target as HTMLInputElement).value;
    this.searchQuery.set(val);
    this.currentPage.set(1);
  }

  setAttritionFilter(val: 'All' | 'Yes' | 'No'): void {
    this.attritionFilter.set(val);
    this.currentPage.set(1);
  }

  toggleSort(field: SortField): void {
    if (this.sortField() === field) {
      this.sortDir.update((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      this.sortField.set(field);
      this.sortDir.set('asc');
    }
    this.currentPage.set(1);
  }

  prevPage(): void {
    this.currentPage.set(Math.max(1, this.safePage() - 1));
  }

  nextPage(): void {
    this.currentPage.set(Math.min(this.totalPages(), this.safePage() + 1));
  }

  openDictionary(): void {
    this.activeTab.set('dictionary');
  }

  downloadCsv(): void {
    exportFilteredToCsv(this.store.filteredRecords(), this.store.filters());
  }

  downloadExcel(): void {
    if (this.isExportingExcel()) return;
    this.isExportingExcel.set(true);
    try {
      exportFilteredToExcel(
        this.store.filteredRecords(),
        this.store.dictionaryEntries(),
        this.store.filters(),
      );
    } finally {
      this.isExportingExcel.set(false);
    }
  }
}
