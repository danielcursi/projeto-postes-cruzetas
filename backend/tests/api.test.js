import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import ExcelJS from 'exceljs';
import createApp from '../src/app.js';
import prisma from '../src/config/prisma.js';

let server;
let baseUrl;

function createClient() {
  let cookie = '';

  async function request(path, { method = 'GET', body, headers = {}, raw = false } = {}) {
    const response = await fetch(`${baseUrl}${path}`, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(cookie ? { Cookie: cookie } : {}),
        ...headers,
      },
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });

    const setCookie = response.headers.getSetCookie?.() || [];
    for (const item of setCookie) {
      const pair = item.split(';')[0];
      if (pair.startsWith('pc_session=')) cookie = pair;
    }

    if (raw) return response;

    const contentType = response.headers.get('content-type') || '';
    const parsed = contentType.includes('application/json')
      ? await response.json()
      : await response.text();
    return { status: response.status, body: parsed, headers: response.headers };
  }

  return { request, getCookie: () => cookie };
}

async function resetDatabase() {
  await prisma.countItem.deleteMany();
  await prisma.count.deleteMany();
  await prisma.city.deleteMany();
  await prisma.logisticCenter.deleteMany();
  await prisma.region.deleteMany();
  await prisma.user.deleteMany({ where: { email: { not: 'admin@teste.local' } } });
  await prisma.material.deleteMany({ where: { code: { startsWith: 'TST-' } } });
  await prisma.material.updateMany({ data: { active: true } });
}

