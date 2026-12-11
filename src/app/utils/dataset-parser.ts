import * as XLSX from 'xlsx';
import {
  DataDictionaryEntry,
  DatasetValidationResult,
  EmployeeRecord,
} from '../models/attrition';

export const REQUIRED_COLUMNS = [
  'Employee_ID',
  'Department',
  'Job_Level',
  'Location',
  'Tenure_Years',
  'Attrition',
] as const;

export const EXPECTED_COLUMNS = [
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
] as const;

export const DEFAULT_DATA_DICTIONARY: DataDictionaryEntry[] = [
  {
    column: 'Employee_ID',
    type: 'Text (Identifier)',
    required: true,
    description: 'Unique employee reference code for each workforce record.',
    valuesOrRange: 'EMP0001 – EMP1200',
    missingHandling: 'Required; rows missing an ID are assigned a sequential row key if valid.',
  },
  {
    column: 'Department',
    type: 'Categorical',
    required: true,
    description: 'Primary business function or division to which the employee belongs.',
    valuesOrRange: 'Customer Support, Finance, HR, Marketing, Operations, Sales, Technology',
    missingHandling: 'Blank values are labeled "Unspecified" so no records are silently dropped.',
  },
  {
    column: 'Job_Level',
    type: 'Ordinal Category',
    required: true,
    description: 'Career band / seniority tier within the organizational hierarchy.',
    valuesOrRange: 'L1 Entry, L2 Executive, L3 Manager, L4 Senior Manager',
    missingHandling: 'Blank values are labeled "Unspecified".',
  },
  {
    column: 'Location',
    type: 'Categorical',
    required: true,
    description: 'Primary office city or regional hub assigned to the employee.',
    valuesOrRange: 'Bengaluru, Gurugram, Hyderabad, Noida, Pune',
    missingHandling: 'Blank values are labeled "Unspecified".',
  },
  {
    column: 'Gender',
    type: 'Demographic (Excluded from Risk Actions)',
    required: false,
    description: 'Recorded demographic field retained for completeness only; never used to evaluate employees or target retention actions.',
    valuesOrRange: 'Female, Male',
    missingHandling: 'Optional; displayed as "—" in explorer when blank.',
  },
  {
    column: 'Age',
    type: 'Numeric (Years)',
    required: false,
    description: 'Employee age in years; excluded from risk scoring and individual recommendations.',
    valuesOrRange: '21 – 49 years',
    missingHandling: 'Optional; non-numeric or blank values stored as null.',
  },
  {
    column: 'Tenure_Years',
    type: 'Numeric (Years)',
    required: true,
    description: 'Total length of service at the organization in years.',
    valuesOrRange: '0.2 – 15.8 years',
    missingHandling: 'Missing tenure values are excluded from average tenure denominator with count disclosed.',
  },
  {
    column: 'Annual_CTC_Lakh',
    type: 'Numeric (INR Lakh)',
    required: false,
    description: 'Annual Cost-to-Company compensation expressed in INR Lakhs.',
    valuesOrRange: '2.49 – 42.51 Lakh',
    missingHandling: 'Optional; blank values excluded from compensation averages.',
  },
  {
    column: 'Work_Mode',
    type: 'Categorical',
    required: false,
    description: 'Primary working arrangement for the role.',
    valuesOrRange: 'Office, Hybrid, Remote',
    missingHandling: 'Optional; blank values grouped as "Unspecified".',
  },
  {
    column: 'Commute_Minutes',
    type: 'Numeric (Minutes)',
    required: false,
    description: 'Typical one-way commute time in minutes (0 for Remote roles).',
    valuesOrRange: '0 – 120 minutes',
    missingHandling: 'Optional; blank values stored as null.',
  },
  {
    column: 'Overtime',
    type: 'Binary (Yes / No)',
    required: false,
    description: 'Indicates whether the employee regularly works overtime hours.',
    valuesOrRange: 'Yes, No',
    missingHandling: 'Blank values grouped as "Unknown" and excluded from Yes vs. No differential.',
  },
  {
    column: 'Job_Satisfaction',
    type: 'Ordinal Rating (1–5)',
    required: false,
    description: 'Self-reported job satisfaction score where 1 is lowest and 5 is highest.',
    valuesOrRange: '1 (Very Low) to 5 (Very High)',
    missingHandling: 'Out-of-range or blank values excluded from rating chart.',
  },
  {
    column: 'Work_Life_Balance',
    type: 'Ordinal Rating (1–5)',
    required: false,
    description: 'Self-reported work-life balance score where 1 is lowest and 5 is highest.',
    valuesOrRange: '1 (Poor) to 5 (Excellent)',
    missingHandling: 'Optional; blank values excluded from work-life balance averages.',
  },
  {
    column: 'Manager_Rating',
    type: 'Ordinal Rating (1–5)',
    required: false,
    description: 'Employee rating of direct manager effectiveness and support.',
    valuesOrRange: '1 (Low) to 5 (High)',
    missingHandling: 'Optional; blank values excluded from manager effectiveness analysis.',
  },
  {
    column: 'Performance_Rating',
    type: 'Ordinal Rating (1–5)',
    required: false,
    description: 'Most recent formal performance appraisal rating.',
    valuesOrRange: '1 (Needs Improvement) to 5 (Exceptional)',
    missingHandling: 'Optional; blank values excluded from performance breakdown.',
  },
  {
    column: 'Years_Since_Promotion',
    type: 'Numeric (Years)',
    required: false,
    description: 'Elapsed years since the employee last received a level promotion.',
    valuesOrRange: '0 – 10.2 years',
    missingHandling: 'Optional; blank values stored as null.',
  },
  {
    column: 'Training_Hours',
    type: 'Numeric (Hours)',
    required: false,
    description: 'Completed learning and development training hours over the past year.',
    valuesOrRange: '0 – 80 hours',
    missingHandling: 'Optional; blank values stored as null.',
  },
  {
    column: 'Attrition',
    type: 'Binary (Yes / No)',
    required: true,
    description: 'Exit flag indicating whether the employee left the organization.',
    valuesOrRange: 'Yes (Exited), No (Active)',
    missingHandling: 'Required; accepts Yes/No, True/False, 1/0. Rows with invalid values are skipped with warning.',
  },
  {
    column: 'Exit_Date',
    type: 'Date (DD-MMM-YYYY)',
    required: false,
    description: 'Recorded separation date for employees with Attrition = Yes.',
    valuesOrRange: 'Apr 2025 – Mar 2026 (blank for active employees)',
    missingHandling: 'Supports DD-MMM-YYYY, ISO YYYY-MM-DD, and Excel serial dates; missing dates excluded from time trend.',
  },
  {
    column: 'Exit_Type',
    type: 'Categorical',
    required: false,
    description: 'Classification of separation as employee-initiated or company-initiated.',
    valuesOrRange: 'Voluntary, Involuntary (blank for active employees)',
    missingHandling: 'Exits without Exit_Type are grouped as "Unspecified" in exit type splits.',
  },
  {
    column: 'Exit_Reason',
    type: 'Categorical',
    required: false,
    description: 'Primary documented reason captured during exit review or separation.',
    valuesOrRange: 'Better pay, Manager relationship, Work-life balance, Career growth, Performance / restructuring, Higher studies, Relocation',
    missingHandling: 'Exits missing Exit_Reason are grouped as "Not Specified" in the exit reason donut chart.',
  },
];

