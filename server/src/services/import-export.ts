import crypto from 'node:crypto';
import {
  normalizeText,
  type ImportMode,
  type ImportResult,
  type UserMug,
} from '@starbucks-mug-tracker/shared';
import type { AppDatabase } from '../db/connection.js';
import { mapUserMugRow, validateCreateMug } from '../db/mappers.js';

const CSV_HEADERS = [
  'name',
  'level',
  'series',
  'size',
  'countryCode',
  'countryName',
  'stateCode',
  'stateName',
  'city',
  'latitude',
  'longitude',
  'quantity',
  'acquiredDate',
  'notes',
  'catalogId',
] as const;

export function exportJson(db: AppDatabase): { exportedAt: string; mugs: UserMug[] } {
  const mugs = db
    .prepare('SELECT * FROM user_mugs ORDER BY country_name ASC, name ASC')
    .all()
    .map(mapUserMugRow);
  return {
    exportedAt: new Date().toISOString(),
    mugs,
  };
}

function escapeCsvCell(value: string | number | null | undefined): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportCsv(db: AppDatabase): string {
  const mugs = db
    .prepare('SELECT * FROM user_mugs ORDER BY country_name ASC, name ASC')
    .all()
    .map(mapUserMugRow);

  const lines = [CSV_HEADERS.join(',')];
  for (const mug of mugs) {
    lines.push(
      [
        mug.name,
        mug.level,
        mug.series,
        mug.size,
        mug.countryCode,
        mug.countryName,
        mug.stateCode,
        mug.stateName,
        mug.city,
        mug.latitude,
        mug.longitude,
        mug.quantity,
        mug.acquiredDate,
        mug.notes,
        mug.catalogId,
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }
  return `${lines.join('\r\n')}\r\n`;
}

export function parseCsv(text: string): Record<string, string>[] {
  const clean = text.replace(/^\uFEFF/, '');
  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (inQuotes) {
      if (ch === '"') {
        if (clean[i + 1] === '"') {
          field += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (clean[i + 1] === '\n') {
        i += 1;
      }
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  const nonEmptyRows = rows.filter((r) => r.some((cell) => cell.trim() !== ''));
  if (nonEmptyRows.length === 0) return [];

  const headers = nonEmptyRows[0].map((h) => h.trim());
  const records: Record<string, string>[] = [];
  for (let i = 1; i < nonEmptyRows.length; i += 1) {
    const record: Record<string, string> = {};
    for (let j = 0; j < headers.length; j += 1) {
      if (headers[j]) {
        record[headers[j]] = nonEmptyRows[i][j] ?? '';
      }
    }
    records.push(record);
  }
  return records;
}

function dedupeKey(item: {
  level: string;
  name: string;
  countryCode: string;
  series: string;
  size: string;
}): string {
  return [
    item.level,
    normalizeText(item.name),
    item.countryCode.toUpperCase(),
    normalizeText(item.series),
    normalizeText(item.size),
  ].join('|');
}

export function importMugs(
  db: AppDatabase,
  rawItems: unknown[],
  mode: ImportMode,
): ImportResult {
  if (!Array.isArray(rawItems)) {
    throw new Error('Import payload must be an array of mugs.');
  }

  const validated = rawItems.map((raw, idx) => {
    const res = validateCreateMug(raw);
    if (!res.ok) {
      throw new Error(`Invalid mug at row ${idx + 1}: ${res.error}`);
    }
    return res.data;
  });

  const existingCatalogIds = new Set(
    (db.prepare('SELECT id FROM catalog_mugs').all() as Array<{ id: string }>).map((r) => r.id),
  );

  let added = 0;
  let skipped = 0;

  db.exec('BEGIN');
  try {
    if (mode === 'replace') {
      db.exec('DELETE FROM user_mugs');
    }

    const existingMugs = db.prepare('SELECT * FROM user_mugs').all().map(mapUserMugRow);
    const seenKeys = new Set(existingMugs.map((m) => dedupeKey(m)));

    const insertStmt = db.prepare(`
      INSERT INTO user_mugs (
        id, catalog_id, name, level, series, size,
        country_code, country_name, state_code, state_name, city,
        latitude, longitude, quantity, acquired_date, notes,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const now = new Date().toISOString();
    for (const item of validated) {
      const key = dedupeKey(item);
      if (seenKeys.has(key)) {
        skipped += 1;
        continue;
      }
      seenKeys.add(key);

      const safeCatalogId =
        item.catalogId && existingCatalogIds.has(item.catalogId) ? item.catalogId : null;

      insertStmt.run(
        crypto.randomUUID(),
        safeCatalogId,
        item.name,
        item.level,
        item.series,
        item.size,
        item.countryCode,
        item.countryName,
        item.stateCode ?? null,
        item.stateName ?? null,
        item.city ?? null,
        item.latitude,
        item.longitude,
        item.quantity ?? 1,
        item.acquiredDate ?? null,
        item.notes ?? '',
        now,
        now,
      );
      added += 1;
    }

    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }

  const countRow = db.prepare('SELECT COUNT(*) as c FROM user_mugs').get() as { c: number };
  return {
    mode,
    added,
    skipped,
    totalAfter: countRow.c,
  };
}
