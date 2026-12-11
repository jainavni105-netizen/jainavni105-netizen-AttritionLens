import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  PLATFORM_ID,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { AnalyticsGrid } from './components/analytics-grid/analytics-grid';
import { DataExplorer } from './components/data-explorer/data-explorer';
import { StoryDesk } from './components/story-desk/story-desk';
import { UploadModal } from './components/upload-modal/upload-modal';
import { AttritionStore } from './services/attrition-store';
import {
  exportBusinessStoryToPdf,
  exportFilteredToCsv,
  exportFilteredToExcel,
} from './utils/export-utils';

type NavSection = 'overview' | 'analytics' | 'business-story' | 'data-explorer';

@Component({
  selector: 'app-root',
  imports: [MatIconModule, AnalyticsGrid, StoryDesk, DataExplorer, UploadModal],
  templateUrl: './app.html',
  styleUrl: './app.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly store = inject(AttritionStore);
  private readonly platformId = inject(PLATFORM_ID);
  private readonly destroyRef = inject(DestroyRef);

  readonly uploadModalOpen = signal<boolean>(false);
  readonly mobileMenuOpen = signal<boolean>(false);
  readonly isExportingExcel = signal<boolean>(false);
  readonly isExportingPdf = signal<boolean>(false);
  readonly exportError = signal<string | null>(null);
  readonly activeSection = signal<NavSection>('overview');

  private readonly dataExplorerRef = viewChild(DataExplorer);

  // Derived proportions for crisp KPI micro-bars (100% real data)
  readonly activeSharePct = computed(() => {
    const k = this.store.kpis();
    if (k.totalHeadcount === 0) return 0;
    return Math.round((k.activeHeadcount / k.totalHeadcount) * 1000) / 10;
  });

  readonly voluntarySharePct = computed(() => {
    const k = this.store.kpis();
    if (k.totalExits === 0) return 0;
    return Math.round((k.voluntaryExits / k.totalExits) * 1000) / 10;
  });

  readonly attritionMeterPct = computed(() => {
    // Visual gauge scaled smoothly to 0–50% range (clamped at 100%)
    const rate = this.store.kpis().attritionRate;
    return Math.min(100, Math.max(0, (rate / 50) * 100));
  });

  readonly baselineMarkerPct = computed(() => {
    const base = this.store.kpis().baselineAttritionRate;
    return Math.min(100, Math.max(0, (base / 50) * 100));
  });

  readonly tenureExitRatioPct = computed(() => {
    const k = this.store.kpis();
    if (k.avgTenureExits === null) return 0;
    const maxScale = Math.max(k.avgTenureExits, k.avgTenureActive ?? 0, 5);
    return Math.min(100, Math.round((k.avgTenureExits / maxScale) * 100));
  });

  readonly activeFilterCount = computed(() => {
    const f = this.store.filters();
    let count = 0;
    if (f.department !== 'All') count++;
    if (f.jobLevel !== 'All') count++;
    if (f.location !== 'All') count++;
    return count;
  });

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      const onScroll = () => {
        const ids: NavSection[] = ['overview', 'analytics', 'business-story', 'data-explorer'];
        let current: NavSection = 'overview';
        for (const id of ids) {
          const el = document.getElementById(id);
          if (el) {
            const rect = el.getBoundingClientRect();
            if (rect.top <= 140) {
              current = id;
            }
          }
        }
        this.activeSection.set(current);
      };

      window.addEventListener('scroll', onScroll, { passive: true });
      this.destroyRef.onDestroy(() => window.removeEventListener('scroll', onScroll));
    }
  }

  onDepartmentChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    this.store.setDepartment(val);
  }

  onJobLevelChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    this.store.setJobLevel(val);
  }

  onLocationChange(event: Event): void {
    const val = (event.target as HTMLSelectElement).value;
    this.store.setLocation(val);
  }

  jumpToDictionary(event: Event): void {
    event.preventDefault();
    this.mobileMenuOpen.set(false);
    this.dataExplorerRef()?.openDictionary();
    const el = document.getElementById('data-explorer');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  downloadCsv(): void {
    this.exportError.set(null);
    try {
      exportFilteredToCsv(this.store.filteredRecords(), this.store.filters());
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to export CSV file.';
      this.exportError.set(`CSV export failed: ${msg}`);
    }
  }

  downloadExcel(): void {
    if (this.isExportingExcel()) return;
    this.isExportingExcel.set(true);
    this.exportError.set(null);
    try {
      exportFilteredToExcel(
        this.store.filteredRecords(),
        this.store.dictionaryEntries(),
        this.store.filters(),
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to export Excel workbook.';
      this.exportError.set(`Excel export failed: ${msg}`);
    } finally {
      this.isExportingExcel.set(false);
    }
  }

  downloadStoryPdf(): void {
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
      const msg = err instanceof Error ? err.message : 'Unable to generate Story PDF.';
      this.exportError.set(`PDF export failed: ${msg}`);
    } finally {
      this.isExportingPdf.set(false);
    }
  }
}
