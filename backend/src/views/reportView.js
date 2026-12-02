export function renderReport(report) {
  if (!report) return null;
  return {
    id: String(report._id),
    title: report.title,
    issuedAt: report.issuedAt ?? null,
    sourceUrl: report.sourceUrl,
    resultsCount: report.resultsCount,
  };
}

export function renderSummary({ total, counts, lastReport }) {
  return { total, counts, lastReport: renderReport(lastReport) };
}
