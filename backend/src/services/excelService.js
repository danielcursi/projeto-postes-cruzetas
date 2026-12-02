import ExcelJS from 'exceljs';
import env from '../config/env.js';
import { formatDateBR } from './reportService.js';

const COLORS = {
  navy: '0B3B63',
  blue: '1F6E9C',
  lightBlue: 'DCEBF7',
  paleBlue: 'F3F8FC',
  border: 'C7D6E3',
  white: 'FFFFFF',
  text: '1F2937',
  muted: '5B6B7C',
  green: '1F7A5A',
  paleGreen: 'EAF6F1',
};

const TOTAL_COLUMNS = 6;

function fillCell(cell, color) {
  cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: color } };
}

function borderCell(cell, color = COLORS.border) {
  cell.border = {
    top: { style: 'thin', color: { argb: color } },
    left: { style: 'thin', color: { argb: color } },
    bottom: { style: 'thin', color: { argb: color } },
    right: { style: 'thin', color: { argb: color } },
  };
}

function mergeRow(worksheet, rowNumber, value, options = {}) {
  const {
    fill = COLORS.paleBlue,
    color = COLORS.navy,
    bold = true,
    size = 11,
    height = 22,
    align = 'left',
    lastColumn = TOTAL_COLUMNS,
  } = options;

  worksheet.mergeCells(rowNumber, 1, rowNumber, lastColumn);
  const cell = worksheet.getCell(rowNumber, 1);
  cell.value = value;
  cell.font = { name: 'Calibri', size, bold, color: { argb: color } };
  cell.alignment = { vertical: 'middle', horizontal: align, wrapText: true };
  fillCell(cell, fill);
  worksheet.getRow(rowNumber).height = height;

  for (let col = 1; col <= lastColumn; col += 1) {
    borderCell(worksheet.getCell(rowNumber, col));
  }

  return cell;
}