const MONTH_MAP: Record<string, number> = {
  jan: 0,
  feb: 1,
  mar: 2,
  apr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  aug: 7,
  sep: 8,
  sept: 8,
  oct: 9,
  nov: 10,
  dec: 11,
};

function normalizeHeaderKey(header: string): string {
  return header
    .replace(/^\uFEFF/, '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

const CANONICAL_HEADER_LOOKUP: Record<string, string> = {};
for (const col of EXPECTED_COLUMNS) {
  CANONICAL_HEADER_LOOKUP[normalizeHeaderKey(col)] = col;
}
// Comprehensive HR column aliases for custom Excel/CSV uploads
const HEADER_ALIASES: Record<string, string> = {
  emp_id: 'Employee_ID',
  employeeid: 'Employee_ID',
  empid: 'Employee_ID',
  staff_id: 'Employee_ID',
  worker_id: 'Employee_ID',
  id: 'Employee_ID',
  dept: 'Department',
  department_name: 'Department',
  business_unit: 'Department',
  division: 'Department',
  function: 'Department',
  joblevel: 'Job_Level',
  level: 'Job_Level',
  grade: 'Job_Level',
  band: 'Job_Level',
  career_band: 'Job_Level',
  role_level: 'Job_Level',
  seniority: 'Job_Level',
  city: 'Location',
  office: 'Location',
  office_location: 'Location',
  work_location: 'Location',
  site: 'Location',
  branch: 'Location',
  hub: 'Location',
  region: 'Location',
  sex: 'Gender',
  employee_age: 'Age',
  age_years: 'Age',
  tenure: 'Tenure_Years',
  tenure_yrs: 'Tenure_Years',
  tenure_in_years: 'Tenure_Years',
  years_at_company: 'Tenure_Years',
  years_of_service: 'Tenure_Years',
  service_years: 'Tenure_Years',
  experience_years: 'Tenure_Years',
  ctc: 'Annual_CTC_Lakh',
  ctc_lakh: 'Annual_CTC_Lakh',
  annual_ctc: 'Annual_CTC_Lakh',
  annual_ctc_inr_lakh: 'Annual_CTC_Lakh',
  annual_salary: 'Annual_CTC_Lakh',
  salary: 'Annual_CTC_Lakh',
  workmode: 'Work_Mode',
  working_mode: 'Work_Mode',
  work_arrangement: 'Work_Mode',
  commute_mins: 'Commute_Minutes',
  commute_time: 'Commute_Minutes',
  commute_time_mins: 'Commute_Minutes',
  commute_time_minutes: 'Commute_Minutes',
  commute: 'Commute_Minutes',
  over_time: 'Overtime',
  works_overtime: 'Overtime',
  ot: 'Overtime',
  jobsatisfaction: 'Job_Satisfaction',
  satisfaction: 'Job_Satisfaction',
  satisfaction_score: 'Job_Satisfaction',
  employee_satisfaction: 'Job_Satisfaction',
  worklifebalance: 'Work_Life_Balance',
  wlb: 'Work_Life_Balance',
  managerrating: 'Manager_Rating',
  manager_support: 'Manager_Rating',
  manager_score: 'Manager_Rating',
  performancerating: 'Performance_Rating',
  performance: 'Performance_Rating',
  appraisal_rating: 'Performance_Rating',
  perf_rating: 'Performance_Rating',
  yearssincepromotion: 'Years_Since_Promotion',
  since_last_promotion: 'Years_Since_Promotion',
  traininghours: 'Training_Hours',
  learning_hours: 'Training_Hours',
  attrition_status: 'Attrition',
  attrition_flag: 'Attrition',
  exited: 'Attrition',
  left: 'Attrition',
  is_attrition: 'Attrition',
  employment_status: 'Attrition',
  status: 'Attrition',
  exitdate: 'Exit_Date',
  separation_date: 'Exit_Date',
  termination_date: 'Exit_Date',
  last_working_day: 'Exit_Date',
  lwd: 'Exit_Date',
  date_of_exit: 'Exit_Date',
  leaving_date: 'Exit_Date',
  exittype: 'Exit_Type',
  separation_type: 'Exit_Type',
  termination_type: 'Exit_Type',
  attrition_type: 'Exit_Type',
  exitreason: 'Exit_Reason',
  reason_for_exit: 'Exit_Reason',
  reason_for_leaving: 'Exit_Reason',
  leaving_reason: 'Exit_Reason',
  separation_reason: 'Exit_Reason',
  attrition_reason: 'Exit_Reason',
};

for (const [alias, canonical] of Object.entries(HEADER_ALIASES)) {
  CANONICAL_HEADER_LOOKUP[alias] = canonical;
}

const REQUIRED_COLUMN_SET = new Set<string>(REQUIRED_COLUMNS);

const EXCEL_ERROR_TOKENS = new Set([
  '#n/a',
  '#value!',
  '#ref!',
  '#div/0!',
  '#name?',
  '#num!',
  '#null!',
  'n/a',
  'na',
  'null',
  'undefined',
  'nan',
  '-',
]);

function cleanCellString(raw: unknown): string {
  if (raw === null || raw === undefined) return '';
  if (typeof raw === 'object' && !(raw instanceof Date)) return '';
  const str = String(raw).trim();
  if (!str) return '';
  if (EXCEL_ERROR_TOKENS.has(str.toLowerCase())) return '';
  return str;
}

function parseOptionalNumber(raw: unknown): number | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') {
    return Number.isFinite(raw) ? raw : null;
  }
  const str = cleanCellString(raw);
  if (!str) return null;
  const cleaned = str.replace(/,/g, '').replace(/^[₹$€£]\s*/, '');
  const direct = Number(cleaned);
  if (Number.isFinite(direct)) return direct;

  // Handle unit-suffixed values such as "3.2 yrs", "12.5 Lakh", "45 mins"
  const unitMatch = cleaned.match(/^(-?\d+(?:\.\d+)?)\s*(?:yrs?|years?|lakhs?|lpa|mins?|minutes?|hrs?|hours?|%)$/i);
  if (unitMatch) {
    const parsed = Number(unitMatch[1]);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function parseAttrition(raw: unknown): 'Yes' | 'No' | null {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'boolean') return raw ? 'Yes' : 'No';
  if (typeof raw === 'number') {
    if (raw === 1) return 'Yes';
    if (raw === 0) return 'No';
    return null;
  }
  const s = cleanCellString(raw).toLowerCase();
  if (!s) return null;
  if (
    s === 'yes' ||
    s === 'y' ||
    s === 'true' ||
    s === '1' ||
    s === 'exited' ||
    s === 'exit' ||
    s === 'left' ||
    s === 'resigned' ||
    s === 'terminated' ||
    s === 'separated'
  ) {
    return 'Yes';
  }
  if (
    s === 'no' ||
    s === 'n' ||
    s === 'false' ||
    s === '0' ||
    s === 'active' ||
    s === 'retained' ||
    s === 'stayed' ||
    s === 'current'
  ) {
    return 'No';
  }
  return null;
}

function parseOvertime(raw: unknown): 'Yes' | 'No' | 'Unknown' {
  if (raw === null || raw === undefined) return 'Unknown';
  if (typeof raw === 'boolean') return raw ? 'Yes' : 'No';
  const s = cleanCellString(raw).toLowerCase();
  if (s === 'yes' || s === 'y' || s === 'true' || s === '1') return 'Yes';
  if (s === 'no' || s === 'n' || s === 'false' || s === '0') return 'No';
  return 'Unknown';
}

export function parseFlexibleDate(raw: unknown): { date: Date | null; display: string } {
  if (raw === null || raw === undefined) return { date: null, display: '' };

  // Handle native JS Date (from SheetJS cellDates: true)
  if (raw instanceof Date && !Number.isNaN(raw.getTime())) {
    // SheetJS may emit dates near UTC midnight (e.g. 23:59:59) in negative offsets; normalize safely
    const adjusted = new Date(raw.getTime() + 12 * 3600 * 1000);
    const normalized = new Date(
      adjusted.getUTCFullYear(),
      adjusted.getUTCMonth(),
      adjusted.getUTCDate(),
    );
    return { date: normalized, display: formatDateShort(normalized) };
  }

  // Handle Excel serial date numbers (e.g., 45874)
  if (typeof raw === 'number' && Number.isFinite(raw) && raw > 20000 && raw < 80000) {
    const utcMs = Math.round((raw - 25569) * 86400 * 1000);
    const d = new Date(utcMs);
    if (!Number.isNaN(d.getTime())) {
      const normalized = new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
      return { date: normalized, display: formatDateShort(normalized) };
    }
  }

  const str = cleanCellString(raw);
  if (!str) return { date: null, display: '' };

  // Pattern 1: DD-MMM-YYYY or DD MMM YYYY (e.g. 05-Aug-2025)
  const dmyText = str.match(/^(\d{1,2})[-\s/]([A-Za-z]{3,9})[-\s/](\d{2,4})$/);
  if (dmyText) {
    const day = parseInt(dmyText[1], 10);
    const month = MONTH_MAP[dmyText[2].toLowerCase()];
    let year = parseInt(dmyText[3], 10);
    if (year < 100) year += 2000;
    if (month !== undefined && day >= 1 && day <= 31) {
      const d = new Date(year, month, day);
      if (!Number.isNaN(d.getTime())) {
        return { date: d, display: str };
      }
    }
  }

  // Pattern 2: ISO YYYY-MM-DD
  const isoMatch = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (isoMatch) {
    const year = parseInt(isoMatch[1], 10);
    const month = parseInt(isoMatch[2], 10) - 1;
    const day = parseInt(isoMatch[3], 10);
    const d = new Date(year, month, day);
    if (!Number.isNaN(d.getTime())) {
      return { date: d, display: formatDateShort(d) };
    }
  }

  // Pattern 3: DD/MM/YYYY or MM/DD/YYYY
  const slashMatch = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
  if (slashMatch) {
    const a = parseInt(slashMatch[1], 10);
    const b = parseInt(slashMatch[2], 10);
    const year = parseInt(slashMatch[3], 10);
    // If first part > 12, it is unambiguously DD/MM/YYYY
    const month = a > 12 ? b - 1 : a - 1;
    const day = a > 12 ? a : b;
    const d = new Date(year, month, day);
    if (!Number.isNaN(d.getTime())) {
      return { date: d, display: formatDateShort(d) };
    }
  }

  // Fallback native parse
  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    const d = new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
    return { date: d, display: formatDateShort(d) };
  }

  return { date: null, display: str };
}

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDateShort(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const mon = SHORT_MONTHS[date.getMonth()] ?? 'Jan';
  return `${day}-${mon}-${date.getFullYear()}`;
}

