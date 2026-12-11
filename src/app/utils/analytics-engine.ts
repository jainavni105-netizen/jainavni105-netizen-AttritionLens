import {
  BusinessStory,
  CategoryMetric,
  EmployeeRecord,
  ExitReasonMetric,
  FilterState,
  KpiSummary,
  MonthlyExitPoint,
  StoryAction,
  StoryInsight,
  StorySuccessMetric,
} from '../models/attrition';

const SHORT_MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatPct(value: number, decimals = 1): string {
  return `${value.toFixed(decimals)}%`;
}

export function computeKpis(
  filtered: EmployeeRecord[],
  allRecords: EmployeeRecord[],
): KpiSummary {
  const totalHeadcount = filtered.length;
  const exits = filtered.filter((r) => r.attrition === 'Yes');
  const active = filtered.filter((r) => r.attrition === 'No');
  const totalExits = exits.length;
  const activeHeadcount = active.length;

  let voluntaryExits = 0;
  let involuntaryExits = 0;
  let unspecifiedExitType = 0;
  let exitTenureSum = 0;
  let exitTenureCount = 0;
  let missingTenureExits = 0;
  let missingExitDates = 0;
  let minDate: Date | null = null;
  let maxDate: Date | null = null;

  for (const r of exits) {
    const t = r.exitType.toLowerCase();
    if (t === 'voluntary') voluntaryExits++;
    else if (t === 'involuntary') involuntaryExits++;
    else unspecifiedExitType++;

    if (r.tenureYears !== null && Number.isFinite(r.tenureYears)) {
      exitTenureSum += r.tenureYears;
      exitTenureCount++;
    } else {
      missingTenureExits++;
    }

    if (r.exitDate) {
      if (!minDate || r.exitDate < minDate) minDate = r.exitDate;
      if (!maxDate || r.exitDate > maxDate) maxDate = r.exitDate;
    } else {
      missingExitDates++;
    }
  }

  let activeTenureSum = 0;
  let activeTenureCount = 0;
  for (const r of active) {
    if (r.tenureYears !== null && Number.isFinite(r.tenureYears)) {
      activeTenureSum += r.tenureYears;
      activeTenureCount++;
    }
  }

  const attritionRate = totalHeadcount > 0 ? (totalExits / totalHeadcount) * 100 : 0;

  const allExits = allRecords.filter((r) => r.attrition === 'Yes').length;
  const baselineAttritionRate =
    allRecords.length > 0 ? (allExits / allRecords.length) * 100 : 0;

  let dateRangeLabel = 'No exit dates recorded';
  if (minDate && maxDate) {
    const startLabel = `${SHORT_MONTHS[minDate.getMonth()]} ${minDate.getFullYear()}`;
    const endLabel = `${SHORT_MONTHS[maxDate.getMonth()]} ${maxDate.getFullYear()}`;
    dateRangeLabel = startLabel === endLabel ? startLabel : `${startLabel} – ${endLabel}`;
  }

  return {
    totalHeadcount,
    totalExits,
    activeHeadcount,
    voluntaryExits,
    involuntaryExits,
    unspecifiedExitType,
    attritionRate: round2(attritionRate),
    baselineAttritionRate: round2(baselineAttritionRate),
    rateDeltaPp: round2(attritionRate - baselineAttritionRate),
    avgTenureExits: exitTenureCount > 0 ? round2(exitTenureSum / exitTenureCount) : null,
    avgTenureActive: activeTenureCount > 0 ? round2(activeTenureSum / activeTenureCount) : null,
    missingTenureExits,
    missingExitDates,
    dateRangeLabel,
  };
}

export function computeCategoryBreakdown(
  records: EmployeeRecord[],
  keyFn: (r: EmployeeRecord) => string | null,
  sortMode: 'rate-desc' | 'label-asc' | 'custom' = 'rate-desc',
  customOrder?: string[],
): CategoryMetric[] {
  const map = new Map<string, { total: number; exits: number }>();

  for (const r of records) {
    const key = keyFn(r);
    if (!key) continue;
    const entry = map.get(key) ?? { total: 0, exits: 0 };
    entry.total++;
    if (r.attrition === 'Yes') entry.exits++;
    map.set(key, entry);
  }

  const metrics: CategoryMetric[] = [];
  for (const [label, stats] of map.entries()) {
    const rate = stats.total > 0 ? round2((stats.exits / stats.total) * 100) : 0;
    metrics.push({
      label,
      total: stats.total,
      exits: stats.exits,
      retained: stats.total - stats.exits,
      rate,
    });
  }

  if (sortMode === 'rate-desc') {
    metrics.sort((a, b) => b.rate - a.rate || b.exits - a.exits || a.label.localeCompare(b.label));
  } else if (sortMode === 'label-asc') {
    metrics.sort((a, b) => a.label.localeCompare(b.label));
  } else if (sortMode === 'custom' && customOrder) {
    metrics.sort((a, b) => {
      const ia = customOrder.indexOf(a.label);
      const ib = customOrder.indexOf(b.label);
      const va = ia === -1 ? 999 : ia;
      const vb = ib === -1 ? 999 : ib;
      return va - vb || a.label.localeCompare(b.label);
    });
  }

  return metrics;
}

