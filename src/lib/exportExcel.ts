import { STORE_CONFIG } from '@/lib/config';
import { toBase64DataUrl } from '@/lib/formatters';
import type { Product, ProductCategory } from '@/types/database';

const CATEGORY_LABELS: Record<ProductCategory, string> = {
  estrella: '2 en 1 Estrella',
  recargas: 'Recargas',
  complementos: 'Complementos',
};

function colLetter(colIndex: number): string {
  let n = colIndex;
  let result = '';
  while (n > 0) {
    const rem = (n - 1) % 26;
    result = String.fromCharCode(65 + rem) + result;
    n = Math.floor((n - 1) / 26);
  }
  return result;
}

function detectImageExtension(dataUrl: string): 'png' | 'jpeg' | 'gif' {
  if (dataUrl.startsWith('data:image/jpeg') || dataUrl.startsWith('data:image/jpg')) return 'jpeg';
  if (dataUrl.startsWith('data:image/gif')) return 'gif';
  return 'png';
}

export async function exportCatalogExcelXlsx(
  products: Product[],
  options: { includePrices: boolean; includeBenefits: boolean }
): Promise<void> {
  const { includePrices, includeBenefits } = options;

  const excelMod = await import('exceljs');
  const ExcelJS = excelMod.default ?? excelMod;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'BellaSkin';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Catálogo BellaSkin', {
    views: [{ state: 'frozen', ySplit: 4, showGridLines: true }],
    pageSetup: {
      orientation: 'landscape',
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      paperSize: 9, // A4
    },
  });

  // Definir columnas dinámicas según opciones
  type ColDef = {
    key: string;
    header: string;
    width: number;
  };

  const columns: ColDef[] = [
    { key: 'photo', header: 'Foto', width: 15 },
    { key: 'name', header: 'Producto', width: 32 },
    { key: 'category', header: 'Categoría', width: 18 },
    { key: 'badge', header: 'Etiqueta', width: 20 },
  ];

  if (includePrices) {
    columns.push({ key: 'price', header: 'Precio (Bs)', width: 15 });
  }
  columns.push({ key: 'stock', header: 'Stock', width: 12 });
  if (includePrices) {
    columns.push({ key: 'stockValue', header: 'Valor Stock (Bs)', width: 18 });
  }
  columns.push(
    { key: 'tags', header: 'Ingredientes / Activos', width: 26 },
    { key: 'desc', header: 'Descripción', width: 44 }
  );
  if (includeBenefits) {
    columns.push({ key: 'benefits', header: 'Beneficios Destacados', width: 48 });
  }

  sheet.columns = columns.map((c) => ({ key: c.key, width: c.width }));
  const totalCols = columns.length;
  const lastCol = colLetter(totalCols);

  const thinBorder = {
    top: { style: 'thin' as const, color: { argb: 'FFEADFD2' } },
    left: { style: 'thin' as const, color: { argb: 'FFEADFD2' } },
    bottom: { style: 'thin' as const, color: { argb: 'FFEADFD2' } },
    right: { style: 'thin' as const, color: { argb: 'FFEADFD2' } },
  };

  // --- FILA 1: BANNER PRINCIPAL ---
  sheet.mergeCells(`A1:${lastCol}1`);
  const titleRow = sheet.getRow(1);
  titleRow.height = 40;
  const titleCell = sheet.getCell('A1');
  titleCell.value = 'BELLASKIN  ·  CATÁLOGO OFICIAL DE PRODUCTOS';
  titleCell.font = { name: 'Calibri', size: 16, bold: true, color: { argb: 'FFFAF4EA' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF2E221B' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' };

  // --- FILA 2: SUBTÍTULO Y DATOS DE CONTACTO ---
  sheet.mergeCells(`A2:${lastCol}2`);
  const subRow = sheet.getRow(2);
  subRow.height = 24;
  const today = new Date().toLocaleDateString('es-ES', { dateStyle: 'long' });
  const subCell = sheet.getCell('A2');
  subCell.value = `Una crema. Dos cuidados. Cero envases de más.   |   WhatsApp: +${STORE_CONFIG.whatsappNumber}   |   ${STORE_CONFIG.email}   |   Actualizado: ${today}`;
  subCell.font = { name: 'Calibri', size: 10, italic: true, color: { argb: 'FF665449' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFAF4EA' } };
  subCell.alignment = { vertical: 'middle', horizontal: 'center' };
  subCell.border = { bottom: { style: 'medium', color: { argb: 'FFE0AC40' } } };

  // --- FILA 3: ESPACIADOR ---
  sheet.getRow(3).height = 8;

  // --- FILA 4: ENCABEZADOS DE TABLA ---
  const headerRow = sheet.getRow(4);
  headerRow.height = 28;
  columns.forEach((col, idx) => {
    const cell = headerRow.getCell(idx + 1);
    cell.value = col.header;
    cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFB05739' } };
    cell.alignment = {
      vertical: 'middle',
      horizontal:
        col.key === 'price' || col.key === 'stockValue'
          ? 'right'
          : col.key === 'photo' || col.key === 'category' || col.key === 'badge' || col.key === 'stock'
            ? 'center'
            : 'left',
      wrapText: true,
    };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF96462C' } },
      bottom: { style: 'medium', color: { argb: 'FF2E221B' } },
      left: { style: 'thin', color: { argb: 'FFCA6E4E' } },
      right: { style: 'thin', color: { argb: 'FFCA6E4E' } },
    };
  });

  // Precargar imágenes en paralelo para incrustarlas
  const imageDataMap = new Map<string, string>();
  await Promise.all(
    products.map(async (p) => {
      const b64 = await toBase64DataUrl(p.image_url);
      if (b64 && b64.startsWith('data:image/')) {
        imageDataMap.set(p.id, b64);
      }
    })
  );

  const colIndexByKey = new Map<string, number>();
  columns.forEach((c, idx) => colIndexByKey.set(c.key, idx + 1));

  const firstDataRow = 5;
  const priceColLetter = includePrices ? colLetter(colIndexByKey.get('price')!) : null;
  const stockColLetter = colLetter(colIndexByKey.get('stock')!);
  const stockValColLetter = includePrices ? colLetter(colIndexByKey.get('stockValue')!) : null;

  // --- FILAS DE PRODUCTOS ---
  products.forEach((p, i) => {
    const rowNum = firstDataRow + i;
    const isEven = i % 2 === 1;
    const bgArgb = isEven ? 'FFFDF9F3' : 'FFFFFFFF';

    const rowData: Record<string, unknown> = {
      photo: '',
      name: p.name,
      category: CATEGORY_LABELS[p.category] ?? p.category,
      badge: p.badge,
      stock: p.stock,
      tags: (p.tags || []).join('  ·  '),
      desc: p.short_desc,
    };

    if (includePrices && priceColLetter && stockValColLetter) {
      rowData.price = Number(p.price);
      rowData.stockValue = {
        formula: `${priceColLetter}${rowNum}*${stockColLetter}${rowNum}`,
        result: Number((p.price * p.stock).toFixed(2)),
      };
    }

    if (includeBenefits) {
      rowData.benefits = (p.benefits || []).map((b) => `• ${b}`).join('\n');
    }

    const row = sheet.addRow(rowData);

    // Altura generosa para imagen 76x76 y textos largos sin recortes
    const benefitLines = includeBenefits ? (p.benefits || []).length * 2.1 : 0;
    const descLines = Math.ceil((p.short_desc?.length || 0) / 40);
    const neededLines = Math.max(benefitLines, descLines, 4);
    row.height = Math.max(68, Math.round(neededLines * 15.5));

    columns.forEach((col, idx) => {
      const cell = row.getCell(idx + 1);
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF2E221B' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bgArgb } };
      cell.border = thinBorder;
      cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true };

      if (col.key === 'name') {
        cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF2E221B' } };
      } else if (col.key === 'category') {
        cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF665449' } };
      } else if (col.key === 'badge') {
        cell.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF3E1D4' } };
        cell.font = { name: 'Calibri', size: 9.5, bold: true, color: { argb: 'FF96462C' } };
      } else if (col.key === 'price') {
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
        cell.numFmt = '"Bs "#,##0.00';
        cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFB05739' } };
      } else if (col.key === 'stockValue') {
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
        cell.numFmt = '"Bs "#,##0.00';
        cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF2E221B' } };
      } else if (col.key === 'stock') {
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
        cell.numFmt = '#,##0';
        if (p.stock <= 0) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFEE2E2' } };
          cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF991B1B' } };
        } else if (p.stock <= 5) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF7E8C3' } };
          cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF6B4C07' } };
        } else {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFDCF5E5' } };
          cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF166534' } };
        }
      } else if (col.key === 'tags' || col.key === 'desc' || col.key === 'benefits') {
        cell.font = { name: 'Calibri', size: 9.5, color: { argb: 'FF4A3B32' } };
      }
    });

    // Incrustar miniatura del producto en la columna A
    const base64Img = imageDataMap.get(p.id);
    if (base64Img) {
      try {
        const imgId = workbook.addImage({
          base64: base64Img,
          extension: detectImageExtension(base64Img),
        });
        sheet.addImage(imgId, {
          tl: { col: 0.14, row: rowNum - 1 + 0.1 },
          ext: { width: 76, height: 76 },
          editAs: 'oneCell',
        });
      } catch {
        // Ignorar si alguna URL externa no permite incrustar
      }
    }
  });

  const lastDataRow = firstDataRow + products.length - 1;

  // AutoFiltro sobre la tabla
  if (products.length > 0) {
    sheet.autoFilter = {
      from: { row: 4, column: 2 },
      to: { row: lastDataRow, column: totalCols },
    };
  }

  // --- FILA DE TOTALES CON FÓRMULAS EXCEL ---
  if (products.length > 0) {
    const totalRowNum = lastDataRow + 1;
    const totalRow = sheet.getRow(totalRowNum);
    totalRow.height = 28;

    columns.forEach((col, idx) => {
      const cell = totalRow.getCell(idx + 1);
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF4E2C1' } };
      cell.font = { name: 'Calibri', size: 10.5, bold: true, color: { argb: 'FF2E221B' } };
      cell.border = {
        top: { style: 'medium', color: { argb: 'FFB05739' } },
        bottom: { style: 'medium', color: { argb: 'FF2E221B' } },
        left: { style: 'thin', color: { argb: 'FFEADFD2' } },
        right: { style: 'thin', color: { argb: 'FFEADFD2' } },
      };
      cell.alignment = { vertical: 'middle', horizontal: 'left' };

      if (col.key === 'name') {
        cell.value = {
          formula: `COUNTA(B${firstDataRow}:B${lastDataRow})&" productos en catálogo"`,
          result: `${products.length} productos en catálogo`,
        };
      } else if (col.key === 'price' && priceColLetter) {
        cell.value = {
          formula: `AVERAGE(${priceColLetter}${firstDataRow}:${priceColLetter}${lastDataRow})`,
          result:
            products.reduce((s, p) => s + p.price, 0) / Math.max(1, products.length),
        };
        cell.numFmt = '"Prom. Bs "#,##0.00';
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
      } else if (col.key === 'stock') {
        cell.value = {
          formula: `SUM(${stockColLetter}${firstDataRow}:${stockColLetter}${lastDataRow})`,
          result: products.reduce((s, p) => s + p.stock, 0),
        };
        cell.numFmt = '#,##0';
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      } else if (col.key === 'stockValue' && stockValColLetter) {
        cell.value = {
          formula: `SUM(${stockValColLetter}${firstDataRow}:${stockValColLetter}${lastDataRow})`,
          result: products.reduce((s, p) => s + p.price * p.stock, 0),
        };
        cell.numFmt = '"Bs "#,##0.00';
        cell.alignment = { vertical: 'middle', horizontal: 'right' };
        cell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FFB05739' } };
      }
    });

    // Nota al pie
    const footRowNum = totalRowNum + 2;
    sheet.mergeCells(`A${footRowNum}:${lastCol}${footRowNum}`);
    const footCell = sheet.getCell(`A${footRowNum}`);
    footCell.value =
      'Precios expresados en Bolivianos (Bs). Métodos de pago: QR, Transferencia Bancaria y Criptomonedas. Recuerda hacer una prueba de parche antes de usar.';
    footCell.font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF665449' } };
    footCell.alignment = { vertical: 'middle', horizontal: 'left' };
  }

  // Descargar archivo .xlsx
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'Catalogo-BellaSkin.xlsx';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
