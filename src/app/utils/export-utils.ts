import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import {
  BusinessStory,
  CategoryMetric,
  DataDictionaryEntry,
  EmployeeRecord,
  ExitReasonMetric,
  FilterState,
  KpiSummary,
} from '../models/attrition';

function recordToExportRow(r: EmployeeRecord): Record<string, string | number> {
  return {
    Employee_ID: r.employeeId,
    Department: r.department,
    Job_Level: r.jobLevel,
    Location: r.location,
    Gender: r.gender,
    Age: r.age ?? '',
    Tenure_Years: r.tenureYears ?? '',
    Annual_CTC_Lakh: r.annualCtcLakh ?? '',
    Work_Mode: r.workMode,
    Commute_Minutes: r.commuteMinutes ?? '',
    Overtime: r.overtime === 'Unknown' ? '' : r.overtime,
    Job_Satisfaction: r.jobSatisfaction ?? '',
    Work_Life_Balance: r.workLifeBalance ?? '',
    Manager_Rating: r.managerRating ?? '',
    Performance_Rating: r.performanceRating ?? '',
    Years_Since_Promotion: r.yearsSincePromotion ?? '',
    Training_Hours: r.trainingHours ?? '',
    Attrition: r.attrition,
    Exit_Date: r.exitDateRaw,
    Exit_Type: r.exitType,
    Exit_Reason: r.exitReason,
  };
}

function escapeCsvCell(value: string | number): string {
  const s = String(value ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes('\r')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/**
 * Normalizes Unicode punctuation/math glyphs to clean WinAnsi-safe ASCII
 * so jsPDF standard Helvetica never renders garbled characters.
 */
function sanitizePdfText(text: string): string {
  return text
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u00b7/g, ' | ')
    .replace(/\u2265/g, '>=')
    .replace(/\u2264/g, '<=')
    .replace(/\u00f7/g, '/')
    .replace(/\u00d7/g, 'x')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201c\u201d]/g, '"')
    .replace(/\u2026/g, '...');
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  setTimeout(() => URL.revokeObjectURL(url), 15000);
}

export function buildExportSlug(filters: FilterState): string {
  const parts = [
    filters.department !== 'All' ? filters.department : null,
    filters.jobLevel !== 'All' ? filters.jobLevel : null,
    filters.location !== 'All' ? filters.location : null,
  ]
    .filter((v): v is string => Boolean(v))
    .map((v) => v.toLowerCase().replace(/[^a-z0-9]+/g, '-'));
  return parts.length > 0 ? parts.join('_') : 'all-employees';
}

export function buildFilteredCsvContent(records: EmployeeRecord[]): string {
  const rows = records.map(recordToExportRow);
  const headers =
    rows.length > 0
      ? Object.keys(rows[0])
      : [
          'Employee_ID',
          'Department',
          'Job_Level',
          'Location',
          'Tenure_Years',
          'Attrition',
          'Exit_Date',
          'Exit_Type',
          'Exit_Reason',
        ];

  const lines = [
    headers.join(','),
    ...rows.map((row) => headers.map((h) => escapeCsvCell(row[h] ?? '')).join(',')),
  ];

  return '\uFEFF' + lines.join('\r\n');
}

export function exportFilteredToCsv(
  records: EmployeeRecord[],
  filters: FilterState,
): void {
  const csvContent = buildFilteredCsvContent(records);
  const blob = new Blob([csvContent], {
    type: 'text/csv;charset=utf-8;',
  });
  triggerDownload(blob, `AttritionLens_${buildExportSlug(filters)}.csv`);
}

