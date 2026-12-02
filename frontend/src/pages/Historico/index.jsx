import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CalendarDays,
  Filter,
  History,
  RefreshCw,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import Pagination from '../../components/Pagination.jsx';
import { Input, Select } from '../../components/FormControls.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { listCounts } from '../../services/countService.js';
import {
  listCities,
  listLogisticCenters,
  listRegions,
} from '../../services/logisticsService.js';
import { formatDate, formatDateTime } from '../../utils/format.js';
import { isValidDate } from '../../utils/validation.js';

const EMPTY_FORM = {
  mode: 'range',
  date: '',
  startDate: '',
  endDate: '',
  regionId: '',
  logisticCenterId: '',
  cityId: '',
  responsible: '',
};

function formFromSearchParams(params) {
  return {
    ...EMPTY_FORM,
    mode: params.get('date') ? 'date' : 'range',
    date: params.get('date') || '',
    startDate: params.get('startDate') || '',
    endDate: params.get('endDate') || '',
    regionId: params.get('regionId') || '',
    logisticCenterId: params.get('logisticCenterId') || '',
    cityId: params.get('cityId') || '',
    responsible: params.get('responsible') || '',
  };
}

export default function HistoricoPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();

  const [form, setForm] = useState(() => formFromSearchParams(searchParams));
  const [formErrors, setFormErrors] = useState({});
  const [regions, setRegions] = useState([]);
  const [centers, setCenters] = useState([]);
  const [cities, setCities] = useState([]);
  const [result, setResult] = useState({ data: [], pagination: null });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loadingCenters, setLoadingCenters] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const queryKey = searchParams.toString();

  useEffect(() => {
    setForm(formFromSearchParams(new URLSearchParams(queryKey)));
  }, [queryKey]);

  useEffect(() => {
    listRegions()
      .then(setRegions)
      .catch((loadError) => toast.error('Falha ao carregar regiões', loadError.message));
  }, []);

  useEffect(() => {
    let active = true;
    setLoadingCenters(true);
    listLogisticCenters({ regionId: form.regionId || undefined })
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
  }, [form.regionId]);

  useEffect(() => {
    let active = true;
    if (!form.logisticCenterId) {
      setCities([]);
      return () => {
        active = false;
      };
    }
    setLoadingCities(true);
    listCities({ logisticCenterId: form.logisticCenterId })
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
  }, [form.logisticCenterId]);

  useEffect(() => {
    let active = true;
    const params = Object.fromEntries(searchParams.entries());
    setLoading(true);
    setError('');

    listCounts({ ...params, limit: params.limit || 10 })
      .then((data) => {
        if (active) setResult(data);
      })
      .catch((loadError) => {
        if (active) {
          setError(loadError.message);
          setResult({ data: [], pagination: null });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [queryKey, reloadKey]);

  const activeFilterCount = useMemo(
    () =>
      ['date', 'startDate', 'endDate', 'regionId', 'logisticCenterId', 'cityId', 'responsible'].filter(
        (key) => Boolean(form[key]),
      ).length,
    [form],
  );

  function updateField(field, value) {
    setForm((current) => {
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
    setFormErrors((current) => ({ ...current, [field]: undefined }));
  }

  function setMode(mode) {
    setForm((current) => ({
      ...current,
      mode,
      date: mode === 'range' ? '' : current.date,
      startDate: mode === 'date' ? '' : current.startDate,
      endDate: mode === 'date' ? '' : current.endDate,
    }));
    setFormErrors({});
  }

  function handleSubmit(event) {
    event.preventDefault();
    const errors = {};

    if (form.mode === 'date') {
      if (!form.date) errors.date = 'Informe a data que deseja consultar.';
      else if (!isValidDate(form.date)) errors.date = 'Informe uma data válida.';
    } else {
      if (form.startDate && !isValidDate(form.startDate)) {
        errors.startDate = 'Data inicial inválida.';
      }
      if (form.endDate && !isValidDate(form.endDate)) {
        errors.endDate = 'Data final inválida.';
      }
      if (
        form.startDate &&
        form.endDate &&
        !errors.startDate &&
        !errors.endDate &&
        form.startDate > form.endDate
      ) {
        errors.startDate = 'A data inicial não pode ser posterior à final.';
      }
    }

    setFormErrors(errors);
    if (Object.keys(errors).length > 0) {
      toast.error('Filtros inválidos', 'Revise as datas informadas.');
      return;
    }

    const params = { page: 1, limit: 10 };
    if (form.mode === 'date') params.date = form.date;
    else {
      if (form.startDate) params.startDate = form.startDate;
      if (form.endDate) params.endDate = form.endDate;
    }
    if (form.regionId) params.regionId = form.regionId;
    if (form.logisticCenterId) params.logisticCenterId = form.logisticCenterId;
    if (form.cityId) params.cityId = form.cityId;
    if (form.responsible.trim()) params.responsible = form.responsible.trim();

    setSearchParams(params);
  }

  function clearFilters() {
    setForm(EMPTY_FORM);
    setFormErrors({});
    setSearchParams({});
  }

  function changePage(nextPage) {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(nextPage));
    setSearchParams(next);
  }

  const counts = result.data || [];
  const pagination = result.pagination;

  return (
    <div className="page page--historico">
      <PageHeader
        eyebrow="Consulta"
        title="Histórico de contagens"
        description="Consulte os registros realizados, com filtros por período, localidade e responsável."
        actions={
          <Link to="/relatorio" className="btn btn--secondary">
            <SlidersHorizontal size={17} />
            Relatório consolidado
          </Link>
        }
      />

      <section className="card filter-card" aria-label="Filtros do histórico">
        <div className="filter-card__header">
          <div>
            <span className="section-kicker">
              <Filter size={14} aria-hidden="true" /> Filtros
            </span>
            <h2>Refine a consulta</h2>
          </div>
          {activeFilterCount > 0 ? (
            <span className="filter-count">{activeFilterCount} filtro(s) preenchido(s)</span>
          ) : null}
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="segmented" role="group" aria-label="Modo de filtro por data">
            <button
              type="button"
              className={form.mode === 'range' ? 'is-active' : ''}
              onClick={() => setMode('range')}
              aria-pressed={form.mode === 'range'}
            >
              Período
            </button>
            <button
              type="button"
              className={form.mode === 'date' ? 'is-active' : ''}
              onClick={() => setMode('date')}
              aria-pressed={form.mode === 'date'}
            >
              Data específica
            </button>
          </div>

          <div className="form-grid form-grid--filters">
            {form.mode === 'range' ? (
              <>
                <Input
                  label="Data inicial"
                  type="date"
                  id="filter-start"
                  value={form.startDate}
                  onChange={(event) => updateField('startDate', event.target.value)}
                  error={formErrors.startDate}
                />
                <Input
                  label="Data final"
                  type="date"
                  id="filter-end"
                  value={form.endDate}
                  onChange={(event) => updateField('endDate', event.target.value)}
                  error={formErrors.endDate}
                />
              </>
            ) : (
              <Input
                label="Data da contagem"
                type="date"
                id="filter-date"
                value={form.date}
                onChange={(event) => updateField('date', event.target.value)}
                error={formErrors.date}
              />
            )}

            <Select
              label="Região"
              id="filter-region"
              placeholder="Todas as regiões"
              value={form.regionId}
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
              id="filter-center"
              placeholder={
                loadingCenters ? 'Carregando...' : 'Todos os centros'
              }
              value={form.logisticCenterId}
              onChange={(event) => updateField('logisticCenterId', event.target.value)}
              disabled={loadingCenters}
            >
              {centers.map((center) => (
                <option key={center.id} value={center.id}>
                  {center.name}
                  {form.regionId ? '' : ` — ${center.region.name}`}
                </option>
              ))}
            </Select>

            <Select
              label="Cidade"
              id="filter-city"
              placeholder={
                !form.logisticCenterId
                  ? 'Selecione o centro'
                  : loadingCities
                    ? 'Carregando...'
                    : 'Todas as cidades'
              }
              value={form.cityId}
              onChange={(event) => updateField('cityId', event.target.value)}
              disabled={!form.logisticCenterId || loadingCities}
            >
              {cities.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </Select>

            <Input
              label="Responsável"
              id="filter-responsible"
              placeholder="Nome do responsável"
              value={form.responsible}
              onChange={(event) => updateField('responsible', event.target.value)}
              maxLength={160}
            />
          </div>

          <div className="filter-card__actions">
            <Button variant="ghost" onClick={clearFilters} disabled={loading}>
              <RotateCcw size={16} />
              Limpar filtros
            </Button>
            <Button type="submit" loading={loading}>
              <Search size={16} />
              Consultar
            </Button>
          </div>
        </form>
      </section>

      <section className="card results-card">
        <div className="results-card__header">
          <div>
            <h2>Registros encontrados</h2>
            <p>
              {pagination
                ? `${pagination.total} contagem(ns) encontrada(s), da mais recente para a mais antiga.`
                : 'Consultando registros...'}
            </p>
          </div>
          <span className="results-card__badge">
            <CalendarDays size={16} aria-hidden="true" />
            Histórico imutável
          </span>
        </div>

        {error ? (
          <EmptyState
            icon={RefreshCw}
            title="Não foi possível consultar o histórico"
            description={error}
            action={
              <Button onClick={() => setReloadKey((current) => current + 1)}>
                Tentar novamente
              </Button>
            }
          />
        ) : loading ? (
          <div className="skeleton-list" aria-label="Carregando histórico">
            {[1, 2, 3, 4].map((item) => (
              <div className="skeleton skeleton--row" key={item} />
            ))}
          </div>
        ) : counts.length === 0 ? (
          <EmptyState
            icon={History}
            title="Nenhuma contagem encontrada"
            description="Não há registros para os filtros selecionados. Ajuste os filtros ou limpe a consulta."
            action={
              <Button variant="secondary" onClick={clearFilters}>
                Limpar filtros
              </Button>
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table responsive-table history-table">
                <thead>
                  <tr>
                    <th scope="col">Data</th>
                    <th scope="col">Região</th>
                    <th scope="col">Centro logístico</th>
                    <th scope="col">Cidade</th>
                    <th scope="col">Responsável</th>
                    <th scope="col">Registrado em</th>
                    <th scope="col" className="text-right">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {counts.map((count) => (
                    <tr key={count.id}>
                      <td data-label="Data">
                        <strong>{formatDate(count.countDate)}</strong>
                      </td>
                      <td data-label="Região">{count.region.name}</td>
                      <td data-label="Centro logístico">
                        {count.logisticCenter.name}
                      </td>
                      <td data-label="Cidade">{count.city.name}</td>
                      <td data-label="Responsável">{count.responsible}</td>
                      <td data-label="Registrado em">
                        <span className="muted">{formatDateTime(count.createdAt)}</span>
                      </td>
                      <td data-label="Ações" className="text-right">
                        <Link
                          to={`/historico/${count.id}`}
                          className="btn btn--secondary btn--xs"
                        >
                          Ver detalhes
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {pagination ? (
              <Pagination
                page={pagination.page}
                totalPages={pagination.totalPages}
                total={pagination.total}
                onPageChange={changePage}
                loading={loading}
              />
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}
