export type ExcelColumnType = 'text' | 'code' | 'currency' | 'date' | 'status' | 'number';

export interface ExcelColumn {
  header: string;
  key: string;
  type?: ExcelColumnType;
  minWidth?: number;
  summarize?: boolean;
}

export interface StyledExcelOptions {
  filename: string;
  sheetName: string;
  title: string;
  subtitle?: string;
  columns: ExcelColumn[];
  rows: Record<string, string | number | Date | null | undefined>[];
}

function getExcelColumnLetter(colIndex: number): string {
  let letter = '';
  let n = colIndex;
  while (n > 0) {
    const rem = (n - 1) % 26;
    letter = String.fromCharCode(65 + rem) + letter;
    n = Math.floor((n - 1) / 26);
  }
  return letter;
}

function getStatusColors(rawStatus: string): { fill: string; font: string } | null {
  const s = rawStatus.toUpperCase();
  if (s === 'PAID' || s === 'COMPLETED' || s === 'ACTIVE') {
    return { fill: 'FFDCFCE7', font: 'FF166534' };
  }
  if (s.includes('PARTIAL')) {
    return { fill: 'FFFEF3C7', font: 'FF92400E' };
  }
  if (s === 'OVERDUE' || s === 'UNPAID' || s === 'PENDING' || s === 'FAILED') {
    return { fill: 'FFFEE2E2', font: 'FF991B1B' };
  }
  if (s.includes('WAIVER') || s.includes('DISCOUNT')) {
    return { fill: 'FFDBEAFE', font: 'FF1E40AF' };
  }
  if (s.includes('REFUND')) {
    return { fill: 'FFFCE7F3', font: 'FF9D174D' };
  }
  return null;
}

