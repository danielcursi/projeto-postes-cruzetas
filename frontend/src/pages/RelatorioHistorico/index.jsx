import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Boxes,
  CalendarDays,
  ClipboardList,
  FileBarChart2,
  FileSpreadsheet,
  Filter,
  MapPin,
  Network,
  Package,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
  UserRound,
} from 'lucide-react';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import Loader from '../../components/Loader.jsx';
import MaterialDisplayGroups from '../../components/MaterialDisplayGroups.jsx';
import { Input, Select } from '../../components/FormControls.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import {
  exportHistoryReport,
  getHistoryReport,
} from '../../services/reportService.js';
import {
  listCities,
  listLogisticCenters,
  listRegions,
} from '../../services/logisticsService.js';
import { downloadBlob } from '../../utils/download.js';
import {
  formatDate,
  formatDateTime,
  formatNumber,
} from '../../utils/format.js';
import { isValidDate } from '../../utils/validation.js';

const EMPTY_FILTERS = {
  startDate: '',
  endDate: '',
  regionId: '',
  logisticCenterId: '',
  cityId: '',
};

export default function RelatorioHistoricoPage() {
  const { canExportReports } = useAuth();
  const toast = useToast();

  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [errors, setErrors] = useState({});
  const [regions, setRegions] = useState([]);
  const [centers, setCenters] = useState([]);
  const [cities, setCities] = useState([]);
  const [loadingCenters, setLoadingCenters] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);
  const [report, setReport] = useState(null);
  const [appliedFilters, setAppliedFilters] = useState(null);
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const resultsRef = useRef(null);

  useEffect(() => {
    listRegions()
      .then(setRegions)
      .catch((loadError) =>
        toast.error('Falha ao carregar regiões', loadError.message),
      );
  }, []);

  useEffect(() => {
    let active = true;
    setLoadingCenters(true);
    listLogisticCenters({ regionId: filters.regionId || undefined })
      .then((data) => {
        if (active) setCenters(data);
      })
      .catch((loadError) => {
        if (active) toast.error('Falha ao carregar centros', loadError.message);
      })
      .finally(() => {
        if (active) setLoadingCenters(false);
      });
    return () => {
      active = false;
    };
  }, [filters.regionId]);

  useEffect(() => {
    let active = true;
    if (!filters.logisticCenterId) {
      setCities([]);
      return () => {
        active = false;
      };
    }
    setLoadingCities(true);
    listCities({ logisticCenterId: filters.logisticCenterId })
      .then((data) => {
        if (active) setCities(data);
      })
      .catch((loadError) => {
        if (active) toast.error('Falha ao carregar cidades', loadError.message);
      })
      .finally(() => {
        if (active) setLoadingCities(false);
      });
    return () => {
      active = false;
    };
  }, [filters.logisticCenterId]);

  function updateField(field, value) {
    setFilters((current) => {
      if (field === 'regionId') {
        return {
          ...current,
          regionId: value,
          logisticCenterId: '',
          cityId: '',
        };
      }
      if (field === 'logisticCenterId') {
        return { ...current, logisticCenterId: value, cityId: '' };
      }
      return { ...current, [field]: value };
    });
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};

    if (filters.startDate && !isValidDate(filters.startDate)) {
      nextErrors.startDate = 'Data inicial inválida.';
    }
    if (filters.endDate && !isValidDate(filters.endDate)) {
      nextErrors.endDate = 'Data final inválida.';
    }
    if (
      filters.startDate &&
      filters.endDate &&
      !nextErrors.startDate &&
      !nextErrors.endDate &&
      filters.startDate > filters.endDate
    ) {
      nextErrors.startDate = 'A data inicial não pode ser posterior à final.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      toast.error('Período inválido', 'Revise as datas informadas.');
      return;
    }

    const payload = {};
    for (const [key, value] of Object.entries(filters)) {
      if (String(value).trim()) payload[key] = value;
    }

    setLoading(true);
    setError('');
    setReport(null);
    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);

    try {
      const data = await getHistoryReport(payload);
      setReport(data);
      setAppliedFilters(payload);
      if (data.summary.totalCounts === 0) {
        toast.info(
          'Nenhum registro encontrado',
          'Altere os filtros e consulte novamente.',
        );
      }
    } catch (loadError) {
      setError(loadError.message);
      toast.error('Falha ao consultar relatório', loadError.message);
    } finally {
      setLoading(false);
    }
  }

  function clearFilters() {
    setFilters(EMPTY_FILTERS);
    setErrors({});
    setReport(null);
    setAppliedFilters(null);
    setError('');
  }

  async function handleExport() {
    if (!appliedFilters) return;
    setExporting(true);
    try {
      const { blob, filename } = await exportHistoryReport(appliedFilters);
      downloadBlob(blob, filename);
      toast.success('Excel gerado', `Download iniciado: ${filename}`);
    } catch (exportError) {
      toast.error('Não foi possível exportar', exportError.message);
    } finally {
      setExporting(false);
    }
  }

  const hasResults = report && report.summary.totalCounts > 0;

  return (
    <div className="page page--report">
      <PageHeader
        eyebrow="Relatórios"
        title="Relatório de histórico"
        description="Consolide as contagens por centro logístico e cidade e exporte todos os dados para Excel."
        actions={
          <Link to="/" className="btn btn--secondary">
            <ArrowLeft size={17} />
            Voltar ao início
          </Link>
        }
      />

      <section className="card report-filter-card" aria-label="Filtros do relatório">
        <div className="filter-card__header">
          <div>
            <span className="section-kicker">
              <Filter size={14} aria-hidden="true" /> Consulta
            </span>
            <h2>Filtros do relatório</h2>
            <p>Os filtros são opcionais. Preencha apenas o que deseja restringir.</p>
          </div>
          <span className="report-filter-card__hint">
            <SlidersHorizontal size={16} aria-hidden="true" />
            Dados sempre atualizados do banco
          </span>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-grid form-grid--report">
            <Input
              label="Data inicial"
              type="date"
              id="report-start"
              value={filters.startDate}
              onChange={(event) => updateField('startDate', event.target.value)}
              error={errors.startDate}
            />
            <Input
              label="Data final"
              type="date"
              id="report-end"
              value={filters.endDate}
              onChange={(event) => updateField('endDate', event.target.value)}
              error={errors.endDate}
            />
            <Select
              label="Região"
              id="report-region"
              placeholder="Todas as regiões"
              value={filters.regionId}
              onChange={(event) => updateField('regionId', event.target.value)}
            >
              {regions.map((region) => (
                <option key={region.id} value={region.id}>
                  {region.name}
                </option>
              ))}
            </Select>
            <Select
              label="Centro logístico"
              id="report-center"
              placeholder={loadingCenters ? 'Carregando...' : 'Todos os centros'}
              value={filters.logisticCenterId}
              onChange={(event) =>
                updateField('logisticCenterId', event.target.value)
              }
              disabled={loadingCenters}
            >
              {centers.map((center) => (
                <option key={center.id} value={center.id}>
                  {center.name}
                  {filters.regionId ? '' : ` — ${center.region.name}`}
                </option>
              ))}
            </Select>
            <Select
              label="Cidade"
              id="report-city"
              placeholder={
                !filters.logisticCenterId
                  ? 'Selecione o centro'
                  : loadingCities
                    ? 'Carregando...'
                    : 'Todas as cidades'
              }
              value={filters.cityId}
              onChange={(event) => updateField('cityId', event.target.value)}
              disabled={!filters.logisticCenterId || loadingCities}
            >
              {cities.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </Select>
          </div>

          <div className="report-filter-card__actions">
            <div className="report-filter-card__left">
              <Button variant="ghost" onClick={clearFilters} disabled={loading}>
                <RotateCcw size={16} />
                Limpar filtros
              </Button>
              <Link to="/" className="btn btn--ghost">
                Voltar ao início
              </Link>
            </div>
            <Button type="submit" loading={loading}>
              <Search size={16} />
              Consultar relatório
            </Button>
          </div>
        </form>
      </section>

      <div ref={resultsRef} className="report-results-anchor">
        {loading ? (
          <section className="card">
            <Loader label="Consultando contagens e consolidando o relatório..." />
          </section>
        ) : error ? (
          <EmptyState
            icon={RefreshCw}
            title="Não foi possível gerar o relatório"
            description={error}
            action={
              <Button onClick={handleSubmit}>Tentar novamente</Button>
            }
          />
        ) : report && !hasResults ? (
          <section className="card report-empty">
            <EmptyState
              icon={FileBarChart2}
              title="Nenhum registro encontrado"
              description="Não há contagens para os filtros selecionados. Ajuste o período ou a localidade e realize uma nova consulta."
              action={
                <div className="button-row">
                  <Button variant="secondary" onClick={clearFilters}>
                    Limpar filtros
                  </Button>
                  <Link to="/" className="btn btn--primary">
                    Voltar ao início
                  </Link>
                </div>
              }
            />
            <div className="report-empty__filters">
              <span>
                Período consultado:{' '}
                <strong>{report.filters.periodLabel}</strong>
              </span>
              <span>
                Região: <strong>{report.filters.labels.region}</strong>
              </span>
              <span>
                Centro: <strong>{report.filters.labels.logisticCenter}</strong>
              </span>
              <span>
                Cidade: <strong>{report.filters.labels.city}</strong>
              </span>
            </div>
          </section>
        ) : report && hasResults ? (
          <div className="report-document">
            <header className="report-cover">
              <div className="report-cover__brand">
                <span className="report-cover__mark">
                  <FileBarChart2 size={24} />
                </span>
                <div>
                  <span>Controle de Postes e Cruzetas</span>
                  <strong>Relatório corporativo de estoque</strong>
                </div>
              </div>

              <div className="report-cover__title">
                <span className="report-cover__eyebrow">Relatório de histórico</span>
                <h2>RELATÓRIO DE CONTAGEM DE MATERIAIS</h2>
                <p>
                  Período: <strong>{report.filters.periodLabel}</strong>
                </p>
              </div>

              <div className="report-cover__meta">
                <div>
                  <span>Região</span>
                  <strong>{report.filters.labels.region}</strong>
                </div>
                <div>
                  <span>Centro logístico</span>
                  <strong>{report.filters.labels.logisticCenter}</strong>
                </div>
                <div>
                  <span>Cidade</span>
                  <strong>{report.filters.labels.city}</strong>
                </div>
                <div>
                  <span>Gerado em</span>
                  <strong>{formatDateTime(report.generatedAt)}</strong>
                </div>
              </div>

              <div className="report-cover__actions no-print">
                {canExportReports ? (
                  <Button onClick={handleExport} loading={exporting}>
                    <FileSpreadsheet size={17} />
                    Baixar relatório em Excel
                  </Button>
                ) : (
                  <span className="report-permission-note">
                    Exportação não liberada para o seu usuário.
                  </span>
                )}
                <Link to="/" className="btn btn--secondary">
                  <ArrowLeft size={17} />
                  Voltar ao início
                </Link>
              </div>
            </header>

            <section className="report-summary" aria-label="Resumo do relatório">
              <div className="report-summary__item">
                <span className="report-summary__icon">
                  <ClipboardList size={20} />
                </span>
                <div>
                  <strong>{formatNumber(report.summary.totalCounts)}</strong>
                  <span>Contagens realizadas</span>
                </div>
              </div>
              <div className="report-summary__item">
                <span className="report-summary__icon">
                  <Network size={20} />
                </span>
                <div>
                  <strong>{formatNumber(report.summary.totalCenters)}</strong>
                  <span>Centros logísticos</span>
                </div>
              </div>
              <div className="report-summary__item">
                <span className="report-summary__icon">
                  <MapPin size={20} />
                </span>
                <div>
                  <strong>{formatNumber(report.summary.totalCities)}</strong>
                  <span>Cidades contempladas</span>
                </div>
              </div>
              <div className="report-summary__item">
                <span className="report-summary__icon">
                  <Package size={20} />
                </span>
                <div>
                  <strong>{formatNumber(report.summary.totalMaterials)}</strong>
                  <span>Materiais diferentes</span>
                </div>
              </div>
              <div className="report-summary__item">
                <span className="report-summary__icon">
                  <Boxes size={20} />
                </span>
                <div>
                  <strong>{formatNumber(report.summary.totalUnits)}</strong>
                  <span>Total de unidades</span>
                </div>
              </div>
            </section>

            <div className="report-body">
              {report.groups.map((center) => {
                const centerCounts = center.cities.reduce(
                  (sum, city) => sum + city.counts.length,
                  0,
                );
                return (
                  <section className="report-center" key={`${center.id}-${center.name}`}>
                    <header className="report-center__header">
                      <div>
                        <span>Centro logístico</span>
                        <h2>{center.name}</h2>
                      </div>
                      <div className="report-center__meta">
                        <span>
                          {formatNumber(center.cities.length)}{' '}
                          {center.cities.length === 1 ? 'cidade' : 'cidades'}
                        </span>
                        <span>
                          {formatNumber(centerCounts)}{' '}
                          {centerCounts === 1 ? 'contagem' : 'contagens'}
                        </span>
                      </div>
                    </header>

                    {center.cities.map((city) => (
                      <section className="report-city" key={`${city.id}-${city.name}`}>
                        <header className="report-city__header">
                          <div>
                            <span>Cidade</span>
                            <h3>{city.name}</h3>
                          </div>
                          <span>
                            {formatNumber(city.counts.length)}{' '}
                            {city.counts.length === 1 ? 'contagem' : 'contagens'}
                          </span>
                        </header>

                        {city.counts.map((count) => (
                          <article className="report-count" key={count.id}>
                            <header className="report-count__header">
                              <div className="report-count__date">
                                <span className="report-count__icon">
                                  <CalendarDays size={18} />
                                </span>
                                <div>
                                  <span>Contagem realizada em</span>
                                  <strong>{formatDate(count.countDate)}</strong>
                                </div>
                              </div>
                              <div className="report-count__responsible">
                                <span className="report-count__icon">
                                  <UserRound size={18} />
                                </span>
                                <div>
                                  <span>Responsável</span>
                                  <strong>{count.responsible}</strong>
                                </div>
                              </div>
                              <div className="report-count__registered">
                                <span>Registrado em</span>
                                <strong>{formatDateTime(count.createdAt)}</strong>
                              </div>
                            </header>

                            <MaterialDisplayGroups items={count.items} compact />
                          </article>
                        ))}
                      </section>
                    ))}
                  </section>
                );
              })}
            </div>

            <footer className="report-footer">
              <div>
                <strong>Controle de Postes e Cruzetas</strong>
                <span>
                  Relatório gerado automaticamente em{' '}
                  {formatDateTime(report.generatedAt)}.
                </span>
              </div>
              <Link to="/" className="btn btn--secondary no-print">
                <ArrowLeft size={17} />
                Voltar ao início
              </Link>
            </footer>
          </div>
        ) : (
          <section className="card report-intro">
            <span className="report-intro__icon">
              <FileBarChart2 size={28} />
            </span>
            <div>
              <h2>Pronto para consolidar as contagens</h2>
              <p>
                Selecione um período ou uma localidade e clique em{' '}
                <strong>Consultar relatório</strong>. O resultado será organizado por
                centro logístico, cidade, contagem e materiais.
              </p>
              <div className="report-intro__points">
                <span>
                  <CalendarDays size={16} /> Datas reais do banco
                </span>
                <span>
                  <Network size={16} /> Agrupamento por centro e cidade
                </span>
                <span>
                  <FileSpreadsheet size={16} /> Exportação completa em Excel
                </span>
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
