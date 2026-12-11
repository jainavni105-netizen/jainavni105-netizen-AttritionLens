import { isPlatformBrowser } from '@angular/common';
import { Injectable, PLATFORM_ID, computed, inject, signal } from '@angular/core';
import {
  BusinessStory,
  CategoryMetric,
  DataDictionaryEntry,
  DatasetValidationResult,
  EmployeeRecord,
  ExitReasonMetric,
  FilterOption,
  FilterState,
  KpiSummary,
  MonthlyExitPoint,
} from '../models/attrition';
import {
  computeCategoryBreakdown,
  computeExitReasons,
  computeKpis,
  computeMonthlyExits,
  computeVoluntarySplit,
  generateBusinessStory,
} from '../utils/analytics-engine';
import {
  DEFAULT_DATA_DICTIONARY,
  parseCsvText,
  parseUploadedFile,
  validateAndNormalizeRows,
} from '../utils/dataset-parser';

const DEFAULT_DATASET_PATH = '/assets/aistudio/Employee_Dataset_bc17f12e.csv';
const DEFAULT_DATASET_LABEL = 'HR_Attrition_Dataset.xlsx (Built-in · 1,200 records)';

const JOB_LEVEL_ORDER = ['L1 Entry', 'L2 Executive', 'L3 Manager', 'L4 Senior Manager'];
const RATING_ORDER = ['1', '2', '3', '4', '5'];

@Injectable({ providedIn: 'root' })
export class AttritionStore {
  private readonly platformId = inject(PLATFORM_ID);

  // Cache of built-in default dataset so restoring is instantaneous
  private builtInRecords: EmployeeRecord[] = [];

  // Core state signals
  readonly allRecords = signal<EmployeeRecord[]>([]);
  readonly datasetName = signal<string>(DEFAULT_DATASET_LABEL);
  readonly activeSheetName = signal<string>('Employee_Data');
  readonly isCustomDataset = signal<boolean>(false);
  readonly isLoading = signal<boolean>(true);
  readonly loadError = signal<string | null>(null);
  readonly uploadWarnings = signal<string[]>([]);
  readonly dictionaryEntries = signal<DataDictionaryEntry[]>(DEFAULT_DATA_DICTIONARY);

  // Active filters
  readonly filters = signal<FilterState>({
    department: 'All',
    jobLevel: 'All',
    location: 'All',
  });

  readonly hasActiveFilters = computed(() => {
    const f = this.filters();
    return f.department !== 'All' || f.jobLevel !== 'All' || f.location !== 'All';
  });

  // Available filter options with headcount computed from the full dataset
  readonly departmentOptions = computed<FilterOption[]>(() =>
    this.buildFilterOptions(this.allRecords(), (r) => r.department),
  );

  readonly jobLevelOptions = computed<FilterOption[]>(() =>
    this.buildFilterOptions(this.allRecords(), (r) => r.jobLevel, JOB_LEVEL_ORDER),
  );

  readonly locationOptions = computed<FilterOption[]>(() =>
    this.buildFilterOptions(this.allRecords(), (r) => r.location),
  );

  // Filtered employee records
  readonly filteredRecords = computed<EmployeeRecord[]>(() => {
    const rows = this.allRecords();
    const f = this.filters();
    if (f.department === 'All' && f.jobLevel === 'All' && f.location === 'All') {
      return rows;
    }
    return rows.filter((r) => {
      if (f.department !== 'All' && r.department !== f.department) return false;
      if (f.jobLevel !== 'All' && r.jobLevel !== f.jobLevel) return false;
      if (f.location !== 'All' && r.location !== f.location) return false;
      return true;
    });
  });

  // KPI metrics
  readonly kpis = computed<KpiSummary>(() =>
    computeKpis(this.filteredRecords(), this.allRecords()),
  );

  // Core and Deep-Dive Breakdowns
  readonly departmentMetrics = computed<CategoryMetric[]>(() =>
    computeCategoryBreakdown(this.filteredRecords(), (r) => r.department, 'rate-desc'),
  );

  readonly jobLevelMetrics = computed<CategoryMetric[]>(() =>
    computeCategoryBreakdown(
      this.filteredRecords(),
      (r) => r.jobLevel,
      'custom',
      JOB_LEVEL_ORDER,
    ),
  );

  readonly locationMetrics = computed<CategoryMetric[]>(() =>
    computeCategoryBreakdown(this.filteredRecords(), (r) => r.location, 'rate-desc'),
  );

  readonly overtimeMetrics = computed<CategoryMetric[]>(() =>
    computeCategoryBreakdown(
      this.filteredRecords(),
      (r) => (r.overtime === 'Unknown' ? null : r.overtime),
      'custom',
      ['Yes', 'No'],
    ),
  );

  readonly jobSatisfactionMetrics = computed<CategoryMetric[]>(() =>
    computeCategoryBreakdown(
      this.filteredRecords(),
      (r) =>
        r.jobSatisfaction !== null && r.jobSatisfaction >= 1 && r.jobSatisfaction <= 5
          ? String(Math.round(r.jobSatisfaction))
          : null,
      'custom',
      RATING_ORDER,
    ),
  );

  readonly workLifeBalanceMetrics = computed<CategoryMetric[]>(() =>
    computeCategoryBreakdown(
      this.filteredRecords(),
      (r) =>
        r.workLifeBalance !== null && r.workLifeBalance >= 1 && r.workLifeBalance <= 5
          ? String(Math.round(r.workLifeBalance))
          : null,
      'custom',
      RATING_ORDER,
    ),
  );