function addSummarySheet(workbook, report) {
  const worksheet = workbook.addWorksheet('Resumo', {
    views: [{ state: 'frozen', ySplit: 2, showGridLines: false }],
    properties: { defaultRowHeight: 18 },
  });

  worksheet.columns = [
    { width: 24 },
    { width: 22 },
    { width: 20 },
    { width: 22 },
    { width: 18 },
    { width: 26 },
  ];

  worksheet.pageSetup = {
    orientation: 'landscape',
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    paperSize: 9,
    margins: { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.2, footer: 0.2 },
  };

  worksheet.mergeCells('A1:F2');
  const title = worksheet.getCell('A1');
  title.value = 'RELATÓRIO DE CONTAGEM DE MATERIAIS';
  title.font = { name: 'Calibri', size: 18, bold: true, color: { argb: COLORS.white } };
  title.alignment = { vertical: 'middle', horizontal: 'center' };
  fillCell(title, COLORS.navy);
  worksheet.getRow(1).height = 28;
  worksheet.getRow(2).height = 18;

  mergeRow(
    worksheet,
    3,
    'Controle de Postes e Cruzetas  •  Relatório corporativo de estoque',
    { fill: COLORS.lightBlue, color: COLORS.navy, size: 10, height: 20, align: 'center' },
  );

  worksheet.getColumn(1).width = 24;
  worksheet.getColumn(2).width = 24;
  worksheet.getColumn(3).width = 20;
  worksheet.getColumn(4).width = 24;
  worksheet.getColumn(5).width = 18;
  worksheet.getColumn(6).width = 30;

  const details = [
    ['Período:', report.filters.periodLabel],
    ['Região:', report.filters.labels.region],
    ['Centro logístico:', report.filters.labels.logisticCenter],
    ['Cidade:', report.filters.labels.city],
    [
      'Gerado em:',
      new Intl.DateTimeFormat('pt-BR', {
        dateStyle: 'short',
        timeStyle: 'short',
        timeZone: env.timezone,
      }).format(new Date(report.generatedAt)),
    ],
  ];

  details.forEach(([label, value], index) => {
    const rowNumber = 5 + index;
    const labelCell = worksheet.getCell(rowNumber, 1);
    labelCell.value = label;
    labelCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.muted } };
    labelCell.alignment = { vertical: 'middle' };

    worksheet.mergeCells(rowNumber, 2, rowNumber, 6);
    const valueCell = worksheet.getCell(rowNumber, 2);
    valueCell.value = value;
    valueCell.font = { name: 'Calibri', size: 11, color: { argb: COLORS.text } };
    valueCell.alignment = { vertical: 'middle', horizontal: 'left' };
    worksheet.getRow(rowNumber).height = 20;
  });

  mergeRow(worksheet, 11, 'RESUMO', {
    fill: COLORS.blue,
    color: COLORS.white,
    size: 12,
    height: 24,
  });

  const indicators = [
    ['Contagens realizadas', report.summary.totalCounts],
    ['Centros logísticos', report.summary.totalCenters],
    ['Cidades', report.summary.totalCities],
    ['Materiais diferentes', report.summary.totalMaterials],
    ['Total de unidades', report.summary.totalUnits],
    [
      'Gerado em',
      new Intl.DateTimeFormat('pt-BR', {
        dateStyle: 'short',
        timeStyle: 'short',
        timeZone: env.timezone,
      }).format(new Date(report.generatedAt)),
    ],
  ];

  indicators.forEach(([label, value], index) => {
    const col = index + 1;
    const headerCell = worksheet.getCell(12, col);
    headerCell.value = label;
    headerCell.font = {
      name: 'Calibri',
      size: 9,
      bold: true,
      color: { argb: COLORS.muted },
    };
    headerCell.alignment = {
      vertical: 'middle',
      horizontal: 'center',
      wrapText: true,
    };
    fillCell(headerCell, COLORS.paleBlue);
    borderCell(headerCell);

    const valueCell = worksheet.getCell(13, col);
    valueCell.value = value;
    valueCell.font = {
      name: 'Calibri',
      size: index === 5 ? 9 : 14,
      bold: index !== 5,
      color: { argb: COLORS.navy },
    };
    valueCell.alignment = {
      vertical: 'middle',
      horizontal: 'center',
      wrapText: true,
    };
    fillCell(valueCell, COLORS.white);
    borderCell(valueCell);
  });
  worksheet.getRow(12).height = 30;
  worksheet.getRow(13).height = 32;

  mergeRow(worksheet, 15, 'DETALHAMENTO DAS CONTAGENS', {
    fill: COLORS.blue,
    color: COLORS.white,
    size: 12,
    height: 24,
  });

  let row = 16;

  for (const center of report.groups) {
    mergeRow(worksheet, row, `CENTRO LOGÍSTICO — ${center.name.toUpperCase()}`, {
      fill: COLORS.navy,
      color: COLORS.white,
      size: 11,
      height: 24,
    });
    row += 1;

    for (const city of center.cities) {
      mergeRow(worksheet, row, `CIDADE — ${city.name.toUpperCase()}`, {
        fill: COLORS.lightBlue,
        color: COLORS.navy,
        size: 10,
        height: 21,
      });
      row += 1;

      for (const count of city.counts) {
        const countLabel = worksheet.getCell(row, 1);
        countLabel.value = 'Contagem em:';
        countLabel.font = {
          name: 'Calibri',
          size: 10,
          bold: true,
          color: { argb: COLORS.muted },
        };
        countLabel.alignment = { vertical: 'middle' };

        const dateCell = worksheet.getCell(row, 2);
        dateCell.value = formatDateBR(count.countDate);
        dateCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: COLORS.text } };
        dateCell.alignment = { vertical: 'middle' };

        const responsibleLabel = worksheet.getCell(row, 3);
        responsibleLabel.value = 'Responsável:';
        responsibleLabel.font = {
          name: 'Calibri',
          size: 10,
          bold: true,
          color: { argb: COLORS.muted },
        };
        responsibleLabel.alignment = { vertical: 'middle' };

        worksheet.mergeCells(row, 4, row, 6);
        const responsibleCell = worksheet.getCell(row, 4);
        responsibleCell.value = count.responsible;
        responsibleCell.font = {
          name: 'Calibri',
          size: 10,
          color: { argb: COLORS.text },
        };
        responsibleCell.alignment = { vertical: 'middle', horizontal: 'left' };
        worksheet.getRow(row).height = 20;
        row += 1;

        worksheet.mergeCells(row, 3, row, 6);
        const tableHeaders = [
          { col: 1, value: 'Grupo de materiais', align: 'left' },
          { col: 2, value: 'Itens', align: 'right' },
          { col: 3, value: 'Unidades', align: 'right' },
        ];
        for (let col = 1; col <= 6; col += 1) {
          const cell = worksheet.getCell(row, col);
          fillCell(cell, COLORS.blue);
          borderCell(cell);
        }
        tableHeaders.forEach(({ col, value, align }) => {
          const cell = worksheet.getCell(row, col);
          cell.value = value;
          cell.font = {
            name: 'Calibri',
            size: 9,
            bold: true,
            color: { argb: COLORS.white },
          };
          cell.alignment = { vertical: 'middle', horizontal: align };
        });
        worksheet.getRow(row).height = 19;
        row += 1;

        const groups = [
          ['Concreto — Postes', count.groupTotals.concretoPostes],
          ['Concreto — Cruzetas', count.groupTotals.concretoCruzetas],
          ['Fibra — Postes', count.groupTotals.fibraPostes],
          ['Fibra — Cruzetas', count.groupTotals.fibraCruzetas],
        ];

        groups.forEach(([label, value], index) => {
          const groupCell = worksheet.getCell(row, 1);
          groupCell.value = label;
          groupCell.font = {
            name: 'Calibri',
            size: 10,
            color: { argb: COLORS.text },
          };
          groupCell.alignment = { vertical: 'middle' };

          const itemsCell = worksheet.getCell(row, 2);
          itemsCell.value = value.items;
          itemsCell.font = { name: 'Calibri', size: 10, color: { argb: COLORS.text } };
          itemsCell.alignment = { vertical: 'middle', horizontal: 'right' };
          itemsCell.numFmt = '#,##0';

          worksheet.mergeCells(row, 3, row, 6);
          const unitsCell = worksheet.getCell(row, 3);
          unitsCell.value = value.units;
          unitsCell.font = { name: 'Calibri', size: 10, color: { argb: COLORS.text } };
          unitsCell.alignment = { vertical: 'middle', horizontal: 'right' };
          unitsCell.numFmt = '#,##0';

          for (let col = 1; col <= 6; col += 1) {
            borderCell(worksheet.getCell(row, col));
            if (index % 2 === 1) fillCell(worksheet.getCell(row, col), COLORS.paleBlue);
          }
          worksheet.getRow(row).height = 19;
          row += 1;
        });

        const totalLabel = worksheet.getCell(row, 1);
        totalLabel.value = 'Total da contagem';
        totalLabel.font = {
          name: 'Calibri',
          size: 10,
          bold: true,
          color: { argb: COLORS.navy },
        };
        totalLabel.alignment = { vertical: 'middle' };

        const totalItems = worksheet.getCell(row, 2);
        totalItems.value = Object.values(count.groupTotals).reduce(
          (sum, group) => (typeof group === 'object' ? sum + group.items : sum),
          0,
        );
        totalItems.font = {
          name: 'Calibri',
          size: 10,
          bold: true,
          color: { argb: COLORS.navy },
        };
        totalItems.alignment = { vertical: 'middle', horizontal: 'right' };
        totalItems.numFmt = '#,##0';

        worksheet.mergeCells(row, 3, row, 6);
        const totalUnits = worksheet.getCell(row, 3);
        totalUnits.value = count.groupTotals.totalUnits;
        totalUnits.font = {
          name: 'Calibri',
          size: 10,
          bold: true,
          color: { argb: COLORS.navy },
        };
        totalUnits.alignment = { vertical: 'middle', horizontal: 'right' };
        totalUnits.numFmt = '#,##0';

        for (let col = 1; col <= 6; col += 1) {
          borderCell(worksheet.getCell(row, col));
          fillCell(worksheet.getCell(row, col), COLORS.paleGreen);
        }
        worksheet.getRow(row).height = 21;
        row += 2;
      }
    }
  }

  mergeRow(
    worksheet,
    row,
    'Documento gerado automaticamente pelo sistema Controle de Postes e Cruzetas.',
    { fill: COLORS.paleBlue, color: COLORS.muted, bold: false, size: 9, height: 20 },
  );

  return worksheet;
}