export async function exportStyledExcel(options: StyledExcelOptions): Promise<void> {
  const ExcelJSModule = await import('exceljs');
  const ExcelJS = (ExcelJSModule.default ?? ExcelJSModule) as typeof import('exceljs');

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'TuitionOS';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(options.sheetName.slice(0, 31), {
    views: [{ state: 'frozen', ySplit: 4 }],
  });

  const colCount = options.columns.length;
  const lastColLetter = getExcelColumnLetter(colCount);

  // Row 1: Title Banner
  sheet.mergeCells(`A1:${lastColLetter}1`);
  const titleCell = sheet.getCell('A1');
  titleCell.value = options.title;
  titleCell.font = { name: 'Calibri', size: 14, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0F172A' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sheet.getRow(1).height = 32;

  // Row 2: Subtitle / Metadata Strip
  sheet.mergeCells(`A2:${lastColLetter}2`);
  const subtitleCell = sheet.getCell('A2');
  const generatedStr = new Date().toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
  subtitleCell.value = options.subtitle
    ? `${options.subtitle}   |   Generated: ${generatedStr}   |   Records: ${options.rows.length}`
    : `Generated: ${generatedStr}   |   Total Records: ${options.rows.length}`;
  subtitleCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF1E3A8A' } };
  subtitleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFEFF6FF' } };
  subtitleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sheet.getRow(2).height = 21;

  // Row 3: Spacer
  sheet.getRow(3).height = 8;

  // Row 4: Table Headers
  const headerRow = sheet.getRow(4);
  headerRow.height = 26;
  options.columns.forEach((col, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = col.header;
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E3A8A' } };
    cell.alignment = {
      vertical: 'middle',
      horizontal:
        col.type === 'currency' || col.type === 'number'
          ? 'right'
          : col.type === 'status' || col.type === 'date' || col.type === 'code'
          ? 'center'
          : 'left',
    };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF1E3A8A' } },
      bottom: { style: 'medium', color: { argb: 'FF0F172A' } },
      left: { style: 'thin', color: { argb: 'FF3B82F6' } },
      right: { style: 'thin', color: { argb: 'FF3B82F6' } },
    };
  });

  // Track max text width per column for auto-sizing
  const maxLengths = options.columns.map((c) => Math.max(c.header.length + 6, c.minWidth ?? 16));

  // Data Rows starting at Row 5
  const startDataRow = 5;
  options.rows.forEach((rowObj, rowIdx) => {
    const excelRow = sheet.getRow(startDataRow + rowIdx);
    excelRow.height = 22;
    const isEven = rowIdx % 2 === 1;

    options.columns.forEach((col, colIdx) => {
      const cell = excelRow.getCell(colIdx + 1);
      const rawVal = rowObj[col.key];

      if (col.type === 'currency') {
        const num = Number(rawVal ?? 0);
        cell.value = num;
        cell.numFmt = '₹#,##0.00';
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
        maxLengths[colIdx] = Math.max(maxLengths[colIdx], `₹${num.toLocaleString('en-IN')}.00`.length + 4);
      } else if (col.type === 'number') {
        const num = Number(rawVal ?? 0);
        cell.value = num;
        cell.numFmt = '#,##0';
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
        maxLengths[colIdx] = Math.max(maxLengths[colIdx], String(num).length + 4);
      } else if (col.type === 'date') {
        const dt = rawVal instanceof Date ? rawVal : rawVal ? new Date(String(rawVal)) : null;
        if (dt && !Number.isNaN(dt.getTime())) {
          cell.value = dt;
          cell.numFmt = 'dd-mmm-yyyy';
        } else {
          cell.value = String(rawVal ?? '');
        }
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        maxLengths[colIdx] = Math.max(maxLengths[colIdx], 16);
      } else if (col.type === 'code') {
        const str = String(rawVal ?? '');
        cell.value = str;
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.font = { name: 'Consolas', size: 10, bold: true, color: { argb: 'FF334155' } };
        maxLengths[colIdx] = Math.max(maxLengths[colIdx], str.length + 5);
      } else if (col.type === 'status') {
        const str = String(rawVal ?? '');
        cell.value = str;
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        const colors = getStatusColors(str);
        if (colors) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: colors.fill } };
          cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: colors.font } };
        }
        maxLengths[colIdx] = Math.max(maxLengths[colIdx], str.length + 6);
      } else {
        const str = String(rawVal ?? '');
        cell.value = str;
        cell.alignment = { vertical: 'middle', horizontal: 'left' };
        maxLengths[colIdx] = Math.max(maxLengths[colIdx], Math.min(48, str.length + 4));
      }

      if (col.type !== 'status') {
        cell.fill = {
          type: 'pattern',
          pattern: 'solid',
          fgColor: { argb: isEven ? 'FFF8FAFC' : 'FFFFFFFF' },
        };
        if (col.type !== 'code') {
          cell.font = { name: 'Calibri', size: 10.5, color: { argb: 'FF0F172A' } };
        }
      }

      cell.border = {
        top: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        left: { style: 'thin', color: { argb: 'FFE2E8F0' } },
        right: { style: 'thin', color: { argb: 'FFE2E8F0' } },
      };
    });
  });

  // Totals Row if any column has summarize: true
  const hasSummary = options.columns.some((c) => c.summarize);
  if (hasSummary && options.rows.length > 0) {
    const endDataRow = startDataRow + options.rows.length - 1;
    const totalRow = sheet.getRow(endDataRow + 1);
    totalRow.height = 25;

    options.columns.forEach((col, colIdx) => {
      const cell = totalRow.getCell(colIdx + 1);
      const colLetter = getExcelColumnLetter(colIdx + 1);

      if (colIdx === 0) {
        cell.value = 'TOTAL';
        cell.alignment = { vertical: 'middle', horizontal: 'left' };
      } else if (col.summarize) {
        const sum = options.rows.reduce((acc, r) => acc + Number(r[col.key] ?? 0), 0);
        cell.value = {
          formula: `SUM(${colLetter}${startDataRow}:${colLetter}${endDataRow})`,
          result: sum,
        };
        cell.numFmt = col.type === 'currency' ? '₹#,##0.00' : '#,##0';
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
        maxLengths[colIdx] = Math.max(maxLengths[colIdx], `₹${sum.toLocaleString('en-IN')}.00`.length + 5);
      } else {
        cell.value = '';
      }

      cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF0F172A' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2E8F0' } };
      cell.border = {
        top: { style: 'medium', color: { argb: 'FF1E3A8A' } },
        bottom: { style: 'double', color: { argb: 'FF0F172A' } },
        left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
        right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      };
    });
  }

  // Apply computed column widths
  options.columns.forEach((_, idx) => {
    sheet.getColumn(idx + 1).width = Math.min(52, Math.max(16, maxLengths[idx]));
  });

  // Trigger browser download
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', options.filename.endsWith('.xlsx') ? options.filename : `${options.filename}.xlsx`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
