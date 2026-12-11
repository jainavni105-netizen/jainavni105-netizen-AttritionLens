export interface EmployeeRecord {
  employeeId: string;
  department: string;
  jobLevel: string;
  location: string;
  gender: string;
  age: number | null;
  tenureYears: number | null;
  annualCtcLakh: number | null;
  workMode: string;
  commuteMinutes: number | null;
  overtime: 'Yes' | 'No' | 'Unknown';
  jobSatisfaction: number | null;
  workLifeBalance: number | null;
  managerRating: number | null;
  performanceRating: number | null;
  yearsSincePromotion: number | null;
  trainingHours: number | null;
  attrition: 'Yes' | 'No';
  exitDateRaw: string;
  exitDate: Date | null;
  exitType: string;
  exitReason: string;
}

export interface FilterState {
  department: string;
  jobLevel: string;
  location: string;
}

export interface FilterOption {
  value: string;
  label: string;
  count: number;
}

export interface KpiSummary {
  totalHeadcount: number;
  totalExits: number;
  activeHeadcount: number;
  voluntaryExits: number;
  involuntaryExits: number;
  unspecifiedExitType: number;
  attritionRate: number;
  baselineAttritionRate: number;
  rateDeltaPp: number;
  avgTenureExits: number | null;
  avgTenureActive: number | null;
  missingTenureExits: number;
  missingExitDates: number;
  dateRangeLabel: string;
}

export interface CategoryMetric {
  label: string;
  total: number;
  exits: number;
  retained: number;
  rate: number;
}

export interface ExitReasonMetric {
  reason: string;
  count: number;
  sharePct: number;
}

export interface MonthlyExitPoint {
  monthKey: string;
  label: string;
  total: number;
  voluntary: number;
  involuntary: number;
  other: number;
}

export interface StoryInsight {
  category: string;
  headline: string;
  detail: string;
  metricCallout: string;
}

export interface StoryAction {
  priority: string;
  title: string;
  targetGroup: string;
  evidence: string;
  plan: string;
  successMetric: string;
}

export interface StorySuccessMetric {
  label: string;
  currentValue: string;
  benchmark: string;
  target: string;
  cadence: string;
}

export interface BusinessStory {
  scopeLabel: string;
  isFiltered: boolean;
  totalHeadcount: number;
  totalExits: number;
  attritionRate: number;
  contextLead: string;
  contextDetails: string[];
  insights: StoryInsight[];
  actions: StoryAction[];
  successMetrics: StorySuccessMetric[];
  methodologyNote: string;
}

export interface DataDictionaryEntry {
  column: string;
  type: string;
  required: boolean;
  description: string;
  valuesOrRange: string;
  missingHandling: string;
}

export interface DatasetValidationResult {
  ok: boolean;
  records: EmployeeRecord[];
  warnings: string[];
  errors: string[];
  sheetName: string;
  customDictionary: DataDictionaryEntry[] | null;
}