function addDetailSheet(workbook, report) {
  const worksheet = workbook.addWorksheet('Dados Detalhados', {
    views: [{ state: 'frozen', ySplit: 1, showGridLines: false }],
  });

  worksheet.columns = [
    { width: 17, key: 'countDate' },
    { width: 20, key: 'region' },
    { width: 24, key: 'logisticCenter' },
    { width: 20, key: 'city' },
    { width: 26, key: 'responsible' },
    { width: 13, key: 'type' },
    { width: 13, key: 'category' },
    { width: 13, key: 'code' },
    { width: 32, key: 'description' },
    { width: 16, key: 'quantity' },
  ];

  const headers = [
    'Data da contagem',
    'Região',
    'Centro logístico',
    'Cidade',
    'Responsável',
    'Tipo',
    'Categoria',
    'Código',
    'Descrição',
    'Quantidade',
  ];

  const headerRow = worksheet.addRow(headers);
  headerRow.height = 26;
  headerRow.eachCell((cell, col) => {
    cell.font = {
      name: 'Calibri',
      size: 10,
      bold: true,
      color: { argb: COLORS.white },
    };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: COLORS.navy } };
    cell.alignment = {
      vertical: 'middle',
      horizontal: col === 10 ? 'right' : 'left',
      wrapText: true,
    };
    borderCell(cell);
  });

  let rowIndex = 2;

  for (const center of report.groups) {
    for (const city of center.cities) {
      for (const count of city.counts) {
        const groups = [
          ['CONCRETO', 'POSTE', count.items.CONCRETO.POSTE],
          ['CONCRETO', 'CRUZETA', count.items.CONCRETO.CRUZETA],
          ['FIBRA', 'POSTE', count.items.FIBRA.POSTE],
          ['FIBRA', 'CRUZETA', count.items.FIBRA.CRUZETA],
        ];

        for (const [type, category, items] of groups) {
          for (const item of items) {
            const row = worksheet.addRow([
              new Date(`${count.countDate}T00:00:00.000Z`),
              count.regionName || '',
              center.name,
              city.name,
              count.responsible,
              type === 'CONCRETO' ? 'Concreto' : 'Fibra',
              category === 'POSTE' ? 'Poste' : 'Cruzeta',
              item.code,
              item.description,
              item.quantity,
            ]);

            row.getCell(1).numFmt = 'dd/mm/yyyy';
            row.getCell(8).numFmt = '@';
            row.getCell(10).numFmt = '#,##0';
            row.getCell(10).alignment = { horizontal: 'right', vertical: 'middle' };
            row.height = 18;

            row.eachCell((cell, col) => {
              cell.font = {
                name: 'Calibri',
                size: 10,
                color: { argb: COLORS.text },
              };
              cell.alignment = {
                vertical: 'middle',
                horizontal: col === 10 ? 'right' : 'left',
              };
              borderCell(cell, 'DCE5ED');
              if (rowIndex % 2 === 0) {
                fillCell(cell, 'F8FBFD');
              }
            });

            rowIndex += 1;
          }
        }
      }
    }
  }

  const lastRow = Math.max(1, rowIndex - 1);
  worksheet.autoFilter = { from: 'A1', to: `J${lastRow}` };
  worksheet.pageSetup = {
    orientation: 'landscape',
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    paperSize: 9,
    printTitlesRow: '1:1',
  };

  return worksheet;
}

export async function generateReportWorkbook(report) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Controle de Postes e Cruzetas';
  workbook.lastModifiedBy = 'Controle de Postes e Cruzetas';
  workbook.created = new Date(report.generatedAt);
  workbook.modified = new Date(report.generatedAt);
  workbook.title = 'Relatório de Contagem de Materiais';
  workbook.subject = 'Controle logístico de postes e cruzetas';
  workbook.description =
    'Relatório gerado a partir das contagens registradas no sistema.';

  addSummarySheet(workbook, report);
  addDetailSheet(workbook, report);

  return workbook.xlsx.writeBuffer();
}
