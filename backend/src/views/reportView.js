export function renderReport(report) {
  if (!report) return null;
  return {
    id: String(report._id),
    title: report.title,
    number: report.number ?? null,
    periodStart: report.periodStart ?? null,
    periodEnd: report.periodEnd ?? null,
    issuedAt: report.issuedAt ?? null,
    sourceUrl: report.sourceUrl,
    resultsCount: report.resultsCount,
  };
}

export function renderReportPage({ items, total, page, limit }) {
  return {
    items: items.map(renderReport),
    page,
    limit,
    total,
    pages: Math.max(1, Math.ceil(total / limit)),
  };
}

export function renderSummary({ total, counts, lastReport, report }) {
  return { total, counts, lastReport: renderReport(lastReport), report: renderReport(report) };
}