/**
 * Auto-detects the header row in a 2D sheet/CSV matrix (handles title banners or blank rows above headers)
 * and converts subsequent rows into keyed objects.
 */
function extractObjectsFromMatrix(matrix: unknown[][]): {
  rows: Record<string, unknown>[];
  matchedRequired: number;
  matchedTotal: number;
} {
  const nonEmptyRows = matrix.filter(
    (row) =>
      Array.isArray(row) &&
      row.some((cell) => {
        if (cell instanceof Date) return !Number.isNaN(cell.getTime());
        if (typeof cell === 'number') return Number.isFinite(cell);
        if (typeof cell === 'boolean') return true;
        return String(cell ?? '').trim() !== '';
      }),
  );

  if (nonEmptyRows.length < 2) {
    return { rows: [], matchedRequired: 0, matchedTotal: 0 };
  }

  let bestHeaderIdx = 0;
  let bestScore = -1;
  let bestRequiredCount = 0;
  let bestTotalCount = 0;

  const scanLimit = Math.min(nonEmptyRows.length - 1, 30);
  for (let r = 0; r < scanLimit; r++) {
    const candidate = nonEmptyRows[r];
    const matchedCanonical = new Set<string>();
    let requiredCount = 0;

    for (const cell of candidate) {
      if (cell === null || cell === undefined || typeof cell === 'object') continue;
      const norm = normalizeHeaderKey(String(cell));
      if (!norm) continue;
      const canonical = CANONICAL_HEADER_LOOKUP[norm];
      if (canonical && !matchedCanonical.has(canonical)) {
        matchedCanonical.add(canonical);
        if (REQUIRED_COLUMN_SET.has(canonical)) {
          requiredCount++;
        }
      }
    }

    // Strongly prioritize rows matching required columns, then total recognized columns
    const score = requiredCount * 10 + matchedCanonical.size;
    if (score > bestScore) {
      bestScore = score;
      bestHeaderIdx = r;
      bestRequiredCount = requiredCount;
      bestTotalCount = matchedCanonical.size;
    }
  }

  const rawHeaders = nonEmptyRows[bestHeaderIdx].map((h, idx) => {
    const text = String(h ?? '').replace(/^\uFEFF/, '').trim();
    return text || `__col_${idx}`;
  });

  const objects: Record<string, unknown>[] = [];
  for (let r = bestHeaderIdx + 1; r < nonEmptyRows.length; r++) {
    const rowValues = nonEmptyRows[r];
    const obj: Record<string, unknown> = {};
    for (let c = 0; c < rawHeaders.length; c++) {
      const header = rawHeaders[c];
      if (!header.startsWith('__col_')) {
        obj[header] = rowValues[c] ?? '';
      }
    }
    objects.push(obj);
  }

  return {
    rows: objects,
    matchedRequired: bestRequiredCount,
    matchedTotal: bestTotalCount,
  };
}