export function buildFilteredExcelBytes(
  records: EmployeeRecord[],
  dictionary: DataDictionaryEntry[],
): Uint8Array {
  const workbook = XLSX.utils.book_new();

  const employeeRows = records.map(recordToExportRow);
  const empSheet =
    employeeRows.length > 0
      ? XLSX.utils.json_to_sheet(employeeRows)
      : XLSX.utils.aoa_to_sheet([
          [
            'Employee_ID',
            'Department',
            'Job_Level',
            'Location',
            'Gender',
            'Age',
            'Tenure_Years',
            'Annual_CTC_Lakh',
            'Work_Mode',
            'Commute_Minutes',
            'Overtime',
            'Job_Satisfaction',
            'Work_Life_Balance',
            'Manager_Rating',
            'Performance_Rating',
            'Years_Since_Promotion',
            'Training_Hours',
            'Attrition',
            'Exit_Date',
            'Exit_Type',
            'Exit_Reason',
          ],
        ]);
  empSheet['!cols'] = [
    { wch: 13 },
    { wch: 18 },
    { wch: 18 },
    { wch: 13 },
    { wch: 9 },
    { wch: 6 },
    { wch: 13 },
    { wch: 16 },
    { wch: 11 },
    { wch: 16 },
    { wch: 10 },
    { wch: 16 },
    { wch: 18 },
    { wch: 15 },
    { wch: 18 },
    { wch: 21 },
    { wch: 15 },
    { wch: 10 },
    { wch: 13 },
    { wch: 13 },
    { wch: 28 },
  ];
  XLSX.utils.book_append_sheet(workbook, empSheet, 'Employee_Data');

  const dictRows = dictionary.map((d) => ({
    Column: d.column,
    Type: d.type,
    Required: d.required ? 'Yes' : 'Optional',
    Description: d.description,
    Values_Or_Range: d.valuesOrRange,
    Missing_Data_Handling: d.missingHandling,
  }));
  const dictSheet = XLSX.utils.json_to_sheet(dictRows);
  dictSheet['!cols'] = [
    { wch: 24 },
    { wch: 26 },
    { wch: 10 },
    { wch: 52 },
    { wch: 36 },
    { wch: 44 },
  ];
  XLSX.utils.book_append_sheet(workbook, dictSheet, 'Data_Dictionary');

  const out = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' }) as ArrayBuffer | Uint8Array;
  return out instanceof Uint8Array ? out : new Uint8Array(out);
}