test('API — fluxo completo de contagens, permissões, relatório e Excel', async (t) => {
  await prisma.$connect();
  server = createApp().listen(0, '127.0.0.1');
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
  await resetDatabase();

  const admin = createClient();
  const adminLogin = await admin.request('/api/auth/login', {
    method: 'POST',
    body: { email: 'admin@teste.local', password: 'Teste@12345' },
  });

  assert.equal(adminLogin.status, 200);
  const adminCookie = admin.getCookie();
  assert.match(adminCookie, /^pc_session=/);

  let region;
  let center;
  let city;
  let center2;
  let city2;
  let testMaterial;
  let count1;
  let count2;
  let commonClient;
  const requestId1 = randomUUID();
  let materialList;

  await t.test('health check e autenticação inválida', async () => {
    const health = await admin.request('/api/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.database, 'ok');

    const anonymous = createClient();
    const dashboard = await anonymous.request('/api/dashboard');
    assert.equal(dashboard.status, 401);

    const wrongLogin = await anonymous.request('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@teste.local', password: 'senha-errada' },
    });
    assert.equal(wrongLogin.status, 401);
  });

  await t.test('cadastro logístico e validação de vínculos', async () => {
    const createdRegion = await admin.request('/api/regions', {
      method: 'POST',
      body: { name: `Região Teste ${Date.now()}` },
    });
    assert.equal(createdRegion.status, 201);
    region = createdRegion.body.data;

    const createdCenter = await admin.request('/api/logistic-centers', {
      method: 'POST',
      body: { name: 'Centro Teste', regionId: region.id },
    });
    assert.equal(createdCenter.status, 201);
    center = createdCenter.body.data;

    const createdCenter2 = await admin.request('/api/logistic-centers', {
      method: 'POST',
      body: { name: 'Centro Teste 2', regionId: region.id },
    });
    assert.equal(createdCenter2.status, 201);
    center2 = createdCenter2.body.data;

    const createdCity = await admin.request('/api/cities', {
      method: 'POST',
      body: { name: 'Cidade Teste', logisticCenterId: center.id },
    });
    assert.equal(createdCity.status, 201);
    city = createdCity.body.data;

    const createdCity2 = await admin.request('/api/cities', {
      method: 'POST',
      body: { name: 'Cidade Teste 2', logisticCenterId: center2.id },
    });
    assert.equal(createdCity2.status, 201);
    city2 = createdCity2.body.data;

    const duplicateRegion = await admin.request('/api/regions', {
      method: 'POST',
      body: { name: region.name.toLowerCase() },
    });
    assert.equal(duplicateRegion.status, 409);
  });

  await t.test('criação de material e de usuário comum', async () => {
    const code = `TST-${Date.now()}`;
    const material = await admin.request('/api/materials', {
      method: 'POST',
      body: {
        code,
        description: 'Material de teste do fluxo',
        type: 'FIBRA',
        category: 'CRUZETA',
      },
    });
    assert.equal(material.status, 201);
    testMaterial = material.body.data;

    const duplicateCode = await admin.request('/api/materials', {
      method: 'POST',
      body: {
        code: code.toLowerCase(),
        description: 'Duplicado',
        type: 'FIBRA',
        category: 'CRUZETA',
      },
    });
    assert.equal(duplicateCode.status, 409);

    const user = await admin.request('/api/users', {
      method: 'POST',
      body: {
        name: 'Usuário Comum',
        email: `usuario.${Date.now()}@teste.local`,
        password: 'Usuario@12345',
        role: 'USER',
        active: true,
        canViewReports: false,
        canExportReports: false,
      },
    });
    assert.equal(user.status, 201);
  });

  await t.test('contagem rejeita dados inválidos e duplicidade', async () => {
    materialList = await admin.request('/api/materials');
    assert.equal(materialList.status, 200);
    assert.ok(materialList.body.data.length >= 15);

    const items = materialList.body.data.map((material, index) => ({
      materialId: material.id,
      quantity: index % 5,
    }));

    const missing = await admin.request('/api/counts', {
      method: 'POST',
      body: {
        clientRequestId: randomUUID(),
        regionId: region.id,
        logisticCenterId: center.id,
        cityId: city.id,
        countDate: '2026-12-01',
        responsible: 'Administrador',
        items: items.slice(1),
      },
    });
    assert.equal(missing.status, 400);

    const wrongCity = await admin.request('/api/counts', {
      method: 'POST',
      body: {
        clientRequestId: randomUUID(),
        regionId: region.id,
        logisticCenterId: center.id,
        cityId: city2.id,
        countDate: '2026-12-01',
        responsible: 'Administrador',
        items,
      },
    });
    assert.equal(wrongCity.status, 400);

    const negative = await admin.request('/api/counts', {
      method: 'POST',
      body: {
        clientRequestId: randomUUID(),
        regionId: region.id,
        logisticCenterId: center.id,
        cityId: city.id,
        countDate: '2026-12-01',
        responsible: 'Administrador',
        items: items.map((item, index) => (index === 0 ? { ...item, quantity: -1 } : item)),
      },
    });
    assert.equal(negative.status, 422);

    const decimal = await admin.request('/api/counts', {
      method: 'POST',
      body: {
        clientRequestId: randomUUID(),
        regionId: region.id,
        logisticCenterId: center.id,
        cityId: city.id,
        countDate: '2026-12-01',
        responsible: 'Administrador',
        items: items.map((item, index) => (index === 0 ? { ...item, quantity: 1.5 } : item)),
      },
    });
    assert.equal(decimal.status, 422);

    const valid = await admin.request('/api/counts', {
      method: 'POST',
      body: {
        clientRequestId: requestId1,
        regionId: region.id,
        logisticCenterId: center.id,
        cityId: city.id,
        countDate: '2026-12-01',
        responsible: 'Administrador',
        items,
      },
    });
    assert.equal(valid.status, 201);
    count1 = valid.body.data;
    assert.equal(count1.items.length, materialList.body.data.length);
    assert.equal(count1.region.name, region.name);
    assert.equal(count1.items[0].material.type === 'CONCRETO', true);

    const repeated = await admin.request('/api/counts', {
      method: 'POST',
      body: {
        clientRequestId: requestId1,
        regionId: region.id,
        logisticCenterId: center.id,
        cityId: city.id,
        countDate: '2026-12-01',
        responsible: 'Administrador',
        items,
      },
    });
    assert.equal(repeated.status, 200);
    assert.equal(repeated.body.duplicate, true);
    assert.equal(repeated.body.data.id, count1.id);
  });

  await t.test('histórico, detalhes e snapshots imutáveis', async () => {
    const history = await admin.request('/api/counts?page=1&limit=10');
    assert.equal(history.status, 200);
    assert.equal(history.body.pagination.total, 1);
    assert.equal(history.body.data[0].itemsCount, materialList.body.data.length);

    const detail = await admin.request(`/api/counts/${count1.id}`);
    assert.equal(detail.status, 200);
    const storedItem = detail.body.data.items.find(
      (item) => item.material.id === testMaterial.id,
    );
    assert.equal(storedItem.quantity, materialList.body.data.findIndex((m) => m.id === testMaterial.id) % 5);

    const updateMaterial = await admin.request(`/api/materials/${testMaterial.id}`, {
      method: 'PUT',
      body: { description: 'Descrição alterada depois da contagem' },
    });
    assert.equal(updateMaterial.status, 200);

    const detailAfter = await admin.request(`/api/counts/${count1.id}`);
    const storedAfter = detailAfter.body.data.items.find(
      (item) => item.material.id === testMaterial.id,
    );
    assert.equal(storedAfter.material.description, 'Material de teste do fluxo');

    const deactivate = await admin.request(`/api/materials/${testMaterial.id}/status`, {
      method: 'PATCH',
      body: { active: false },
    });
    assert.equal(deactivate.status, 200);

    const activeMaterials = await admin.request('/api/materials');
    assert.equal(
      activeMaterials.body.data.some((material) => material.id === testMaterial.id),
      false,
    );

    const historyFiltered = await admin.request('/api/counts?startDate=2026-12-01&endDate=2026-12-01');
    assert.equal(historyFiltered.body.pagination.total, 1);
  });

  await t.test('usuário comum respeita permissões e registra contagem', async () => {
    const login = await admin.request('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@teste.local', password: 'Teste@12345' },
    });
    assert.equal(login.status, 200);

    const users = await admin.request('/api/users?search=Usuario');
    const commonUser = users.body.data.find((user) => user.role === 'USER');
    assert.ok(commonUser);

    const common = createClient();
    commonClient = common;
    const commonLogin = await common.request('/api/auth/login', {
      method: 'POST',
      body: { email: commonUser.email, password: 'Usuario@12345' },
    });
    assert.equal(commonLogin.status, 200);

    const adminAttempt = await common.request('/api/regions', {
      method: 'POST',
      body: { name: 'Região Proibida' },
    });
    assert.equal(adminAttempt.status, 403);

    const reportsForbidden = await common.request('/api/reports/history');
    assert.equal(reportsForbidden.status, 403);

    const allowView = await admin.request(`/api/users/${commonUser.id}`, {
      method: 'PUT',
      body: { canViewReports: true, canExportReports: false },
    });
    assert.equal(allowView.status, 200);

    const reportAllowed = await common.request('/api/reports/history?startDate=2026-12-01&endDate=2026-12-02');
    assert.equal(reportAllowed.status, 200);
    assert.equal(reportAllowed.body.data.summary.totalCounts, 1);

    const exportForbidden = await common.request('/api/reports/history/export?startDate=2026-12-01&endDate=2026-12-02');
    assert.equal(exportForbidden.status, 403);

    const allowExport = await admin.request(`/api/users/${commonUser.id}`, {
      method: 'PUT',
      body: { canExportReports: true },
    });
    assert.equal(allowExport.status, 200);
    assert.equal(allowExport.body.data.canViewReports, true);
    assert.equal(allowExport.body.data.canExportReports, true);

    const removeView = await admin.request(`/api/users/${commonUser.id}`, {
      method: 'PUT',
      body: { canViewReports: false },
    });
    assert.equal(removeView.status, 200);
    assert.equal(removeView.body.data.canViewReports, false);
    assert.equal(removeView.body.data.canExportReports, false);

    const blockedReport = await common.request('/api/reports/history');
    assert.equal(blockedReport.status, 403);
    const blockedExport = await common.request('/api/reports/history/export');
    assert.equal(blockedExport.status, 403);

    const restoreExport = await admin.request(`/api/users/${commonUser.id}`, {
      method: 'PUT',
      body: { canExportReports: true },
    });
    assert.equal(restoreExport.status, 200);
    assert.equal(restoreExport.body.data.canViewReports, true);
    assert.equal(restoreExport.body.data.canExportReports, true);

    const currentMaterials = await common.request('/api/materials');
    const items = currentMaterials.body.data.map((material, index) => ({
      materialId: material.id,
      quantity: (index + 2) % 7,
    }));

    const created = await common.request('/api/counts', {
      method: 'POST',
      body: {
        clientRequestId: randomUUID(),
        regionId: region.id,
        logisticCenterId: center2.id,
        cityId: city2.id,
        countDate: '2026-12-02',
        responsible: 'Usuário Comum',
        items,
      },
    });
    assert.equal(created.status, 201);
    count2 = created.body.data;
  });

  await t.test('relatório agrupado e filtros', async () => {
    const report = await admin.request('/api/reports/history?startDate=2026-12-01&endDate=2026-12-02');
    assert.equal(report.status, 200);
    assert.equal(report.body.data.summary.totalCounts, 2);
    assert.equal(report.body.data.summary.totalCenters, 2);
    assert.equal(report.body.data.summary.totalCities, 2);
    assert.equal(report.body.data.groups.length, 2);
    assert.equal(report.body.data.filters.labels.region, 'Todas');
    assert.ok(report.body.data.groups[0].cities[0].counts[0].items.CONCRETO.POSTE.length >= 5);
    assert.ok(report.body.data.groups[0].cities[0].counts[0].items.FIBRA.CRUZETA.length >= 3);

    const firstCityReport = await admin.request(
      `/api/reports/history?cityId=${city.id}&startDate=2026-12-01&endDate=2026-12-02`,
    );
    assert.equal(firstCityReport.status, 200);
    assert.equal(firstCityReport.body.data.summary.totalCounts, 1);
    assert.equal(firstCityReport.body.data.groups[0].cities[0].id, city.id);

    const invalidPeriod = await admin.request(
      '/api/reports/history?startDate=2026-12-03&endDate=2026-12-01',
    );
    assert.equal(invalidPeriod.status, 400);

    const empty = await admin.request(
      '/api/reports/history?startDate=2020-01-01&endDate=2020-01-02',
    );
    assert.equal(empty.status, 200);
    assert.equal(empty.body.data.summary.totalCounts, 0);
    assert.deepEqual(empty.body.data.groups, []);

    const emptyExport = await admin.request(
      '/api/reports/history/export?startDate=2020-01-01&endDate=2020-01-02',
    );
    assert.equal(emptyExport.status, 409);
  });

  await t.test('exportação Excel real e completa', async () => {
    const response = await admin.request(
      '/api/reports/history/export?startDate=2026-12-01&endDate=2026-12-02',
      { raw: true },
    );
    assert.equal(response.status, 200);
    assert.match(
      response.headers.get('content-type'),
      /spreadsheetml\.sheet/,
    );
    assert.match(
      response.headers.get('content-disposition'),
      /Relatorio_Contagem_Materiais_2026-12-01_a_2026-12-02\.xlsx/,
    );

    const buffer = Buffer.from(await response.arrayBuffer());
    assert.ok(buffer.length > 5_000);
    assert.equal(buffer.subarray(0, 2).toString(), 'PK');

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);
    assert.deepEqual(workbook.worksheets.map((sheet) => sheet.name), [
      'Resumo',
      'Dados Detalhados',
    ]);

    const detail = workbook.getWorksheet('Dados Detalhados');
    assert.equal(detail.getRow(1).getCell(1).value, 'Data da contagem');
    assert.equal(detail.getRow(1).getCell(10).value, 'Quantidade');
    assert.ok(detail.rowCount > 30);
    assert.ok(detail.autoFilter);
    assert.equal(detail.views[0].state, 'frozen');

    const summary = workbook.getWorksheet('Resumo');
    assert.match(String(summary.getCell('A1').value), /RELATÓRIO DE CONTAGEM/);
    const summaryText = [];
    summary.eachRow((row) => {
      row.eachCell((cell) => summaryText.push(String(cell.value ?? '')));
    });
    assert.ok(summaryText.some((value) => value.includes('CENTRO LOGÍSTICO')));
    assert.ok(summaryText.some((value) => value.includes('CIDADE')));
  });

  await t.test('dashboard com dados reais e desativação de usuário', async () => {
    const dashboard = await admin.request('/api/dashboard');
    assert.equal(dashboard.status, 200);
    assert.equal(dashboard.body.data.summary.totalCounts, 2);
    assert.equal(dashboard.body.data.latestCounts.length, 2);
    assert.ok(dashboard.body.data.summary.activeMaterials >= 15);

    const users = await admin.request('/api/users?search=Usuario');
    const commonUser = users.body.data.find((user) => user.role === 'USER');
    const deactivate = await admin.request(`/api/users/${commonUser.id}/status`, {
      method: 'PATCH',
      body: { active: false },
    });
    assert.equal(deactivate.status, 200);

    const invalidated = await commonClient.request('/api/auth/me');
    assert.equal(invalidated.status, 403);

    const disabledLogin = await createClient().request('/api/auth/login', {
      method: 'POST',
      body: { email: commonUser.email, password: 'Usuario@12345' },
    });
    assert.equal(disabledLogin.status, 403);
  });

  await t.test('logout invalida a sessão', async () => {
    const client = createClient();
    await client.request('/api/auth/login', {
      method: 'POST',
      body: { email: 'admin@teste.local', password: 'Teste@12345' },
    });
    const before = await client.request('/api/auth/me');
    assert.equal(before.status, 200);
    const logout = await client.request('/api/auth/logout', { method: 'POST' });
    assert.equal(logout.status, 200);
    const after = await client.request('/api/auth/me');
    assert.equal(after.status, 401);
  });

  await new Promise((resolve) => server.close(resolve));
  await prisma.$disconnect();
});
