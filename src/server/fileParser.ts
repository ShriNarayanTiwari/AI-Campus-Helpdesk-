import JSZip from 'jszip';
import mammoth from 'mammoth';
import * as XLSX from 'xlsx';
import { extractText } from 'unpdf';
import { validateArchiveEntryPath, validateCampusPackage } from '../lib/campusPackage';
import type { ParsedImportFile } from '../types/platform';

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB per upload
export const MAX_ZIP_FILES = 25;
export const MAX_ZIP_UNCOMPRESSED_BYTES = 20 * 1024 * 1024; // 20 MB total uncompressed
const MAX_TEXT_PER_FILE = 18000;

const BLOCKED_EXTENSIONS = new Set([
  'exe',
  'bat',
  'cmd',
  'sh',
  'bash',
  'ps1',
  'vbs',
  'js',
  'mjs',
  'cjs',
  'ts',
  'dll',
  'so',
  'dylib',
  'msi',
  'com',
  'scr',
  'jar',
  'php',
  'py',
  'rb',
  'pl',
  'html',
  'htm',
  'svg',
]);

const SUPPORTED_EXTENSIONS = new Set(['zip', 'pdf', 'docx', 'txt', 'md', 'markdown', 'csv', 'xlsx', 'xls', 'json']);

function getExtension(fileName: string): string {
  const base = fileName.split(/[\\/]/).pop() || fileName;
  const idx = base.lastIndexOf('.');
  if (idx <= 0 || idx === base.length - 1) return '';
  return base.slice(idx + 1).toLowerCase();
}

async function parseSingleFileBuffer(fileName: string, buffer: Buffer): Promise<ParsedImportFile> {
  const pathCheck = validateArchiveEntryPath(fileName);
  const ext = getExtension(fileName);

  if (!pathCheck.safe) {
    return {
      fileName,
      extension: ext,
      sizeBytes: buffer.length,
      status: 'rejected_unsafe',
      reason: pathCheck.reason || 'Unsafe file path rejected.',
    };
  }

  if (BLOCKED_EXTENSIONS.has(ext)) {
    return {
      fileName,
      extension: ext,
      sizeBytes: buffer.length,
      status: 'rejected_unsafe',
      reason: `Executable or script file type (.${ext}) is blocked for security.`,
    };
  }

  if (!SUPPORTED_EXTENSIONS.has(ext)) {
    return {
      fileName,
      extension: ext || 'unknown',
      sizeBytes: buffer.length,
      status: 'unsupported',
      reason: `File format ".${ext || 'unknown'}" is not supported. Supported formats: ZIP, PDF, DOCX, TXT, MD, CSV, XLSX, JSON.`,
    };
  }

  try {
    if (ext === 'txt' || ext === 'md' || ext === 'markdown') {
      const text = buffer.toString('utf8').replace(/\0/g, '').trim();
      return {
        fileName,
        extension: ext,
        sizeBytes: buffer.length,
        status: text.length > 0 ? 'parsed' : 'failed',
        reason: text.length === 0 ? 'File is empty.' : undefined,
        extractedText: text.slice(0, MAX_TEXT_PER_FILE),
        detectedType: 'document',
      };
    }

    if (ext === 'json') {
      const raw = buffer.toString('utf8').trim();
      const parsed = JSON.parse(raw);
      const schemaCheck = validateCampusPackage(parsed);
      return {
        fileName,
        extension: ext,
        sizeBytes: buffer.length,
        status: 'parsed',
        structuredJson: parsed,
        extractedText: raw.slice(0, MAX_TEXT_PER_FILE),
        detectedType: schemaCheck.valid ? 'campus_package' : 'document',
        reason: schemaCheck.valid
          ? 'Valid Campus Assist package v1.0 detected.'
          : 'Parsed as JSON data (not a full v1.0 CampusPackage manifest).',
      };
    }

    if (ext === 'csv' || ext === 'xlsx' || ext === 'xls') {
      const workbook = XLSX.read(buffer, { type: 'buffer' });
      const sheetNames = workbook.SheetNames || [];
      if (sheetNames.length === 0) {
        return {
          fileName,
          extension: ext,
          sizeBytes: buffer.length,
          status: 'failed',
          reason: 'Spreadsheet contains no worksheets.',
        };
      }
      const allRows: Record<string, unknown>[] = [];
      const textParts: string[] = [];
      for (const name of sheetNames.slice(0, 4)) {
        const sheet = workbook.Sheets[name];
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' }).slice(0, 200);
        allRows.push(...rows);
        const csvPreview = XLSX.utils.sheet_to_csv(sheet).slice(0, 6000);
        textParts.push(`--- Sheet: ${name} (${rows.length} rows) ---\n${csvPreview}`);
      }
      return {
        fileName,
        extension: ext,
        sizeBytes: buffer.length,
        status: 'parsed',
        structuredJson: allRows.slice(0, 250),
        extractedText: textParts.join('\n\n').slice(0, MAX_TEXT_PER_FILE),
        detectedType: 'tabular',
        rowCount: allRows.length,
      };
    }

    if (ext === 'docx') {
      const result = await mammoth.extractRawText({ buffer });
      const text = (result.value || '').trim();
      if (!text) {
        return {
          fileName,
          extension: ext,
          sizeBytes: buffer.length,
          status: 'failed',
          reason: 'DOCX file contained no extractable paragraph text.',
        };
      }
      return {
        fileName,
        extension: ext,
        sizeBytes: buffer.length,
        status: 'parsed',
        extractedText: text.slice(0, MAX_TEXT_PER_FILE),
        detectedType: 'document',
      };
    }

    if (ext === 'pdf') {
      const uint8 = new Uint8Array(buffer);
      const { text } = await extractText(uint8, { mergePages: true });
      const clean = String(text || '').trim();
      if (clean.length < 24) {
        return {
          fileName,
          extension: ext,
          sizeBytes: buffer.length,
          status: 'needs_ocr',
          reason:
            'This PDF appears to be scanned or image-only (little or no embedded text found). OCR is not enabled in this local demo; upload a searchable PDF, DOCX, TXT, or Markdown version.',
          detectedType: 'document',
        };
      }
      return {
        fileName,
        extension: ext,
        sizeBytes: buffer.length,
        status: 'parsed',
        extractedText: clean.slice(0, MAX_TEXT_PER_FILE),
        detectedType: 'document',
      };
    }

    return {
      fileName,
      extension: ext,
      sizeBytes: buffer.length,
      status: 'unsupported',
      reason: 'Unsupported file format.',
    };
  } catch (err) {
    return {
      fileName,
      extension: ext,
      sizeBytes: buffer.length,
      status: 'failed',
      reason: err instanceof Error ? `Could not parse file: ${err.message}` : 'Corrupted or unreadable file.',
    };
  }
}

