const displayValue = (value) => {
  if (value === null || value === undefined) return "";
  if (Array.isArray(value)) return value.join("; ");
  if (typeof value === "boolean") return value ? "Yes" : "No";
  if (value instanceof Date) return value.toISOString();
  return String(value);
};

export const escapeCSVCell = (value) => {
  let text = displayValue(value);
  if (typeof value === "string" && /^\s*[=+\-@]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
};

export const createCSVContent = (report) => {
  const summaryRows = Object.entries(report.summary || {}).map(
    ([key, value]) => [key, displayValue(value)]
  );
  const tableRows = [
    report.columns.map((column) => column.label),
    ...report.rows.map((row) =>
      report.columns.map((column) => displayValue(row[column.key]))
    ),
  ];
  return [
    [report.title],
    [`From ${report.fromDate}`, `To ${report.toDate}`],
    [],
    ["Summary"],
    ...summaryRows,
    [],
    ...tableRows,
  ]
    .map((row) => row.map(escapeCSVCell).join(","))
    .join("\r\n");
};

const escapeXML = (value) =>
  displayValue(value)
    .split("")
    .filter((character) => {
      const code = character.charCodeAt(0);
      return !(
        code <= 8
        || code === 11
        || code === 12
        || (code >= 14 && code <= 31)
      );
    })
    .join("")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

const excelCell = (value, dataType = "string") => {
  if (
    value !== null
    && value !== undefined
    && value !== ""
    && dataType === "number"
    && Number.isFinite(Number(value))
  ) {
    return `<Cell><Data ss:Type="Number">${Number(value)}</Data></Cell>`;
  }
  const text = typeof value === "string" && /^\s*[=+\-@]/.test(value)
    ? `'${value}`
    : displayValue(value);
  return `<Cell><Data ss:Type="String">${escapeXML(text)}</Data></Cell>`;
};

export const createExcelXML = (report) => {
  const summaryRows = Object.entries(report.summary || {}).map(
    ([key, value]) =>
      `<Row>${excelCell(key)}${excelCell(value, typeof value === "number" ? "number" : "string")}</Row>`
  );
  const headerRow = `<Row>${report.columns.map((column) => excelCell(column.label)).join("")}</Row>`;
  const dataRows = report.rows.map((row) =>
    `<Row>${report.columns.map((column) => excelCell(
      row[column.key],
      column.dataType === "number" ? "number" : "string"
    )).join("")}</Row>`
  );

  return `<?xml version="1.0"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="Report">
    <Table>
      <Row>${excelCell(report.title)}</Row>
      <Row>${excelCell(`From ${report.fromDate}`)}${excelCell(`To ${report.toDate}`)}</Row>
      <Row>${excelCell("Summary")}</Row>
      ${summaryRows.join("")}
      ${headerRow}
      ${dataRows.join("")}
    </Table>
  </Worksheet>
</Workbook>`;
};

const download = (content, filename, mimeType) => {
  const blob = new Blob(["\uFEFF", content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

const filenameBase = (report) =>
  `WorkSync_${report.reportType}_${report.fromDate}_to_${report.toDate}`
    .replace(/[^a-zA-Z0-9_-]/g, "_");

export const exportReportCSV = (report) => {
  if (!report || !report.columns || !report.rows) return false;
  download(
    createCSVContent(report),
    `${filenameBase(report)}.csv`,
    "text/csv;charset=utf-8;",
  );
  return true;
};

export const exportReportExcel = (report) => {
  if (!report || !report.columns || !report.rows) return false;
  download(
    createExcelXML(report),
    `${filenameBase(report)}.xls`,
    "application/vnd.ms-excel;charset=utf-8;",
  );
  return true;
};