/**
 * RFC-4180 compliant CSV parser that handles quoted strings, embedded commas/semicolons,
 * CRLF line breaks, and optional title rows above the header row.
 */
export function parseCsvText(csvText: string): Record<string, unknown>[] {
  const cleanText = csvText.replace(/^\uFEFF/, '');
  const sampleLines = cleanText
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0)
    .slice(0, 10)
    .join('\n');
  const commaCount = (sampleLines.match(/,/g) ?? []).length;
  const semiCount = (sampleLines.match(/;/g) ?? []).length;
  const delimiter = semiCount > commaCount ? ';' : ',';

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < cleanText.length; i++) {
    const ch = cleanText[i];
    const next = cleanText[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        currentRow.push(currentField);
        currentField = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
      } else {
        currentField += ch;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  const trimmedMatrix = rows.map((row) => row.map((cell) => cell.trim()));
  return extractObjectsFromMatrix(trimmedMatrix).rows;
}

export function validateAndNormalizeRows(
  rawRows: Record<string, unknown>[],
  sheetName: string,
  customDictionary: DataDictionaryEntry[] | null = null,
): DatasetValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!rawRows || rawRows.length === 0) {
    return {
      ok: false,
      records: [],
      warnings: [],
      errors: [
        'The uploaded file contains no employee rows. Please upload a non-empty Excel (.xlsx) or CSV file with column headers.',
      ],
      sheetName,
      customDictionary,
    };
  }

  // Map raw keys to canonical columns
  const rawKeys = Object.keys(rawRows[0]);
  const keyToCanonical = new Map<string, string>();
  const presentCanonical = new Set<string>();

  for (const rawKey of rawKeys) {
    const norm = normalizeHeaderKey(rawKey);
    const canonical = CANONICAL_HEADER_LOOKUP[norm];
    if (canonical && !presentCanonical.has(canonical)) {
      keyToCanonical.set(rawKey, canonical);
      presentCanonical.add(canonical);
    }
  }

  const missingRequired = REQUIRED_COLUMNS.filter((col) => !presentCanonical.has(col));
  if (missingRequired.length > 0) {
    const detectedPreview = rawKeys.slice(0, 8).join(', ');
    errors.push(
      `Missing required column${missingRequired.length > 1 ? 's' : ''} in "${sheetName}": ${missingRequired.join(', ')}. Required columns are: ${REQUIRED_COLUMNS.join(', ')}.${detectedPreview ? ` Detected headers: ${detectedPreview}.` : ''}`,
    );
    return {
      ok: false,
      records: [],
      warnings,
      errors,
      sheetName,
      customDictionary,
    };
  }

  const missingOptional = [
    'Exit_Date',
    'Exit_Type',
    'Exit_Reason',
    'Overtime',
    'Job_Satisfaction',
    'Performance_Rating',
  ].filter((col) => !presentCanonical.has(col));

  if (missingOptional.length > 0) {
    warnings.push(
      `Optional column${missingOptional.length > 1 ? 's' : ''} not found (${missingOptional.join(', ')}). Related charts will display available data only.`,
    );
  }

  const records: EmployeeRecord[] = [];
  let skippedInvalidAttrition = 0;
  let invalidTenureCount = 0;

  for (let i = 0; i < rawRows.length; i++) {
    const raw = rawRows[i];
    if (!raw || typeof raw !== 'object') {
      continue;
    }

    // Ignore completely blank trailing rows commonly found in Excel worksheets
    const hasAnyValue = Object.values(raw).some((val) => {
      if (val instanceof Date) return !Number.isNaN(val.getTime());
      if (typeof val === 'number') return Number.isFinite(val);
      if (typeof val === 'boolean') return true;
      return cleanCellString(val) !== '';
    });
    if (!hasAnyValue) {
      continue;
    }

    const mapped: Record<string, unknown> = {};
    for (const [origKey, canonicalKey] of keyToCanonical.entries()) {
      mapped[canonicalKey] = raw[origKey];
    }

    const attrition = parseAttrition(mapped['Attrition']);
    if (!attrition) {
      skippedInvalidAttrition++;
      continue;
    }

    const rawId = cleanCellString(mapped['Employee_ID']);
    const employeeId = rawId || `ROW-${String(i + 1).padStart(4, '0')}`;

    const department = cleanCellString(mapped['Department']) || 'Unspecified';
    const jobLevel = cleanCellString(mapped['Job_Level']) || 'Unspecified';
    const location = cleanCellString(mapped['Location']) || 'Unspecified';
    const gender = cleanCellString(mapped['Gender']) || 'Unspecified';
    const workMode = cleanCellString(mapped['Work_Mode']) || 'Unspecified';

    const parsedDate = parseFlexibleDate(mapped['Exit_Date']);
    const exitTypeRaw = cleanCellString(mapped['Exit_Type']);
    const exitReasonRaw = cleanCellString(mapped['Exit_Reason']);

    const rawTenure = parseOptionalNumber(mapped['Tenure_Years']);
    let tenureYears = rawTenure;
    if (rawTenure !== null && rawTenure < 0) {
      tenureYears = null;
      invalidTenureCount++;
    }

    const rawAge = parseOptionalNumber(mapped['Age']);
    const rawCommute = parseOptionalNumber(mapped['Commute_Minutes']);
    const rawYearsPromo = parseOptionalNumber(mapped['Years_Since_Promotion']);
    const rawTraining = parseOptionalNumber(mapped['Training_Hours']);

    records.push({
      employeeId,
      department,
      jobLevel,
      location,
      gender,
      age: rawAge !== null && rawAge >= 0 ? rawAge : null,
      tenureYears,
      annualCtcLakh: parseOptionalNumber(mapped['Annual_CTC_Lakh']),
      workMode,
      commuteMinutes: rawCommute !== null && rawCommute >= 0 ? rawCommute : null,
      overtime: parseOvertime(mapped['Overtime']),
      jobSatisfaction: parseOptionalNumber(mapped['Job_Satisfaction']),
      workLifeBalance: parseOptionalNumber(mapped['Work_Life_Balance']),
      managerRating: parseOptionalNumber(mapped['Manager_Rating']),
      performanceRating: parseOptionalNumber(mapped['Performance_Rating']),
      yearsSincePromotion: rawYearsPromo !== null && rawYearsPromo >= 0 ? rawYearsPromo : null,
      trainingHours: rawTraining !== null && rawTraining >= 0 ? rawTraining : null,
      attrition,
      exitDateRaw: attrition === 'Yes' ? parsedDate.display : '',
      exitDate: attrition === 'Yes' ? parsedDate.date : null,
      exitType: attrition === 'Yes' ? exitTypeRaw || 'Unspecified' : '',
      exitReason: attrition === 'Yes' ? exitReasonRaw || 'Not Specified' : '',
    });
  }

  if (records.length === 0) {
    errors.push(
      'No valid employee rows could be parsed. Ensure the Attrition column contains "Yes" or "No" values.',
    );
    return {
      ok: false,
      records: [],
      warnings,
      errors,
      sheetName,
      customDictionary,
    };
  }

  if (skippedInvalidAttrition > 0) {
    warnings.push(
      `${skippedInvalidAttrition} row${skippedInvalidAttrition > 1 ? 's were' : ' was'} skipped because the Attrition value was blank or unrecognized.`,
    );
  }

  if (invalidTenureCount > 0) {
    warnings.push(
      `${invalidTenureCount} record${invalidTenureCount > 1 ? 's had' : ' had'} negative Tenure_Years values and ${invalidTenureCount > 1 ? 'were' : 'was'} excluded from average tenure calculations.`,
    );
  }

  return {
    ok: true,
    records,
    warnings,
    errors: [],
    sheetName,
    customDictionary,
  };
}