export function exportFilteredToExcel(
  records: EmployeeRecord[],
  dictionary: DataDictionaryEntry[],
  filters: FilterState,
): void {
  const bytes = buildFilteredExcelBytes(records, dictionary);
  const blob = new Blob([bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerDownload(blob, `AttritionLens_${buildExportSlug(filters)}.xlsx`);
}

export function buildBusinessStoryPdfDocument(
  story: BusinessStory,
  kpis: KpiSummary,
  datasetName: string,
  deptMetrics: CategoryMetric[],
  exitReasons: ExitReasonMetric[],
): jsPDF {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 42;
  const contentWidth = pageWidth - margin * 2;
  let y = 0;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 48;
    }
  };

  // Top Executive Banner (Deep Navy)
  doc.setFillColor(19, 32, 67); // #132043
  doc.rect(0, 0, pageWidth, 94, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('AttritionLens - HR Attrition Story Desk', margin, 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.8);
  doc.setTextColor(203, 213, 225);
  doc.text(sanitizePdfText(`Your Business Story  |  Dataset: ${datasetName}`), margin, 57);
  doc.text(sanitizePdfText(`Active Scope: ${story.scopeLabel}`), margin, 74);

  y = 114;

  // KPI Strip (4 cards)
  const boxGap = 10;
  const boxWidth = (contentWidth - boxGap * 3) / 4;
  const boxHeight = 62;
  const kpiCards = [
    {
      label: 'Total Headcount',
      value: kpis.totalHeadcount.toLocaleString(),
      sub: `${kpis.activeHeadcount.toLocaleString()} retained`,
    },
    {
      label: 'Total Employee Exits',
      value: kpis.totalExits.toLocaleString(),
      sub: `${kpis.voluntaryExits} vol / ${kpis.involuntaryExits} invol`,
    },
    {
      label: 'Overall Attrition Rate',
      value: `${kpis.attritionRate.toFixed(2)}%`,
      sub: story.isFiltered ? `Org avg ${kpis.baselineAttritionRate.toFixed(2)}%` : 'Full workforce',
    },
    {
      label: 'Avg Tenure of Exits',
      value: kpis.avgTenureExits !== null ? `${kpis.avgTenureExits.toFixed(2)} yrs` : 'N/A',
      sub:
        kpis.avgTenureActive !== null
          ? `Retained ${kpis.avgTenureActive.toFixed(2)} yrs`
          : 'Exited cohort',
    },
  ];

  kpiCards.forEach((card, idx) => {
    const x = margin + idx * (boxWidth + boxGap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, y, boxWidth, boxHeight, 4, 4, 'FD');

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(100, 116, 139);
    doc.text(card.label, x + 9, y + 17);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13.5);
    doc.setTextColor(19, 32, 67);
    doc.text(card.value, x + 9, y + 36);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(100, 116, 139);
    doc.text(sanitizePdfText(card.sub), x + 9, y + 51);
  });

  y += boxHeight + 24;

  const addSectionHeader = (num: string, title: string, subtitle: string) => {
    ensureSpace(44);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(99, 54, 214); // #6336D6
    doc.text(`${num}  ${title}`, margin, y);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.2);
    doc.setTextColor(100, 116, 139);
    doc.text(sanitizePdfText(subtitle), margin, y + 14);

    doc.setDrawColor(226, 232, 240);
    doc.line(margin, y + 21, pageWidth - margin, y + 21);
    y += 34;
  };

  // SECTION 1: CONTEXT
  addSectionHeader('01.', 'CONTEXT', 'What is happening in the active workforce?');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.2);
  doc.setTextColor(15, 23, 42);
  const leadLines = doc.splitTextToSize(sanitizePdfText(story.contextLead), contentWidth) as string[];
  ensureSpace(leadLines.length * 14 + 8);
  doc.text(leadLines, margin, y);
  y += leadLines.length * 14 + 8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  for (const para of story.contextDetails) {
    const lines = doc.splitTextToSize(`-  ${sanitizePdfText(para)}`, contentWidth) as string[];
    ensureSpace(lines.length * 13.5 + 6);
    doc.text(lines, margin, y);
    y += lines.length * 13.5 + 6;
  }

  y += 10;

  // SECTION 2: INSIGHT
  addSectionHeader('02.', 'INSIGHT', 'What does the data tell us? (Observed associations, not proven causes)');

  for (const insight of story.insights) {
    const headlineLines = doc.splitTextToSize(
      sanitizePdfText(`${insight.category}: ${insight.headline}`),
      contentWidth,
    ) as string[];
    const detailLines = doc.splitTextToSize(
      sanitizePdfText(insight.detail),
      contentWidth - 10,
    ) as string[];
    ensureSpace(headlineLines.length * 13 + detailLines.length * 12.5 + 14);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.8);
    doc.setTextColor(19, 32, 67);
    doc.text(headlineLines, margin, y);
    y += headlineLines.length * 13 + 2;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.3);
    doc.setTextColor(51, 65, 85);
    doc.text(detailLines, margin + 8, y);
    y += detailLines.length * 12.5 + 10;
  }

  // Supporting Tables
  if (deptMetrics.length > 0) {
    ensureSpace(70);
    y += 4;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text('Department Attrition Breakdown (Active Scope)', margin, y);
    y += 14;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(51, 65, 85);
    for (const d of deptMetrics) {
      ensureSpace(15);
      doc.text(
        sanitizePdfText(
          `${d.label}: ${d.rate.toFixed(2)}% attrition (${d.exits} exited, ${d.retained} retained, ${d.total} total)`,
        ),
        margin + 8,
        y,
      );
      y += 13;
    }
    y += 8;
  }

  if (exitReasons.length > 0) {
    ensureSpace(65);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text('Documented Exit Reasons (Active Scope)', margin, y);
    y += 14;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(51, 65, 85);
    for (const r of exitReasons) {
      ensureSpace(15);
      doc.text(
        sanitizePdfText(`${r.reason}: ${r.count} exits (${r.sharePct.toFixed(1)}%)`),
        margin + 8,
        y,
      );
      y += 13;
    }
    y += 12;
  }

  // SECTION 3: RECOMMENDED ACTION
  addSectionHeader(
    '03.',
    'RECOMMENDED ACTION',
    'Three practical HR recommendations with measurable success metrics',
  );

  for (const act of story.actions) {
    const titleLines = doc.splitTextToSize(
      sanitizePdfText(`${act.priority} - ${act.title}`),
      contentWidth - 20,
    ) as string[];
    const targetLines = doc.splitTextToSize(
      sanitizePdfText(`Target Cohort: ${act.targetGroup}`),
      contentWidth - 20,
    ) as string[];
    const evLines = doc.splitTextToSize(
      sanitizePdfText(`Supporting Evidence: ${act.evidence}`),
      contentWidth - 20,
    ) as string[];
    const planLines = doc.splitTextToSize(
      sanitizePdfText(`Action Plan: ${act.plan}`),
      contentWidth - 20,
    ) as string[];
    const metricLines = doc.splitTextToSize(
      sanitizePdfText(`Measurable Success Metric: ${act.successMetric}`),
      contentWidth - 20,
    ) as string[];

    const cardHeight =
      titleLines.length * 14 +
      targetLines.length * 12 +
      evLines.length * 12 +
      planLines.length * 12.5 +
      metricLines.length * 12.5 +
      36;

    ensureSpace(cardHeight + 12);

    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(margin, y, contentWidth, cardHeight, 4, 4, 'FD');

    let cy = y + 16;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(19, 32, 67);
    doc.text(titleLines, margin + 10, cy);
    cy += titleLines.length * 14 + 2;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.6);
    doc.setTextColor(99, 54, 214);
    doc.text(targetLines, margin + 10, cy);
    cy += targetLines.length * 12 + 3;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.7);
    doc.setTextColor(71, 85, 105);
    doc.text(evLines, margin + 10, cy);
    cy += evLines.length * 12 + 3;

    doc.setTextColor(15, 23, 42);
    doc.text(planLines, margin + 10, cy);
    cy += planLines.length * 12.5 + 4;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.6);
    doc.setTextColor(15, 118, 110); // Deep teal for measurable outcome
    doc.text(metricLines, margin + 10, cy);

    y += cardHeight + 10;
  }

  // SECTION 4: SUCCESS METRICS
  if (story.successMetrics.length > 0) {
    y += 6;
    addSectionHeader(
      '04.',
      'SUCCESS METRICS',
      'Measurable indicators HR should track against active filtered baselines',
    );

    for (const metric of story.successMetrics) {
      const headerLine = sanitizePdfText(
        `${metric.label}: ${metric.currentValue}  (${metric.cadence})`,
      );
      const benchLines = doc.splitTextToSize(
        sanitizePdfText(`Current Baseline: ${metric.benchmark}`),
        contentWidth - 18,
      ) as string[];
      const targetLines = doc.splitTextToSize(
        sanitizePdfText(`Target: ${metric.target}`),
        contentWidth - 18,
      ) as string[];

      const boxH = 16 + benchLines.length * 12 + targetLines.length * 12 + 18;
      ensureSpace(boxH + 8);

      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(margin, y, contentWidth, boxH, 4, 4, 'FD');

      let my = y + 15;
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.6);
      doc.setTextColor(19, 32, 67);
      doc.text(headerLine, margin + 10, my);
      my += 14;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.6);
      doc.setTextColor(71, 85, 105);
      doc.text(benchLines, margin + 10, my);
      my += benchLines.length * 12 + 2;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.6);
      doc.setTextColor(99, 54, 214);
      doc.text(targetLines, margin + 10, my);

      y += boxH + 8;
    }
  }

  // Methodology & Ethics Footer Note
  ensureSpace(52);
  y += 6;
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  y += 14;
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.2);
  doc.setTextColor(100, 116, 139);
  const noteLines = doc.splitTextToSize(sanitizePdfText(story.methodologyNote), contentWidth) as string[];
  doc.text(noteLines, margin, y);

  return doc;
}

export function exportBusinessStoryToPdf(
  story: BusinessStory,
  kpis: KpiSummary,
  filters: FilterState,
  datasetName: string,
  deptMetrics: CategoryMetric[],
  exitReasons: ExitReasonMetric[],
): void {
  const doc = buildBusinessStoryPdfDocument(story, kpis, datasetName, deptMetrics, exitReasons);
  const pdfBlob = doc.output('blob');
  triggerDownload(pdfBlob, `AttritionLens_Business_Story_${buildExportSlug(filters)}.pdf`);
}
