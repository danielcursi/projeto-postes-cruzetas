import * as reportService from '../services/reportService.js';
import { generateReportWorkbook } from '../services/excelService.js';
import ApiError from '../utils/ApiError.js';

export async function history(req, res) {
  const data = await reportService.buildHistoryReport(req.validatedQuery);
  return res.json({ data });
}

export async function exportExcel(req, res) {
  const report = await reportService.buildHistoryReport(req.validatedQuery);

  if (report.summary.totalCounts === 0) {
    throw ApiError.conflict(
      'Não há dados para exportar com os filtros selecionados.',
      undefined,
      'EMPTY_EXPORT',
    );
  }

  const buffer = await generateReportWorkbook(report);
  const fileName = reportService.buildReportFileName(report);

  res.setHeader(
    'Content-Type',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  );
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  res.setHeader('X-Report-Filename', fileName);
  res.setHeader('Content-Length', buffer.byteLength);
  return res.send(Buffer.from(buffer));
}