function extractDictionarySheet(sheet: XLSX.WorkSheet): DataDictionaryEntry[] | null {
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    blankrows: false,
  });

  if (matrix.length < 2) return null;

  // Detect dictionary header row (handles optional title rows in Data_Dictionary sheet)
  let headerIdx = 0;
  for (let i = 0; i < Math.min(matrix.length - 1, 15); i++) {
    const joined = matrix[i].map((c) => normalizeHeaderKey(String(c ?? ''))).join(' ');
    if (
      (joined.includes('column') || joined.includes('field') || joined.includes('variable')) &&
      (joined.includes('description') || joined.includes('definition') || joined.includes('meaning'))
    ) {
      headerIdx = i;
      break;
    }
  }

  const headers = matrix[headerIdx].map((h) => normalizeHeaderKey(String(h ?? '')));
  const colIdx = headers.findIndex((h) =>
    ['column', 'column_name', 'field', 'field_name', 'variable'].includes(h),
  );
  const descIdx = headers.findIndex((h) =>
    ['description', 'definition', 'meaning', 'business_definition'].includes(h),
  );
  const typeIdx = headers.findIndex((h) => ['type', 'data_type', 'format'].includes(h));
  const valIdx = headers.findIndex((h) =>
    ['values', 'example', 'examples', 'allowed_values', 'values_or_range', 'range'].includes(h),
  );

  const parsedDict: DataDictionaryEntry[] = [];
  for (let r = headerIdx + 1; r < matrix.length; r++) {
    const row = matrix[r];
    const colName = cleanCellString(row[colIdx >= 0 ? colIdx : 0]);
    const desc = cleanCellString(row[descIdx >= 0 ? descIdx : 1]);
    if (!colName || !desc) continue;

    const canonical = CANONICAL_HEADER_LOOKUP[normalizeHeaderKey(colName)] ?? colName;
    parsedDict.push({
      column: colName,
      type: cleanCellString(row[typeIdx >= 0 ? typeIdx : 2]) || 'Attribute',
      required: REQUIRED_COLUMN_SET.has(canonical),
      description: desc,
      valuesOrRange: cleanCellString(row[valIdx >= 0 ? valIdx : 3]) || '—',
      missingHandling: 'Handled automatically during analysis.',
    });
  }

  return parsedDict.length > 0 ? parsedDict : null;
}

