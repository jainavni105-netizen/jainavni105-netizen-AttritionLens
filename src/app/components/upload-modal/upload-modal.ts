import { ChangeDetectionStrategy, Component, inject, output, signal } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { AttritionStore } from '../../services/attrition-store';
import { REQUIRED_COLUMNS } from '../../utils/dataset-parser';

@Component({
  selector: 'app-upload-modal',
  imports: [MatIconModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'dismissed.emit()',
  },
  template: `
    <div
      class="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-modal-title"
    >
      <button
        type="button"
        (click)="dismissed.emit()"
        aria-label="Close upload dialog"
        class="fixed inset-0 bg-[#0B132B]/55 backdrop-blur-[3px]"
      ></button>

      <div
        class="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xl"
      >
        <!-- Header -->
        <div class="flex items-start justify-between border-b border-slate-200/80 px-6 py-5">
          <div>
            <p class="text-[11px] font-semibold text-[#6336D6]">SheetJS Workbook & CSV Importer</p>
            <h2 id="upload-modal-title" class="mt-0.5 text-lg font-bold tracking-tight text-slate-900">
              Upload Employee Dataset
            </h2>
            <p class="mt-1 text-xs text-slate-500">
              Supports Excel (.xlsx, .xls) and CSV files. Automatically reads the Employee_Data sheet when present.
            </p>
          </div>
          <button
            type="button"
            (click)="dismissed.emit()"
            class="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close upload dialog"
          >
            <mat-icon class="!h-5 !w-5 !text-[20px]">close</mat-icon>
          </button>
        </div>

        <!-- Body -->
        <div class="space-y-4 px-6 py-5">
          <!-- Dropzone -->
          <div
            class="flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-9 text-center transition-colors"
            [class.border-[#6336D6]]="isDragging()"
            [class.bg-violet-50/50]="isDragging()"
            [class.border-slate-300]="!isDragging()"
            [class.bg-[#F8FAFC]]="!isDragging()"
            (dragover)="onDragOver($event)"
            (dragleave)="onDragLeave($event)"
            (drop)="onDrop($event)"
          >
            <div class="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-white text-[#1B2A59] shadow-xs ring-1 ring-slate-200/80">
              <mat-icon class="!h-6 !w-6 !text-[24px]">upload_file</mat-icon>
            </div>
            <p class="text-sm font-semibold text-slate-900">
              Drop an Excel (.xlsx) or CSV file here
            </p>
            <p class="mt-1 max-w-sm text-xs leading-relaxed text-slate-500">
              Processed locally in your browser via SheetJS. Employee records never leave your device.
            </p>
            <label
              class="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#132043] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#1B2A59]"
            >
              <mat-icon class="!h-4 !w-4 !text-[16px]">folder_open</mat-icon>
              <span>{{ isProcessing() ? 'Validating file...' : 'Choose File' }}</span>
              <input
                type="file"
                class="sr-only"
                accept=".xlsx,.xls,.csv"
                [disabled]="isProcessing()"
                (change)="onFileSelected($event)"
              />
            </label>
          </div>

          <!-- Validation Errors -->
          @if (errorMessages().length > 0) {
            <div
              class="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-xs text-rose-800"
              role="alert"
            >
              <div class="flex items-start gap-2.5">
                <mat-icon class="!h-4 !w-4 !text-[16px] shrink-0 text-rose-700">error_outline</mat-icon>
                <div class="space-y-1">
                  <p class="font-semibold">Unable to load dataset</p>
                  @for (err of errorMessages(); track $index) {
                    <p>{{ err }}</p>
                  }
                </div>
              </div>
            </div>
          }

          <!-- Success Notice -->
          @if (successMessage()) {
            <div
              class="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-xs text-emerald-900"
              role="status"
            >
              <div class="flex items-start gap-2.5">
                <mat-icon class="!h-4 !w-4 !text-[16px] shrink-0 text-emerald-700">check_circle</mat-icon>
                <div class="space-y-1">
                  <p class="font-semibold">{{ successMessage() }}</p>
                  @for (warn of warningMessages(); track $index) {
                    <p class="text-amber-800">{{ warn }}</p>
                  }
                </div>
              </div>
            </div>
          }

          <!-- Required Columns Guide -->
          <div class="rounded-xl border border-slate-200/80 bg-[#F8FAFC] px-4 py-3.5">
            <p class="text-xs font-semibold text-slate-800">Required Columns</p>
            <p class="tabular-metric mt-1 text-xs leading-relaxed text-[#1B2A59]">
              {{ requiredColsList }}
            </p>
            <p class="mt-1.5 text-[11px] leading-relaxed text-slate-500">
              Optional columns (Exit_Date, Exit_Type, Exit_Reason, Overtime, Job_Satisfaction, Work_Life_Balance, Manager_Rating, Performance_Rating) automatically populate deep-dive charts.
            </p>
          </div>
        </div>

        <!-- Footer -->
        <div
          class="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 bg-[#F8FAFC] px-6 py-4"
        >
          @if (store.isCustomDataset()) {
            <button
              type="button"
              (click)="restoreDefault()"
              class="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6336D6] hover:text-[#4C1D95]"
            >
              <mat-icon class="!h-4 !w-4 !text-[16px]">restart_alt</mat-icon>
              <span>Restore Built-in Dataset (1,200 records)</span>
            </button>
          } @else {
            <span class="text-xs text-slate-500">
              Currently active: Built-in HR_Attrition_Dataset
            </span>
          }

          <button
            type="button"
            (click)="dismissed.emit()"
            class="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  `,
})
export class UploadModal {
  protected readonly store = inject(AttritionStore);
  readonly dismissed = output<void>();

  readonly isDragging = signal(false);
  readonly isProcessing = signal(false);
  readonly errorMessages = signal<string[]>([]);
  readonly warningMessages = signal<string[]>([]);
  readonly successMessage = signal<string | null>(null);

  readonly requiredColsList = REQUIRED_COLUMNS.join(' · ');

  onDragOver(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(true);
  }

  onDragLeave(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
  }

  onDrop(event: DragEvent): void {
    event.preventDefault();
    this.isDragging.set(false);
    const file = event.dataTransfer?.files?.[0];
    if (file) {
      void this.handleFile(file);
    }
  }

  onFileSelected(event: Event): void {
    const inputEl = event.target as HTMLInputElement;
    const file = inputEl.files?.[0];
    if (file) {
      void this.handleFile(file);
      inputEl.value = '';
    }
  }

  restoreDefault(): void {
    this.store.restoreDefaultDataset();
    this.errorMessages.set([]);
    this.warningMessages.set([]);
    this.successMessage.set('Restored built-in HR_Attrition_Dataset (1,200 employee records).');
  }

  private async handleFile(file: File): Promise<void> {
    this.isProcessing.set(true);
    this.errorMessages.set([]);
    this.warningMessages.set([]);
    this.successMessage.set(null);

    try {
      const result = await this.store.uploadDataset(file);
      if (!result.ok) {
        this.errorMessages.set(result.errors);
      } else {
        this.warningMessages.set(result.warnings);
        this.successMessage.set(
          `Loaded ${result.records.length.toLocaleString()} employee records from "${file.name}" (Sheet: ${result.sheetName}). Dashboard updated.`,
        );
      }
    } finally {
      this.isProcessing.set(false);
    }
  }
}