  readonly managerRatingMetrics = computed<CategoryMetric[]>(() =>
    computeCategoryBreakdown(
      this.filteredRecords(),
      (r) =>
        r.managerRating !== null && r.managerRating >= 1 && r.managerRating <= 5
          ? String(Math.round(r.managerRating))
          : null,
      'custom',
      RATING_ORDER,
    ),
  );

  readonly performanceMetrics = computed<CategoryMetric[]>(() =>
    computeCategoryBreakdown(
      this.filteredRecords(),
      (r) =>
        r.performanceRating !== null && r.performanceRating >= 1 && r.performanceRating <= 5
          ? String(Math.round(r.performanceRating))
          : null,
      'custom',
      RATING_ORDER,
    ),
  );

  readonly exitReasons = computed<ExitReasonMetric[]>(() =>
    computeExitReasons(this.filteredRecords()),
  );

  readonly monthlyExits = computed<MonthlyExitPoint[]>(() =>
    computeMonthlyExits(this.filteredRecords()),
  );

  readonly voluntarySplit = computed<CategoryMetric[]>(() =>
    computeVoluntarySplit(this.filteredRecords()),
  );

  // Dynamic Business Story Desk
  readonly businessStory = computed<BusinessStory>(() =>
    generateBusinessStory(this.filteredRecords(), this.filters(), this.kpis(), {
      departments: this.departmentMetrics(),
      jobLevels: this.jobLevelMetrics(),
      locations: this.locationMetrics(),
      overtime: this.overtimeMetrics(),
      satisfaction: this.jobSatisfactionMetrics(),
      workLifeBalance: this.workLifeBalanceMetrics(),
      managerRating: this.managerRatingMetrics(),
      performance: this.performanceMetrics(),
      exitReasons: this.exitReasons(),
      monthlyExits: this.monthlyExits(),
    }),
  );

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      void this.loadDefaultDataset();
    }
  }

  async loadDefaultDataset(): Promise<void> {
    this.isLoading.set(true);
    this.loadError.set(null);

    try {
      const response = await fetch(DEFAULT_DATASET_PATH);
      if (!response.ok) {
        throw new Error(`Failed to load built-in dataset (HTTP ${response.status}).`);
      }
      const csvText = await response.text();
      const rawRows = parseCsvText(csvText);
      const result = validateAndNormalizeRows(rawRows, 'Employee_Data');
      if (!result.ok) {
        throw new Error(result.errors.join(' '));
      }

      this.builtInRecords = result.records;
      this.allRecords.set(result.records);
      this.datasetName.set(DEFAULT_DATASET_LABEL);
      this.activeSheetName.set('Employee_Data');
      this.isCustomDataset.set(false);
      this.uploadWarnings.set(result.warnings);
      this.dictionaryEntries.set(DEFAULT_DATA_DICTIONARY);
      this.resetFilters();
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to load the built-in HR dataset.';
      this.loadError.set(message);
    } finally {
      this.isLoading.set(false);
    }
  }

  async uploadDataset(file: File): Promise<DatasetValidationResult> {
    const result = await parseUploadedFile(file);
    if (result.ok) {
      this.allRecords.set(result.records);
      this.datasetName.set(`${file.name} (${result.records.length.toLocaleString()} records)`);
      this.activeSheetName.set(result.sheetName);
      this.isCustomDataset.set(true);
      this.uploadWarnings.set(result.warnings);
      this.dictionaryEntries.set(result.customDictionary ?? DEFAULT_DATA_DICTIONARY);
      this.resetFilters();
    }
    return result;
  }

  restoreDefaultDataset(): void {
    if (this.builtInRecords.length > 0) {
      this.allRecords.set(this.builtInRecords);
      this.datasetName.set(DEFAULT_DATASET_LABEL);
      this.activeSheetName.set('Employee_Data');
      this.isCustomDataset.set(false);
      this.uploadWarnings.set([]);
      this.dictionaryEntries.set(DEFAULT_DATA_DICTIONARY);
      this.resetFilters();
    } else {
      void this.loadDefaultDataset();
    }
  }

  setDepartment(value: string): void {
    this.filters.update((prev) => ({ ...prev, department: value }));
  }

  setJobLevel(value: string): void {
    this.filters.update((prev) => ({ ...prev, jobLevel: value }));
  }

  setLocation(value: string): void {
    this.filters.update((prev) => ({ ...prev, location: value }));
  }

  resetFilters(): void {
    this.filters.set({
      department: 'All',
      jobLevel: 'All',
      location: 'All',
    });
  }

  private buildFilterOptions(
    records: EmployeeRecord[],
    selector: (r: EmployeeRecord) => string,
    preferredOrder?: string[],
  ): FilterOption[] {
    const counts = new Map<string, number>();
    for (const r of records) {
      const v = selector(r);
      if (!v) continue;
      counts.set(v, (counts.get(v) ?? 0) + 1);
    }

    const items: FilterOption[] = Array.from(counts.entries()).map(([value, count]) => ({
      value,
      label: value,
      count,
    }));

    if (preferredOrder) {
      items.sort((a, b) => {
        const ia = preferredOrder.indexOf(a.value);
        const ib = preferredOrder.indexOf(b.value);
        const va = ia === -1 ? 999 : ia;
        const vb = ib === -1 ? 999 : ib;
        return va - vb || a.label.localeCompare(b.label);
      });
    } else {
      items.sort((a, b) => a.label.localeCompare(b.label));
    }

    return items;
  }
}