/**
 * Reads an uploaded Excel (.xlsx / .xls) or CSV file using SheetJS.
 * Automatically selects the Employee_Data sheet (or best matching data sheet)
 * and detects the exact header row even if title/summary rows precede it.
 */
export async function parseUploadedFile(file: File): Promise<DatasetValidationResult> {
  const lowerName = file.name.toLowerCase();
  const isCsv = lowerName.endsWith('.csv');
  const isExcel = lowerName.endsWith('.xlsx') || lowerName.endsWith('.xls');

  if (!isCsv && !isExcel) {
    return {
      ok: false,
      records: [],
      warnings: [],
      errors: [
        `Unsupported file type "${file.name}". Please upload an Excel (.xlsx, .xls) or CSV (.csv) file.`,
      ],
      sheetName: '',
      customDictionary: null,
    };
  }

  try {
    if (isCsv) {
      const text = await file.text();
      const parsed = parseCsvText(text);
      return validateAndNormalizeRows(parsed, 'CSV');
    }

    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const workbook = XLSX.read(bytes, { type: 'array', cellDates: true });

    if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
      return {
        ok: false,
        records: [],
        warnings: [],
        errors: ['The Excel workbook contains no readable worksheets.'],
        sheetName: '',
        customDictionary: null,
      };
    }

    // 1. Prefer "Employee_Data" sheet by normalized name; otherwise rank candidate sheets by detected columns
    const normName = (n: string) => normalizeHeaderKey(n);
    const isMetaSheet = (n: string) => {
      const k = normName(n);
      return k.includes('dictionary') || k === 'notes' || k.includes('readme') || k.includes('summary');
    };

    const exactEmpSheet = workbook.SheetNames.find(
      (name) => normName(name) === 'employee_data' || normName(name) === 'employeedata',
    );

    let chosenSheetName = exactEmpSheet ?? '';
    let chosenRows: Record<string, unknown>[] = [];

    if (chosenSheetName) {
      const sheet = workbook.Sheets[chosenSheetName];
      const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
        header: 1,
        defval: '',
        blankrows: false,
      });
      chosenRows = extractObjectsFromMatrix(matrix).rows;
    } else {
      const orderedCandidates = [
        ...workbook.SheetNames.filter((n) => normName(n).includes('employee') && !isMetaSheet(n)),
        ...workbook.SheetNames.filter((n) => !normName(n).includes('employee') && !isMetaSheet(n)),
        ...workbook.SheetNames.filter((n) => isMetaSheet(n)),
      ];

      let bestSheet = orderedCandidates[0] ?? workbook.SheetNames[0];
      let bestRequired = -1;
      let bestTotal = -1;
      let bestRows: Record<string, unknown>[] = [];

      for (const candidateName of orderedCandidates) {
        const sheet = workbook.Sheets[candidateName];
        if (!sheet) continue;
        const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
          header: 1,
          defval: '',
          blankrows: false,
        });
        const extracted = extractObjectsFromMatrix(matrix);
        if (
          extracted.matchedRequired > bestRequired ||
          (extracted.matchedRequired === bestRequired && extracted.matchedTotal > bestTotal)
        ) {
          bestSheet = candidateName;
          bestRequired = extracted.matchedRequired;
          bestTotal = extracted.matchedTotal;
          bestRows = extracted.rows;
        }
      }

      chosenSheetName = bestSheet;
      chosenRows = bestRows;
    }

    // 2. Parse optional Data_Dictionary sheet if present (ignoring Notes or other auxiliary sheets safely)
    let customDictionary: DataDictionaryEntry[] | null = null;
    const dictSheetName = workbook.SheetNames.find(
      (name) => normName(name) === 'data_dictionary' || normName(name).includes('dictionary'),
    );
    if (dictSheetName && workbook.Sheets[dictSheetName]) {
      customDictionary = extractDictionarySheet(workbook.Sheets[dictSheetName]);
    }

    return validateAndNormalizeRows(chosenRows, chosenSheetName, customDictionary);
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unable to read the selected file.';
    return {
      ok: false,
      records: [],
      warnings: [],
      errors: [`File parsing failed: ${message}`],
      sheetName: '',
      customDictionary: null,
    };
  }
}