export function computeExitReasons(records: EmployeeRecord[]): ExitReasonMetric[] {
  const exits = records.filter((r) => r.attrition === 'Yes');
  const totalExits = exits.length;
  if (totalExits === 0) return [];

  const counts = new Map<string, number>();
  for (const r of exits) {
    const reason = r.exitReason.trim() || 'Not Specified';
    counts.set(reason, (counts.get(reason) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .map(([reason, count]) => ({
      reason,
      count,
      sharePct: round2((count / totalExits) * 100),
    }))
    .sort((a, b) => b.count - a.count || a.reason.localeCompare(b.reason));
}

export function computeMonthlyExits(records: EmployeeRecord[]): MonthlyExitPoint[] {
  const exitsWithDate = records.filter((r) => r.attrition === 'Yes' && r.exitDate !== null);
  if (exitsWithDate.length === 0) return [];

  const map = new Map<
    string,
    { year: number; month: number; total: number; voluntary: number; involuntary: number; other: number }
  >();

  let minYear = Infinity;
  let minMonth = Infinity;
  let maxYear = -Infinity;
  let maxMonth = -Infinity;

  for (const r of exitsWithDate) {
    const d = r.exitDate!;
    const y = d.getFullYear();
    const m = d.getMonth();
    const serial = y * 12 + m;
    if (serial < minYear * 12 + minMonth) {
      minYear = y;
      minMonth = m;
    }
    if (serial > maxYear * 12 + maxMonth) {
      maxYear = y;
      maxMonth = m;
    }

    const key = `${y}-${String(m + 1).padStart(2, '0')}`;
    const bucket = map.get(key) ?? {
      year: y,
      month: m,
      total: 0,
      voluntary: 0,
      involuntary: 0,
      other: 0,
    };
    bucket.total++;
    const et = r.exitType.toLowerCase();
    if (et === 'voluntary') bucket.voluntary++;
    else if (et === 'involuntary') bucket.involuntary++;
    else bucket.other++;
    map.set(key, bucket);
  }

  const points: MonthlyExitPoint[] = [];
  const startSerial = minYear * 12 + minMonth;
  const endSerial = maxYear * 12 + maxMonth;

  if (endSerial - startSerial <= 60) {
    for (let s = startSerial; s <= endSerial; s++) {
      const y = Math.floor(s / 12);
      const m = s % 12;
      const key = `${y}-${String(m + 1).padStart(2, '0')}`;
      const bucket = map.get(key);
      points.push({
        monthKey: key,
        label: `${SHORT_MONTHS[m]} ${y}`,
        total: bucket?.total ?? 0,
        voluntary: bucket?.voluntary ?? 0,
        involuntary: bucket?.involuntary ?? 0,
        other: bucket?.other ?? 0,
      });
    }
  } else {
    Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .forEach(([key, bucket]) => {
        points.push({
          monthKey: key,
          label: `${SHORT_MONTHS[bucket.month]} ${bucket.year}`,
          total: bucket.total,
          voluntary: bucket.voluntary,
          involuntary: bucket.involuntary,
          other: bucket.other,
        });
      });
  }

  return points;
}

export function computeVoluntarySplit(records: EmployeeRecord[]): CategoryMetric[] {
  const exits = records.filter((r) => r.attrition === 'Yes');
  const totalExits = exits.length;
  if (totalExits === 0) return [];

  const counts = new Map<string, number>();
  for (const r of exits) {
    const label = r.exitType.trim() || 'Unspecified';
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }

  return Array.from(counts.entries())
    .map(([label, count]) => ({
      label,
      total: totalExits,
      exits: count,
      retained: totalExits - count,
      rate: round2((count / totalExits) * 100),
    }))
    .sort((a, b) => b.exits - a.exits);
}

export interface StoryInputBreakdowns {
  departments: CategoryMetric[];
  jobLevels: CategoryMetric[];
  locations: CategoryMetric[];
  overtime: CategoryMetric[];
  satisfaction: CategoryMetric[];
  workLifeBalance: CategoryMetric[];
  managerRating: CategoryMetric[];
  performance: CategoryMetric[];
  exitReasons: ExitReasonMetric[];
  monthlyExits: MonthlyExitPoint[];
}

function sortByRateDesc(items: CategoryMetric[]): CategoryMetric[] {
  return [...items].sort(
    (a, b) => b.rate - a.rate || b.exits - a.exits || a.label.localeCompare(b.label),
  );
}

export function generateBusinessStory(
  filtered: EmployeeRecord[],
  filters: FilterState,
  kpis: KpiSummary,
  b: StoryInputBreakdowns,
): BusinessStory {
  const activeFilterParts: string[] = [];
  if (filters.department !== 'All') activeFilterParts.push(`${filters.department} department`);
  if (filters.jobLevel !== 'All') activeFilterParts.push(`${filters.jobLevel} band`);
  if (filters.location !== 'All') activeFilterParts.push(`${filters.location} office`);

  const isFiltered = activeFilterParts.length > 0;
  const scopeLabel = isFiltered
    ? activeFilterParts.join(' · ')
    : 'All Departments, Job Levels, and Locations';

  const methodologyNote =
    'Analytical Note: Every figure above is calculated directly from the active filtered dataset. Patterns describe statistical associations and correlations observed in historical records and do not prove that any single factor directly causes employees to leave. Demographic attributes (gender and age) are excluded from employee evaluation and action recommendations.';

  if (kpis.totalHeadcount === 0) {
    return {
      scopeLabel,
      isFiltered,
      totalHeadcount: 0,
      totalExits: 0,
      attritionRate: 0,
      contextLead:
        'No employee records match the currently selected combination of filters.',
      contextDetails: [
        'Broaden one or more filter criteria (Department, Job Level, or Location) or click Reset Filters to restore the full workforce story.',
      ],
      insights: [],
      actions: [],
      successMetrics: [],
      methodologyNote,
    };
  }

  // Always sort defensively by attrition rate descending for insight ranking
  const deptsByRate = sortByRateDesc(b.departments);
  const levelsByRate = sortByRateDesc(b.jobLevels);
  const locsByRate = sortByRateDesc(b.locations);

  // 1. CONTEXT
  const voluntaryShare =
    kpis.totalExits > 0 ? round2((kpis.voluntaryExits / kpis.totalExits) * 100) : 0;

  let baselineSentence = '';
  if (isFiltered) {
    const absDelta = Math.abs(kpis.rateDeltaPp).toFixed(2);
    if (kpis.rateDeltaPp > 0.25) {
      baselineSentence = ` This rate is ${absDelta} percentage points higher than the full-organization benchmark of ${kpis.baselineAttritionRate.toFixed(2)}%.`;
    } else if (kpis.rateDeltaPp < -0.25) {
      baselineSentence = ` This rate is ${absDelta} percentage points lower than the full-organization benchmark of ${kpis.baselineAttritionRate.toFixed(2)}%.`;
    } else {
      baselineSentence = ` This rate tracks closely with the full-organization benchmark of ${kpis.baselineAttritionRate.toFixed(2)}%.`;
    }
  }

  const contextLead = isFiltered
    ? `Within the selected view (${scopeLabel}), there are ${kpis.totalHeadcount.toLocaleString()} total employee records, including ${kpis.activeHeadcount.toLocaleString()} retained employees and ${kpis.totalExits.toLocaleString()} employees who exited—an attrition rate of ${kpis.attritionRate.toFixed(2)}%.${baselineSentence}`
    : `Across the full dataset of ${kpis.totalHeadcount.toLocaleString()} total employee records (${kpis.activeHeadcount.toLocaleString()} retained and ${kpis.totalExits.toLocaleString()} exited between ${kpis.dateRangeLabel}), the overall attrition rate stands at ${kpis.attritionRate.toFixed(2)}%.`;

  const contextDetails: string[] = [];

  if (kpis.totalExits > 0) {
    contextDetails.push(
      `Voluntary departures represent ${voluntaryShare.toFixed(1)}% of recorded exits (${kpis.voluntaryExits} voluntary vs. ${kpis.involuntaryExits} involuntary${kpis.unspecifiedExitType > 0 ? `, ${kpis.unspecifiedExitType} unspecified` : ''}), showing that most separations in this view are employee-initiated.`,
    );
  } else {
    contextDetails.push(
      'Zero employee exits are recorded in this slice, giving a 0.00% attrition rate across all retained records in view.',
    );
  }

  if (kpis.avgTenureExits !== null) {
    const tenureComparison =
      kpis.avgTenureActive !== null
        ? ` compared with ${kpis.avgTenureActive.toFixed(2)} years among retained employees`
        : '';
    contextDetails.push(
      `Employees who exited averaged ${kpis.avgTenureExits.toFixed(2)} years of tenure${tenureComparison}, indicating that departures occur well beyond initial onboarding rather than exclusively among new hires.`,
    );
  }

  if (b.monthlyExits.length > 0) {
    const peakMonth = [...b.monthlyExits].sort((x, y) => y.total - x.total)[0];
    if (peakMonth && peakMonth.total > 0) {
      contextDetails.push(
        `Monthly exit volume peaked in ${peakMonth.label} with ${peakMonth.total} recorded departure${peakMonth.total === 1 ? '' : 's'} across ${b.monthlyExits.length} tracked month${b.monthlyExits.length === 1 ? '' : 's'}.`,
      );
    }
  }

  // 2. INSIGHTS (strictly associative / correlational — never claiming direct causation, never using gender/age)
  const insights: StoryInsight[] = [];

  // Insight A: Department pattern
  if (deptsByRate.length > 1 && deptsByRate[0].exits > 0) {
    const topDept = deptsByRate[0];
    const secondDept = deptsByRate[1];
    const lowDept = deptsByRate[deptsByRate.length - 1];
    insights.push({
      category: 'Department Concentration',
      headline: `${topDept.label} shows the highest observed attrition rate (${topDept.rate.toFixed(1)}%)`,
      detail: `${topDept.label} recorded ${topDept.exits} exits across ${topDept.total} employees (${topDept.rate.toFixed(1)}%), followed by ${secondDept.label} at ${secondDept.rate.toFixed(1)}% (${secondDept.exits}/${secondDept.total}). By contrast, ${lowDept.label} shows the lowest rate at ${lowDept.rate.toFixed(1)}% (${lowDept.exits}/${lowDept.total})—a ${(topDept.rate - lowDept.rate).toFixed(1)} percentage point spread across departments.`,
      metricCallout: `${topDept.rate.toFixed(1)}% (${topDept.exits}/${topDept.total})`,
    });
  } else if (deptsByRate.length === 1) {
    const onlyDept = deptsByRate[0];
    insights.push({
      category: 'Department Focus',
      headline: `${onlyDept.label} records ${onlyDept.rate.toFixed(1)}% attrition in the active slice`,
      detail: `${onlyDept.exits} of ${onlyDept.total} employees in ${onlyDept.label} exited (${onlyDept.rate.toFixed(1)}%), ${Math.abs(kpis.rateDeltaPp).toFixed(2)} percentage points ${kpis.rateDeltaPp >= 0 ? 'above' : 'below'} the full-organization benchmark of ${kpis.baselineAttritionRate.toFixed(2)}%.`,
      metricCallout: `${onlyDept.exits}/${onlyDept.total} exited`,
    });
  }

  // Insight B: Job level pattern (correctly ranked by attrition rate descending)
  if (levelsByRate.length > 1 && levelsByRate[0].exits > 0) {
    const topLevel = levelsByRate[0];
    const lowLevel = levelsByRate[levelsByRate.length - 1];
    insights.push({
      category: 'Job Level Association',
      headline: `Highest attrition rate is observed in ${topLevel.label} (${topLevel.rate.toFixed(1)}%)`,
      detail: `${topLevel.label} accounts for ${topLevel.exits} exits out of ${topLevel.total} employees (${topLevel.rate.toFixed(1)}%), compared with ${lowLevel.rate.toFixed(1)}% (${lowLevel.exits}/${lowLevel.total}) in ${lowLevel.label}. Turnover concentration varies notably across seniority bands.`,
      metricCallout: `${topLevel.rate.toFixed(1)}% vs. ${lowLevel.rate.toFixed(1)}%`,
    });
  }

  // Insight C: Location comparison
  if (locsByRate.length > 1 && locsByRate[0].exits > 0) {
    const topLocRate = locsByRate[0];
    const lowLocRate = locsByRate[locsByRate.length - 1];
    const topLocVol = [...locsByRate].sort((x, y) => y.exits - x.exits)[0];
    const volNote =
      topLocVol && topLocVol.label !== topLocRate.label
        ? ` In absolute headcount terms, ${topLocVol.label} recorded the largest number of exits (${topLocVol.exits} of ${topLocVol.total}, ${topLocVol.rate.toFixed(1)}%).`
        : '';
    insights.push({
      category: 'Location Footprint',
      headline: `${topLocRate.label} exhibits the highest regional attrition rate (${topLocRate.rate.toFixed(1)}%)`,
      detail: `${topLocRate.label} recorded ${topLocRate.exits} exits out of ${topLocRate.total} employees, compared with ${lowLocRate.label} at ${lowLocRate.rate.toFixed(1)}% (${lowLocRate.exits}/${lowLocRate.total}).${volNote}`,
      metricCallout: `${topLocRate.label}: ${topLocRate.rate.toFixed(1)}%`,
    });
  }

  // Insight D: Overtime association (explicitly distinguishing correlation from causation)
  const otYes = b.overtime.find((x) => x.label === 'Yes');
  const otNo = b.overtime.find((x) => x.label === 'No');
  let otGap = 0;
  if (otYes && otNo && otYes.total > 0 && otNo.total > 0 && kpis.totalExits > 0) {
    otGap = round2(otYes.rate - otNo.rate);
    insights.push({
      category: 'Workload & Overtime Correlation',
      headline: `Overtime is associated with a ${Math.abs(otGap).toFixed(1)} pp ${otGap >= 0 ? 'higher' : 'lower'} attrition rate`,
      detail: `Employees working regular overtime exited at ${otYes.rate.toFixed(1)}% (${otYes.exits}/${otYes.total}) compared with ${otNo.rate.toFixed(1)}% (${otNo.exits}/${otNo.total}) among non-overtime peers. This reflects a strong statistical correlation rather than proven direct causation, signaling a priority area for workload review.`,
      metricCallout: `${otGap >= 0 ? '+' : ''}${otGap.toFixed(1)} pp gap`,
    });
  }

  // Insight E: Exit reasons cited in separation records
  if (b.exitReasons.length > 0) {
    const topReasons = b.exitReasons.slice(0, 3);
    const combinedShare = round2(topReasons.reduce((sum, r) => sum + r.sharePct, 0));
    const reasonSummary = topReasons
      .map((r) => `${r.reason} (${r.count}, ${r.sharePct.toFixed(1)}%)`)
      .join(', ');
    insights.push({
      category: 'Reported Exit Reasons',
      headline: `Top ${topReasons.length} cited exit reasons account for ${combinedShare.toFixed(1)}% of exits`,
      detail: `In documented separation records, the most frequently cited themes are ${reasonSummary}. Self-reported exit reasons highlight recurring employee concerns that warrant qualitative follow-up alongside quantitative monitoring.`,
      metricCallout: `${topReasons[0].reason}`,
    });
  }

  // Insight F: Satisfaction & Performance Rating associations
  const lowSatRows = filtered.filter((r) => r.jobSatisfaction !== null && r.jobSatisfaction <= 2);
  const highSatRows = filtered.filter((r) => r.jobSatisfaction !== null && r.jobSatisfaction >= 3);
  const lowSatExits = lowSatRows.filter((r) => r.attrition === 'Yes').length;
  const highSatExits = highSatRows.filter((r) => r.attrition === 'Yes').length;
  const lowSatRate = lowSatRows.length > 0 ? round2((lowSatExits / lowSatRows.length) * 100) : null;
  const highSatRate = highSatRows.length > 0 ? round2((highSatExits / highSatRows.length) * 100) : null;

  const highPerfRows = filtered.filter(
    (r) => r.performanceRating !== null && r.performanceRating >= 4,
  );
  const highPerfExits = highPerfRows.filter((r) => r.attrition === 'Yes').length;
  const highPerfRate =
    highPerfRows.length > 0 ? round2((highPerfExits / highPerfRows.length) * 100) : null;

  if (lowSatRate !== null && highSatRate !== null && kpis.totalExits > 0) {
    const perfAppend =
      highPerfRate !== null
        ? ` Additionally, high-performing employees (ratings 4–5) exited at ${highPerfRate.toFixed(1)}% (${highPerfExits}/${highPerfRows.length}), showing that turnover is not limited to lower appraisal tiers.`
        : '';
    insights.push({
      category: 'Satisfaction & Performance Association',
      headline: `Lower job satisfaction (ratings 1–2) correlates with ${lowSatRate.toFixed(1)}% attrition`,
      detail: `Employees reporting Job Satisfaction scores of 1 or 2 exited at ${lowSatRate.toFixed(1)}% (${lowSatExits}/${lowSatRows.length}) versus ${highSatRate.toFixed(1)}% (${highSatExits}/${highSatRows.length}) among scores 3–5. While associative rather than causal, sentiment scores track closely with exit rates.${perfAppend}`,
      metricCallout: `${lowSatRate.toFixed(1)}% vs. ${highSatRate.toFixed(1)}%`,
    });
  }

  // 3. RECOMMENDED ACTIONS (3 practical, data-grounded HR recommendations aligned to observed signals)
  const actions = buildPrioritizedActions(
    filtered,
    kpis,
    deptsByRate,
    levelsByRate,
    locsByRate,
    b.exitReasons,
    otYes,
    otNo,
    otGap,
    lowSatRate,
    highSatRate,
    highPerfRate,
  );

  // 4. SUCCESS METRICS (5 measurable HR tracking indicators calculated from active filtered dataset)
  const successMetrics = buildSuccessMetrics(filtered, kpis, otYes, otNo, otGap, lowSatRate);

  return {
    scopeLabel,
    isFiltered,
    totalHeadcount: kpis.totalHeadcount,
    totalExits: kpis.totalExits,
    attritionRate: kpis.attritionRate,
    contextLead,
    contextDetails,
    insights,
    actions,
    successMetrics,
    methodologyNote,
  };
}

function buildSuccessMetrics(
  filtered: EmployeeRecord[],
  kpis: KpiSummary,
  otYes: CategoryMetric | undefined,
  otNo: CategoryMetric | undefined,
  otGap: number,
  lowSatRate: number | null,
): StorySuccessMetric[] {
  const retentionRate =
    kpis.totalHeadcount > 0 ? round2((kpis.activeHeadcount / kpis.totalHeadcount) * 100) : 0;
  const voluntaryAttritionRate =
    kpis.totalHeadcount > 0 ? round2((kpis.voluntaryExits / kpis.totalHeadcount) * 100) : 0;
  const voluntaryShareOfExits =
    kpis.totalExits > 0 ? round2((kpis.voluntaryExits / kpis.totalExits) * 100) : 0;

  const satScores = filtered
    .map((r) => r.jobSatisfaction)
    .filter((v): v is number => v !== null && Number.isFinite(v));
  const avgSat =
    satScores.length > 0
      ? round2(satScores.reduce((sum, v) => sum + v, 0) / satScores.length)
      : null;
  const favorableSatCount = satScores.filter((v) => v >= 4).length;
  const favorableSatPct =
    satScores.length > 0 ? round2((favorableSatCount / satScores.length) * 100) : null;

  const targetOverall = round2(Math.max(8, kpis.attritionRate - Math.max(3, kpis.attritionRate * 0.18)));
  const targetVoluntary = round2(
    Math.max(6, voluntaryAttritionRate - Math.max(2.5, voluntaryAttritionRate * 0.2)),
  );
  const targetRetention = round2(Math.min(96, 100 - targetOverall));

  const metrics: StorySuccessMetric[] = [
    {
      label: 'Overall Attrition Rate',
      currentValue: `${kpis.attritionRate.toFixed(2)}%`,
      benchmark: `${kpis.totalExits.toLocaleString()} exited of ${kpis.totalHeadcount.toLocaleString()} employees`,
      target:
        kpis.totalExits > 0
          ? `Reduce toward <= ${targetOverall.toFixed(1)}% within 2–4 quarters`
          : 'Maintain below 5.0% over the next 2 quarters',
      cadence: 'Monthly HR scorecard',
    },
    {
      label: 'Voluntary Attrition Rate',
      currentValue: `${voluntaryAttritionRate.toFixed(2)}%`,
      benchmark:
        kpis.totalExits > 0
          ? `${kpis.voluntaryExits.toLocaleString()} voluntary exits (${voluntaryShareOfExits.toFixed(1)}% of all exits)`
          : '0 voluntary exits recorded in active slice',
      target:
        kpis.voluntaryExits > 0
          ? `Lower voluntary rate toward <= ${targetVoluntary.toFixed(1)}% over next 2 quarters`
          : 'Keep voluntary resignations below 4.0% annualized',
      cadence: 'Monthly exit review',
    },
    {
      label: 'Employee Retention Rate',
      currentValue: `${retentionRate.toFixed(2)}%`,
      benchmark: `${kpis.activeHeadcount.toLocaleString()} retained of ${kpis.totalHeadcount.toLocaleString()} employees`,
      target:
        kpis.totalExits > 0
          ? `Lift active retention from ${retentionRate.toFixed(1)}% toward >= ${targetRetention.toFixed(1)}%`
          : 'Sustain >= 95.0% cohort retention',
      cadence: 'Quarterly workforce review',
    },
    {
      label: 'Overtime-Related Attrition',
      currentValue: otYes ? `${otYes.rate.toFixed(2)}%` : 'N/A',
      benchmark:
        otYes && otNo
          ? `OT Yes: ${otYes.exits}/${otYes.total} vs. OT No: ${otNo.rate.toFixed(1)}% (${otGap >= 0 ? '+' : ''}${otGap.toFixed(1)} pp gap)`
          : otYes
            ? `${otYes.exits} exited of ${otYes.total} overtime employees`
            : 'Overtime column not populated in active view',
      target:
        otYes && otNo && otGap > 0
          ? `Narrow overtime gap by >= 40% (toward ${round2(Math.max(otNo.rate, otYes.rate - otGap * 0.4)).toFixed(1)}%) and reduce overtime hours`
          : 'Keep overtime cohort attrition aligned within 3 pp of non-overtime peers',
      cadence: 'Monthly workload & shift audit',
    },
    {
      label: 'Employee Satisfaction Scores',
      currentValue: avgSat !== null ? `${avgSat.toFixed(2)} / 5.0` : 'N/A',
      benchmark:
        avgSat !== null && favorableSatPct !== null
          ? `${favorableSatPct.toFixed(1)}% rate 4–5${lowSatRate !== null ? ` · Ratings 1–2 exit at ${lowSatRate.toFixed(1)}%` : ''}`
          : 'Job_Satisfaction column not populated in active view',
      target:
        avgSat !== null
          ? `Raise mean score from ${avgSat.toFixed(2)} toward >= ${Math.min(4.5, round2(avgSat + 0.4)).toFixed(2)} / 5.0 and lift 4–5 share by +10 pp`
          : 'Establish quarterly pulse baseline (>= 85% response rate)',
      cadence: 'Quarterly engagement pulse',
    },
  ];

  return metrics;
}

function buildPrioritizedActions(
  filtered: EmployeeRecord[],
  kpis: KpiSummary,
  deptsByRate: CategoryMetric[],
  levelsByRate: CategoryMetric[],
  locsByRate: CategoryMetric[],
  exitReasons: ExitReasonMetric[],
  otYes: CategoryMetric | undefined,
  otNo: CategoryMetric | undefined,
  otGap: number,
  lowSatRate: number | null,
  highSatRate: number | null,
  highPerfRate: number | null,
): StoryAction[] {
  const topDept = deptsByRate[0];
  const secondDept = deptsByRate[1];
  const topLevel = levelsByRate[0];
  const topLoc = locsByRate[0];

  const payReason = exitReasons.find((r) => r.reason.toLowerCase().includes('pay'));
  const mgrReason = exitReasons.find((r) => r.reason.toLowerCase().includes('manager'));
  const wlbReason = exitReasons.find((r) => r.reason.toLowerCase().includes('work-life'));
  const growthReason = exitReasons.find((r) => r.reason.toLowerCase().includes('growth'));

  const lowMgrRows = filtered.filter((r) => r.managerRating !== null && r.managerRating <= 2);
  const lowMgrExits = lowMgrRows.filter((r) => r.attrition === 'Yes').length;
  const lowMgrRate = lowMgrRows.length > 0 ? round2((lowMgrExits / lowMgrRows.length) * 100) : null;

  const lowWlbRows = filtered.filter((r) => r.workLifeBalance !== null && r.workLifeBalance <= 2);
  const lowWlbExits = lowWlbRows.filter((r) => r.attrition === 'Yes').length;
  const lowWlbRate = lowWlbRows.length > 0 ? round2((lowWlbExits / lowWlbRows.length) * 100) : null;

  if (kpis.totalExits === 0) {
    return [
      {
        priority: 'Priority 01',
        title: 'Review Workload and Overtime Patterns Proactively',
        targetGroup: `${topDept ? topDept.label : 'Active cohort'} (${kpis.totalHeadcount} retained employees)`,
        evidence: `0 exits are recorded across ${kpis.totalHeadcount} employees in the active view (0.00% attrition)${otYes ? `, with ${otYes.total} employee(s) currently logged on regular overtime` : ''}.`,
        plan: 'Audit team schedules and document repeatable workload-balancing and shift-coverage practices from this high-retention cohort before overtime pressure builds.',
        successMetric:
          'Keep overtime incidence below 15% of headcount and maintain 0–5% attrition over the next two quarters.',
      },
      {
        priority: 'Priority 02',
        title: 'Strengthen Manager Support and Employee Engagement',
        targetGroup: `People managers and teams in ${topDept ? topDept.label : 'this cohort'}`,
        evidence:
          'Structured stay interviews and regular manager check-ins are associated with stronger sustained engagement and early risk detection.',
        plan: 'Conduct stay interviews with retained staff, run short quarterly engagement pulses, and share effective coaching practices across adjacent departments.',
        successMetric:
          'Achieve >= 85% quarterly pulse participation and maintain >= 75% favorable job satisfaction (ratings 4–5).',
      },
      {
        priority: 'Priority 03',
        title: 'Review Compensation and Career Growth Opportunities',
        targetGroup: `${topLevel ? topLevel.label : 'All career bands'} within this scope`,
        evidence:
          'Transparent progression criteria and periodic pay-band checks help sustain long-term retention across career tiers.',
        plan: 'Conduct annual pay-band benchmarking and semi-annual career-mapping conversations so retained employees see clear internal growth pathways.',
        successMetric:
          'Complete individual development plans for >= 90% of employees within 6 months and sustain >= 95% annual retention.',
      },
    ];
  }

  const highChurnDepts =
    secondDept && secondDept.rate >= kpis.attritionRate
      ? `${topDept.label} (${topDept.rate.toFixed(1)}%) and ${secondDept.label} (${secondDept.rate.toFixed(1)}%)`
      : topDept
        ? `${topDept.label} (${topDept.rate.toFixed(1)}%)`
        : 'higher-attrition departments';

  // Recommendation 1: Workload and overtime patterns
  const targetOtRate =
    otYes && otNo
      ? round2(Math.max(otNo.rate, otYes.rate - Math.max(5, Math.max(0, otGap) * 0.4)))
      : round2(Math.max(10, kpis.attritionRate - 4));

  const workloadEvidenceParts: string[] = [];
  if (otYes && otNo) {
    workloadEvidenceParts.push(
      `Overtime is associated with ${otYes.rate.toFixed(1)}% attrition (${otYes.exits}/${otYes.total}) compared with ${otNo.rate.toFixed(1)}% (${otNo.exits}/${otNo.total}) among non-overtime peers (${otGap >= 0 ? '+' : ''}${otGap.toFixed(1)} pp)`,
    );
  }
  if (topDept) {
    workloadEvidenceParts.push(`highest department attrition is observed in ${highChurnDepts}`);
  }
  if (wlbReason) {
    workloadEvidenceParts.push(
      `Work-life balance is cited in ${wlbReason.count} exits (${wlbReason.sharePct.toFixed(1)}%)`,
    );
  } else if (lowWlbRate !== null && lowWlbRows.length > 0) {
    workloadEvidenceParts.push(
      `low work-life balance ratings (1–2) show ${lowWlbRate.toFixed(1)}% attrition (${lowWlbExits}/${lowWlbRows.length})`,
    );
  }

  const actionWorkload: StoryAction = {
    priority: 'Priority 01',
    title: 'Review Workload and Overtime Patterns in High-Attrition Departments',
    targetGroup: `${topDept ? (secondDept && secondDept.rate >= kpis.attritionRate ? `${topDept.label} & ${secondDept.label}` : topDept.label) : 'High-attrition departments'} teams with recurring overtime`,
    evidence: `${workloadEvidenceParts.join('; ')}. While associative rather than causal, workload pressure consistently co-occurs with elevated exit rates.`,
    plan: 'Audit shift allocations and recurring overtime spikes in higher-attrition departments, introduce team-level workload caps, cross-train backup capacity for peak queues, and expand structured recovery time or flexible scheduling where role design permits.',
    successMetric: otYes
      ? `Reduce overtime-cohort attrition from ${otYes.rate.toFixed(1)}% toward ${targetOtRate.toFixed(1)}% within 2 quarters and lower recurring overtime incidence by >= 20% in ${topDept ? topDept.label : 'priority units'}.`
      : `Lower attrition in ${topDept ? topDept.label : 'priority departments'} by >= 4 percentage points within 2 quarters and improve Work-Life Balance scores (ratings 4–5) by +10 pp.`,
  };

  // Recommendation 2: Manager support and employee engagement
  const targetMgrRate =
    lowMgrRate !== null
      ? round2(Math.max(kpis.attritionRate - 2, lowMgrRate - 6))
      : round2(Math.max(10, kpis.attritionRate - 4));

  const mgrEvidenceParts: string[] = [];
  if (mgrReason) {
    mgrEvidenceParts.push(
      `Manager relationship is cited in ${mgrReason.count} exits (${mgrReason.sharePct.toFixed(1)}% of recorded departures)`,
    );
  }
  if (lowMgrRate !== null && lowMgrRows.length > 0) {
    mgrEvidenceParts.push(
      `employees rating manager support 1–2 show ${lowMgrRate.toFixed(1)}% attrition (${lowMgrExits}/${lowMgrRows.length})`,
    );
  }
  if (lowSatRate !== null && highSatRate !== null) {
    mgrEvidenceParts.push(
      `lower job satisfaction (ratings 1–2) is associated with ${lowSatRate.toFixed(1)}% attrition versus ${highSatRate.toFixed(1)}% for ratings 3–5`,
    );
  }
  if (mgrEvidenceParts.length === 0) {
    mgrEvidenceParts.push(
      `voluntary departures represent ${round2((kpis.voluntaryExits / kpis.totalExits) * 100).toFixed(1)}% of exits (${kpis.voluntaryExits}/${kpis.totalExits}) in this selection`,
    );
  }

  const actionManager: StoryAction = {
    priority: 'Priority 02',
    title: 'Improve Manager Support and Employee Engagement',
    targetGroup: `People managers and low-satisfaction teams in ${topDept ? topDept.label : 'priority units'}${topLoc ? ` and ${topLoc.label}` : ''}`,
    evidence: `${mgrEvidenceParts.join('; ')}. These observed patterns highlight manager coaching and engagement follow-up as high-leverage retention areas.`,
    plan: 'Deploy structured bi-weekly 1:1 coaching guides, run brief quarterly engagement pulse surveys paired with anonymized team action plans, host skip-level listening sessions, and deliver targeted people-management enablement for frontline managers.',
    successMetric: `Lift favorable Job Satisfaction and Manager Rating scores (4–5) by +10 to +15 percentage points within 6 months and reduce low-rating cohort attrition toward ${targetMgrRate.toFixed(1)}%.`,
  };

  // Recommendation 3: Compensation and career growth opportunities
  const payGrowthEvidenceParts: string[] = [];
  if (payReason) {
    payGrowthEvidenceParts.push(
      `Better pay is cited in ${payReason.count} exits (${payReason.sharePct.toFixed(1)}%)`,
    );
  }
  if (growthReason) {
    payGrowthEvidenceParts.push(
      `Career growth is cited in ${growthReason.count} exits (${growthReason.sharePct.toFixed(1)}%)`,
    );
  }
  if (topLevel && topLevel.exits > 0) {
    payGrowthEvidenceParts.push(
      `${topLevel.label} shows ${topLevel.rate.toFixed(1)}% attrition (${topLevel.exits}/${topLevel.total})`,
    );
  }
  if (highPerfRate !== null) {
    payGrowthEvidenceParts.push(
      `high performers (ratings 4–5) exited at ${highPerfRate.toFixed(1)}%`,
    );
  }
  if (kpis.avgTenureExits !== null) {
    payGrowthEvidenceParts.push(
      `exiting employees averaged ${kpis.avgTenureExits.toFixed(2)} years of tenure`,
    );
  }

  const targetPayShare = payReason ? Math.max(8, Math.round(payReason.sharePct * 0.65)) : 12;
  const actionCompGrowth: StoryAction = {
    priority: 'Priority 03',
    title: 'Review Compensation and Career Growth Opportunities',
    targetGroup: `${topLevel ? topLevel.label : 'Frontline bands'} and high-performing roles across ${topDept ? topDept.label : 'key departments'}`,
    evidence: `${payGrowthEvidenceParts.join('; ')}. Observed exit themes suggest employees frequently weigh external pay competitiveness and visible advancement milestones.`,
    plan: 'Benchmark base CTC and variable pay bands against local market medians for high-attrition roles, publish transparent promotion criteria per career band, open internal mobility pathways, and schedule structured 12- and 24-month career-growth reviews.',
    successMetric: payReason
      ? `Reduce "Better pay" share of exits from ${payReason.sharePct.toFixed(1)}% to <= ${targetPayShare}%, fill >= 25% of mid-level roles internally, and improve high-performer (ratings 4–5) retention by >= 5 pp.`
      : `Improve overall retention by >= 4 percentage points over two appraisal cycles and fill >= 25% of open L2/L3 roles through internal mobility.`,
  };

  return [actionWorkload, actionManager, actionCompGrowth];
}
