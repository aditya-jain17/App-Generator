import type { FieldDef } from "@app/shared";
import type { DataStore, RecordData } from "./store";

type CsvImportRowResult = {
  rowNumber: number;
  success: boolean;
  id?: string;
  errors?: string[];
};

export type CsvImportResult = {
  totalRows: number;
  successCount: number;
  failureCount: number;
  rows: CsvImportRowResult[];
};

function splitCsvLine(line: string): string[] {
  const values: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];

    if (ch === '"') {
      const next = line[i + 1];
      if (inQuotes && next === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }

    if (ch === "," && !inQuotes) {
      values.push(current.trim());
      current = "";
      continue;
    }

    current += ch;
  }

  values.push(current.trim());
  return values.map((v) => v.replace(/^"|"$/g, "").trim());
}

function parseCsv(csvText: string): { headers: string[]; rows: string[][] } {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  if (lines.length < 2) {
    throw new Error("CSV must include header and at least one data row");
  }

  const headers = splitCsvLine(lines[0]);
  const rows = lines.slice(1).map(splitCsvLine);
  return { headers, rows };
}

function validateValue(field: FieldDef, value: string): string[] {
  const errors: string[] = [];
  const trimmed = value.trim();

  if (field.required && !trimmed) {
    errors.push(`Field '${field.name}' is required`);
    return errors;
  }

  if (!trimmed) {
    return errors;
  }

  if (field.type === "email") {
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
    if (!ok) errors.push(`Field '${field.name}' must be a valid email`);
  }

  if (field.type === "enum" && field.options && field.options.length > 0) {
    if (!field.options.includes(trimmed)) {
      errors.push(`Field '${field.name}' must be one of: ${field.options.join(", ")}`);
    }
  }

  return errors;
}

function coerceValue(field: FieldDef, value: string): unknown {
  const trimmed = value.trim();
  if (!trimmed) return undefined;

  if (field.type === "number") {
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : trimmed;
  }

  if (field.type === "boolean") {
    if (trimmed.toLowerCase() === "true") return true;
    if (trimmed.toLowerCase() === "false") return false;
  }

  return trimmed;
}

export async function importCsvToModel({
  csvText,
  fields,
  store,
  modelName,
}: {
  csvText: string;
  fields: FieldDef[];
  store: DataStore;
  modelName: string;
}): Promise<CsvImportResult> {
  const { headers, rows } = parseCsv(csvText);
  const fieldMap = new Map(fields.map((f) => [f.name.toLowerCase(), f]));

  const mappedFields = headers.map((header) => fieldMap.get(header.toLowerCase()) ?? null);
  const results: CsvImportRowResult[] = [];

  for (let rowIdx = 0; rowIdx < rows.length; rowIdx += 1) {
    const csvRow = rows[rowIdx];
    const errors: string[] = [];
    const payload: RecordData = {};

    for (let colIdx = 0; colIdx < headers.length; colIdx += 1) {
      const field = mappedFields[colIdx];
      if (!field) continue;

      const rawValue = csvRow[colIdx] ?? "";
      const fieldErrors = validateValue(field, rawValue);
      errors.push(...fieldErrors);

      const coerced = coerceValue(field, rawValue);
      if (coerced !== undefined) {
        payload[field.name] = coerced;
      }
    }

    for (const field of fields) {
      if (!field.required) continue;
      const present = payload[field.name] !== undefined && String(payload[field.name]).trim() !== "";
      if (!present) {
        errors.push(`Field '${field.name}' is required`);
      }
    }

    if (errors.length > 0) {
      results.push({ rowNumber: rowIdx + 2, success: false, errors: Array.from(new Set(errors)) });
      continue;
    }

    const created = await store.create(modelName, payload, fields);
    results.push({ rowNumber: rowIdx + 2, success: true, id: String(created.id ?? "") });
  }

  const successCount = results.filter((r) => r.success).length;
  const failureCount = results.length - successCount;

  return {
    totalRows: results.length,
    successCount,
    failureCount,
    rows: results,
  };
}
