import { useEffect, useMemo, useState } from 'react';
import {
  MapPin,
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
} from 'lucide-react';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import Badge from '../../components/Badge.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import Modal, { ConfirmDialog } from '../../components/Modal.jsx';
import { Input, Select } from '../../components/FormControls.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import {
  createCity,
  listCities,
  listLogisticCenters,
  listRegions,
  setCityStatus,
  updateCity,
} from '../../services/logisticsService.js';

export default function CidadesPage() {
  const toast = useToast();
  const [cities, setCities] = useState([]);
  const [centers, setCenters] = useState([]);
  const [regions, setRegions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    regionId: '',
    logisticCenterId: '',
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({ name: '', logisticCenterId: '' });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [statusTarget, setStatusTarget] = useState(null);
  const [statusSaving, setStatusSaving] = useState(false);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [cityData, centerData, regionData] = await Promise.all([
        listCities({ includeInactive: true }),
        listLogisticCenters({ includeInactive: true }),
        listRegions({ includeInactive: true }),
      ]);
      setCities(cityData);
      setCenters(centerData);
      setRegions(regionData);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const activeCenters = centers.filter((center) => center.active);

  const centerOptions = useMemo(() => {
    if (!filters.regionId) return centers;
    return centers.filter((center) => center.regionId === filters.regionId);
  }, [centers, filters.regionId]);

  const filtered = useMemo(() => {
    const term = filters.search.trim().toLowerCase();
    return cities.filter((city) => {
      if (
        filters.regionId &&
        city.logisticCenter.region.id !== filters.regionId
      ) {
        return false;
      }
      if (
        filters.logisticCenterId &&
        city.logisticCenterId !== filters.logisticCenterId
      ) {
        return false;
      }
      if (
        term &&
        !city.name.toLowerCase().includes(term) &&
        !city.logisticCenter.name.toLowerCase().includes(term)
      ) {
        return false;
      }
      return true;
    });
  }, [cities, filters]);

  function openCreate() {
    setEditing(null);
    setForm({ name: '', logisticCenterId: '' });
    setFormErrors({});
    setModalOpen(true);
  }

  function openEdit(city) {
    setEditing(city);
    setForm({ name: city.name, logisticCenterId: city.logisticCenterId });
    setFormErrors({});
    setModalOpen(true);
  }

  async function handleSave(event) {
    event?.preventDefault();
    const errors = {};
    if (!form.name.trim()) errors.name = 'Informe o nome da cidade.';
    if (!form.logisticCenterId) {
      errors.logisticCenterId = 'Selecione o centro logístico.';
    }
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        logisticCenterId: form.logisticCenterId,
      };
      if (editing) await updateCity(editing.id, payload);
      else await createCity(payload);
      toast.success(
        editing ? 'Cidade atualizada' : 'Cidade criada',
        'O cadastro foi salvo com sucesso.',
      );
      setModalOpen(false);
      await load();
    } catch (saveError) {
      const fieldErrors = {};
      for (const detail of saveError.details || []) {
        if (detail.field) fieldErrors[detail.field] = detail.message;
      }
      setFormErrors((current) => ({ ...current, ...fieldErrors }));
      toast.error('Não foi possível salvar', saveError.message);
    } finally {
      setSaving(false);
    }
  }

  async function confirmStatusChange() {
    if (!statusTarget) return;
    setStatusSaving(true);
    try {
      await setCityStatus(statusTarget.id, !statusTarget.active);
      toast.success(
        statusTarget.active ? 'Cidade desativada' : 'Cidade ativada',
        'Os registros históricos permanecem preservados.',
      );
      setStatusTarget(null);
      await load();
    } catch (statusError) {
      toast.error('Não foi possível alterar o status', statusError.message);
    } finally {
      setStatusSaving(false);
    }
  }

  return (
    <div className="page page--admin">
      <PageHeader
        eyebrow="Administração"
        title="Cidades"
        description="Cadastre as cidades vinculadas a cada centro logístico."
        actions={
          <Button
            onClick={openCreate}
            disabled={activeCenters.length === 0}
            title={
              activeCenters.length === 0
                ? 'Cadastre um centro logístico ativo primeiro'
                : undefined
            }
          >
            <Plus size={17} />
            Nova cidade
          </Button>
        }
      />

      <div className="admin-toolbar card">
        <div className="admin-toolbar__search">
          <Search size={17} aria-hidden="true" />
          <input
            className="input"
            type="search"
            placeholder="Buscar por cidade ou centro"
            value={filters.search}
            onChange={(event) =>
              setFilters((current) => ({ ...current, search: event.target.value }))
            }
            aria-label="Buscar cidades"
          />
        </div>
        <div className="admin-toolbar__filters">
          <select
            className="input select"
            value={filters.regionId}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                regionId: event.target.value,
                logisticCenterId: '',
              }))
            }
            aria-label="Filtrar por região"
          >
            <option value="">Todas as regiões</option>
            {regions.map((region) => (
              <option key={region.id} value={region.id}>
                {region.name}
              </option>
            ))}
          </select>
          <select
            className="input select"
            value={filters.logisticCenterId}
            onChange={(event) =>
              setFilters((current) => ({
                ...current,
                logisticCenterId: event.target.value,
              }))
            }
            aria-label="Filtrar por centro logístico"
          >
            <option value="">Todos os centros</option>
            {centerOptions.map((center) => (
              <option key={center.id} value={center.id}>
                {center.name}
              </option>
            ))}
          </select>
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              setFilters({ search: '', regionId: '', logisticCenterId: '' })
            }
          >
            Limpar
          </Button>
        </div>
      </div>

      <section className="card admin-table-card">
        <div className="admin-table-card__header">
          <div>
            <h2>Cidades cadastradas</h2>
            <p>
              {filtered.length} de {cities.length} cidades
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={load} loading={loading}>
            <RefreshCw size={16} />
            Atualizar
          </Button>
        </div>

        {error ? (
          <EmptyState
            icon={RefreshCw}
            title="Não foi possível carregar as cidades"
            description={error}
            action={<Button onClick={load}>Tentar novamente</Button>}
          />
        ) : loading ? (
          <div className="skeleton-list">
            {[1, 2, 3].map((item) => (
              <div className="skeleton skeleton--row" key={item} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={MapPin}
            title="Nenhuma cidade encontrada"
            description="Ajuste os filtros ou cadastre uma cidade em um centro logístico ativo."
            action={
              <Button
                onClick={openCreate}
                disabled={activeCenters.length === 0}
              >
                <Plus size={16} />
                Nova cidade
              </Button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table responsive-table">
              <thead>
                <tr>
                  <th scope="col">Cidade</th>
                  <th scope="col">Centro logístico</th>
                  <th scope="col">Região</th>
                  <th scope="col">Contagens</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="text-right">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((city) => (
                  <tr key={city.id} className={city.active ? '' : 'row--muted'}>
                    <td data-label="Cidade">
                      <strong>{city.name}</strong>
                    </td>
                    <td data-label="Centro logístico">{city.logisticCenter.name}</td>
                    <td data-label="Região">{city.logisticCenter.region.name}</td>
                    <td data-label="Contagens">{city._count?.counts ?? 0}</td>
                    <td data-label="Status">
                      <Badge tone={city.active ? 'success' : 'neutral'} dot>
                        {city.active ? 'Ativa' : 'Inativa'}
                      </Badge>
                    </td>
                    <td data-label="Ações" className="text-right">
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn--secondary btn--xs"
                          onClick={() => openEdit(city)}
                        >
                          <Pencil size={14} />
                          Editar
                        </button>
                        <button
                          type="button"
                          className={`btn btn--xs ${city.active ? 'btn--danger-ghost' : 'btn--success-ghost'}`}
                          onClick={() => setStatusTarget(city)}
                        >
                          <Power size={14} />
                          {city.active ? 'Desativar' : 'Ativar'}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Modal
        open={modalOpen}
        onClose={saving ? undefined : () => setModalOpen(false)}
        title={editing ? 'Editar cidade' : 'Nova cidade'}
        description="A cidade precisa estar vinculada a um centro logístico."
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => setModalOpen(false)}
              disabled={saving}
            >
              Cancelar
            </Button>
            <Button onClick={handleSave} loading={saving}>
              {editing ? 'Salvar alterações' : 'Cadastrar cidade'}
            </Button>
          </>
        }
      >
        <form className="modal-form" onSubmit={handleSave} noValidate>
          <Input
            label="Nome da cidade"
            required
            id="city-name"
            value={form.name}
            onChange={(event) => {
              setForm((current) => ({ ...current, name: event.target.value }));
              setFormErrors((current) => ({ ...current, name: undefined }));
            }}
            error={formErrors.name}
            maxLength={120}
            placeholder="Ex.: Iguatu"
          />
          <Select
            label="Centro logístico"
            required
            id="city-center"
            placeholder="Selecione o centro logístico"
            value={form.logisticCenterId}
            onChange={(event) => {
              setForm((current) => ({
                ...current,
                logisticCenterId: event.target.value,
              }));
              setFormErrors((current) => ({
                ...current,
                logisticCenterId: undefined,
              }));
            }}
            error={formErrors.logisticCenterId}
          >
            {centers.map((center) => (
              <option key={center.id} value={center.id} disabled={!center.active}>
                {center.name} — {center.region.name}
                {center.active ? '' : ' (inativo)'}
              </option>
            ))}
          </Select>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(statusTarget)}
        title={statusTarget?.active ? 'Desativar cidade?' : 'Ativar cidade?'}
        message={
          statusTarget?.active
            ? `${statusTarget?.name} não aparecerá em novas contagens. O histórico será mantido.`
            : `${statusTarget?.name} voltará a aparecer nas novas contagens.`
        }
        confirmLabel={statusTarget?.active ? 'Desativar' : 'Ativar'}
        variant={statusTarget?.active ? 'danger' : 'primary'}
        loading={statusSaving}
        onCancel={() => setStatusTarget(null)}
        onConfirm={confirmStatusChange}
      />
    </div>
  );
}