export async function parseUploadedPayload(
  files: Array<{ originalname: string; buffer: Buffer; size: number }>
): Promise<ParsedImportFile[]> {
  const results: ParsedImportFile[] = [];

  for (const file of files) {
    if (file.size > MAX_UPLOAD_BYTES) {
      results.push({
        fileName: file.originalname,
        extension: getExtension(file.originalname),
        sizeBytes: file.size,
        status: 'rejected_unsafe',
        reason: `File exceeds the ${Math.round(MAX_UPLOAD_BYTES / (1024 * 1024))} MB per-file upload limit.`,
      });
      continue;
    }

    const ext = getExtension(file.originalname);
    if (ext === 'zip') {
      let archive: JSZip;
      try {
        archive = await JSZip.loadAsync(file.buffer);
      } catch {
        results.push({
          fileName: file.originalname,
          extension: 'zip',
          sizeBytes: file.size,
          status: 'failed',
          reason: 'Corrupted or invalid ZIP archive.',
        });
        continue;
      }

      const entries = Object.values(archive.files).filter((e) => !e.dir);
      let processedCount = 0;
      let totalUncompressed = 0;

      for (const entry of entries) {
        // Inspect unsafeOriginalName first because JSZip normalizes ../ out of entry.name
        const rawPath = (entry as unknown as { unsafeOriginalName?: string }).unsafeOriginalName || entry.name;

        // Skip harmless macOS metadata resource forks
        if (rawPath.startsWith('__MACOSX/') || rawPath.endsWith('/.DS_Store') || rawPath === '.DS_Store') {
          continue;
        }

        const pathCheck = validateArchiveEntryPath(rawPath);
        if (!pathCheck.safe) {
          results.push({
            fileName: rawPath,
            extension: getExtension(rawPath),
            sizeBytes: 0,
            status: 'rejected_unsafe',
            reason: pathCheck.reason || 'Unsafe archive path blocked.',
          });
          continue;
        }

        processedCount += 1;
        if (processedCount > MAX_ZIP_FILES) {
          results.push({
            fileName: rawPath,
            extension: getExtension(rawPath),
            sizeBytes: 0,
            status: 'rejected_unsafe',
            reason: `ZIP archive exceeds maximum allowed file count (${MAX_ZIP_FILES} files).`,
          });
          continue;
        }

        const buf = await entry.async('nodebuffer');
        totalUncompressed += buf.length;
        if (totalUncompressed > MAX_ZIP_UNCOMPRESSED_BYTES) {
          results.push({
            fileName: rawPath,
            extension: getExtension(rawPath),
            sizeBytes: buf.length,
            status: 'rejected_unsafe',
            reason: `ZIP uncompressed size exceeds ${Math.round(MAX_ZIP_UNCOMPRESSED_BYTES / (1024 * 1024))} MB safety limit.`,
          });
          break;
        }

        const parsedEntry = await parseSingleFileBuffer(rawPath, buf);
        results.push(parsedEntry);
      }

      if (processedCount === 0 && results.length === 0) {
        results.push({
          fileName: file.originalname,
          extension: 'zip',
          sizeBytes: file.size,
          status: 'failed',
          reason: 'ZIP archive did not contain any files.',
        });
      }
    } else {
      const parsed = await parseSingleFileBuffer(file.originalname, file.buffer);
      results.push(parsed);
    }
  }

  return results;
}
