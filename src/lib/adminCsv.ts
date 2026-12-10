type CsvValue = string | number | null | undefined;

export function serializeCsv(rows: ReadonlyArray<ReadonlyArray<CsvValue>>) {
  return rows.map(row => row.map(value => {
    if (value == null) return "";
    if (typeof value === "number") return String(value);
    const text = /^[\t\r\n]|^\s*[=+\-@]/.test(value) ? "'" + value : value;
    return '"' + text.replaceAll('"', '""') + '"';
  }).join(",")).join("\r\n") + "\r\n";
}

export function downloadCsv(filename: string, rows: ReadonlyArray<ReadonlyArray<CsvValue>>) {
  const blob = new Blob(["\uFEFF", serializeCsv(rows)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
