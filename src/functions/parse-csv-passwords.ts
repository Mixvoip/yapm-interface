import type { CsvPasswordRow } from "src/types/Password/CsvPasswordRow";

const EXPECTED_HEADERS = ["title", "username", "password", "target", "external_id", "location", "vault_id", "folder_id"] as const;

const MAX_ROWS = 100;

export type CsvParseError = {
  row: number;
  message: string;
};

export type CsvParseResult = {
  rows: CsvPasswordRow[];
  errors: CsvParseError[];
};

type CsvLineResult = {
  fields: string[];
  malformed: boolean;
};

function parseCsvLine(line: string): CsvLineResult {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];

    if (inQuotes) {
      if (char === '"') {
        if (i + 1 < line.length && line[i + 1] === '"') {
          current += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        current += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ",") {
      fields.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }

  fields.push(current.trim());
  return { fields, malformed: inQuotes };
}

export function parseCsvPasswords(csvString: string): CsvParseResult {
  const rows: CsvPasswordRow[] = [];
  const errors: CsvParseError[] = [];

  const lines = csvString.replace(/^\uFEFF/, "").split(/\r?\n/).filter((line) => line.trim() !== "");

  if (lines.length === 0) {
    errors.push({ row: 0, message: "CSV file is empty." });
    return { rows, errors };
  }

  const headerLine = lines[0] as string;
  const headerFields = parseCsvLine(headerLine).fields.map((h) => h.toLowerCase());
  const expectedStr = EXPECTED_HEADERS.join(",");
  const actualStr = headerFields.join(",");

  if (actualStr !== expectedStr) {
    errors.push({
      row: 1,
      message: `Invalid header. Expected: ${expectedStr} — Got: ${actualStr}`,
    });
    return { rows, errors };
  }

  const dataLines = lines.slice(1);

  if (dataLines.length > MAX_ROWS) {
    errors.push({
      row: 0,
      message: `Too many rows. Maximum is ${MAX_ROWS}, got ${dataLines.length}.`,
    });
    return { rows, errors };
  }

  for (let i = 0; i < dataLines.length; i++) {
    const rowNumber = i + 2; // 1-based, accounting for header
    const lineResult = parseCsvLine(dataLines[i] as string);

    if (lineResult.malformed) {
      errors.push({
        row: rowNumber,
        message: "Malformed CSV: unclosed quoted field.",
      });
      continue;
    }

    const fields = lineResult.fields;

    if (fields.length !== EXPECTED_HEADERS.length) {
      errors.push({
        row: rowNumber,
        message: `Expected ${EXPECTED_HEADERS.length} columns, got ${fields.length}.`,
      });
      continue;
    }

    const title = fields[0] ?? "";
    const username = fields[1] ?? "";
    const password = fields[2] ?? "";
    const target = fields[3] ?? "";
    const externalId = fields[4] ?? "";
    const location = fields[5] ?? "";
    const vaultId = fields[6] ?? "";
    const folderId = fields[7] ?? "";

    const rowErrors: string[] = [];

    if (!title) {
      rowErrors.push("title is required");
    }

    if (!password) {
      rowErrors.push("password is required");
    }

    if (!vaultId) {
      rowErrors.push("vault_id is required");
    }

    if (rowErrors.length > 0) {
      errors.push({
        row: rowNumber,
        message: rowErrors.join(", "),
      });
      continue;
    }

    rows.push({
      title,
      username,
      password,
      target,
      externalId,
      location,
      vaultId,
      folderId,
    });
  }

  return { rows, errors };
}
