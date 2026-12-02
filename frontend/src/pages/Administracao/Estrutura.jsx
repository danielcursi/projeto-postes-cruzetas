import { useEffect, useMemo, useState } from 'react';
import {
  Building2,
  Map,
  Network,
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
  createLogisticCenter,
  createRegion,
  listLogisticCenters,
  listRegions,
  setLogisticCenterStatus,
  setRegionStatus,
  updateLogisticCenter,
  updateRegion,
} from '../../services/logisticsService.js';

export default function EstruturaPage() {
  const toast = useToast();
  const [tab, setTab] = useState('regions');
  const [regions, setRegions] = useState([]);
  const [centers, setCenters] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({ name: '', regionId: '' });
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [statusTarget, setStatusTarget] = useState(null);
  const [statusSaving, setStatusSaving] = useState(false);

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [regionData, centerData] = await Promise.all([
        listRegions({ includeInactive: true }),
        listLogisticCenters({ includeInactive: true }),
      ]);
      setRegions(regionData);
      setCenters(centerData);
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    setSearch('');
  }, [tab]);

  const activeRegions = regions.filter((region) => region.active);

  const filteredRegions = useMemo(() => {
    const term = search.trim().toLowerCase();
    return regions.filter((region) => region.name.toLowerCase().includes(term));
  }, [regions, search]);

  const filteredCenters = useMemo(() => {
    const term = search.trim().toLowerCase();
    return centers.filter(
      (center) =>
        center.name.toLowerCase().includes(term) ||
        center.region.name.toLowerCase().includes(term),
    );
  }, [centers, search]);

  function openRegionModal(region = null) {
    setForm({ name: region?.name || '', regionId: '' });
    setFormErrors({});
    setModal({ kind: 'region', editing: region });
  }

  function openCenterModal(center = null) {
    setForm({ name: center?.name || '', regionId: center?.regionId || '' });
    setFormErrors({});
    setModal({ kind: 'center', editing: center });
  }

  async function handleSave(event) {
    event?.preventDefault();
    const errors = {};
    if (!form.name.trim()) errors.name = 'Informe o nome.';
    if (modal.kind === 'center' && !form.regionId) {
      errors.regionId = 'Selecione a região.';
    }
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      if (modal.kind === 'region') {
        const payload = { name: form.name.trim() };
        if (modal.editing) await updateRegion(modal.editing.id, payload);
        else await createRegion(payload);
        toast.success(
          modal.editing ? 'Região atualizada' : 'Região criada',
          'O cadastro foi salvo com sucesso.',
        );
      } else {
        const payload = { name: form.name.trim(), regionId: form.regionId };
        if (modal.editing) await updateLogisticCenter(modal.editing.id, payload);
        else await createLogisticCenter(payload);
        toast.success(
          modal.editing ? 'Centro atualizado' : 'Centro logístico criado',
          'O cadastro foi salvo com sucesso.',
        );
      }
      setModal(null);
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
      if (statusTarget.kind === 'region') {
        await setRegionStatus(statusTarget.item.id, !statusTarget.item.active);
      } else {
        await setLogisticCenterStatus(statusTarget.item.id, !statusTarget.item.active);
      }
      toast.success(
        statusTarget.item.active ? 'Cadastro desativado' : 'Cadastro ativado',
        'Os registros históricos permanecem intactos.',
      );
      setStatusTarget(null);
      await load();
    } catch (statusError) {
      toast.error('Não foi possível alterar o status', statusError.message);
    } finally {
      setStatusSaving(false);
    }
  }

  const isRegionModal = modal?.kind === 'region';

  return (
    <div className="page page--admin">
      <PageHeader
        eyebrow="Administração"
        title="Regiões e centros logísticos"
        description="Organize a hierarquia Região → Centro logístico → Cidade utilizada nas contagens."
        actions={
          <Button
            onClick={() =>
              tab === 'regions' ? openRegionModal() : openCenterModal()
            }
            disabled={tab === 'centers' && activeRegions.length === 0}
            title={
              tab === 'centers' && activeRegions.length === 0
                ? 'Cadastre uma região ativa primeiro'
                : undefined
            }
          >
            <Plus size={17} />
            {tab === 'regions' ? 'Nova região' : 'Novo centro'}
          </Button>
        }
      />

      <div className="admin-tabs" role="tablist" aria-label="Estrutura logística">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'regions'}
          className={tab === 'regions' ? 'is-active' : ''}
          onClick={() => setTab('regions')}
        >
          <Map size={17} />
          Regiões
          <span>{regions.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'centers'}
          className={tab === 'centers' ? 'is-active' : ''}
          onClick={() => setTab('centers')}
        >
          <Network size={17} />
          Centros logísticos
          <span>{centers.length}</span>
        </button>
      </div>

      <div className="admin-toolbar card">
        <div className="admin-toolbar__search">
          <Search size={17} aria-hidden="true" />
          <input
            className="input"
            type="search"
            placeholder={
              tab === 'regions'
                ? 'Buscar regiões por nome'
                : 'Buscar centros ou regiões'
            }
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Buscar cadastros"
          />
        </div>
        <Button variant="ghost" size="sm" onClick={load} loading={loading}>
          <RefreshCw size={16} />
          Atualizar
        </Button>
      </div>

      <section className="card admin-table-card">
        <div className="admin-table-card__header">
          <div>
            <h2>{tab === 'regions' ? 'Regiões cadastradas' : 'Centros logísticos'}</h2>
            <p>
              {tab === 'regions'
                ? 'Cada centro logístico pertence a uma região.'
                : 'Cada cidade deve estar vinculada a um centro logístico.'}
            </p>
          </div>
        </div>

        {error ? (
          <EmptyState
            icon={RefreshCw}
            title="Não foi possível carregar a estrutura"
            description={error}
            action={<Button onClick={load}>Tentar novamente</Button>}
          />
        ) : loading ? (
          <div className="skeleton-list">
            {[1, 2, 3].map((item) => (
              <div className="skeleton skeleton--row" key={item} />
            ))}
          </div>
        ) : tab === 'regions' ? (
          filteredRegions.length === 0 ? (
            <EmptyState
              icon={Map}
              title="Nenhuma região encontrada"
              description="Cadastre a primeira região para iniciar a estrutura logística."
              action={
                <Button onClick={() => openRegionModal()}>
                  <Plus size={16} />
                  Nova região
                </Button>
              }
            />
          ) : (
            <div className="table-wrap">
              <table className="table responsive-table">
                <thead>
                  <tr>
                    <th scope="col">Região</th>
                    <th scope="col">Centros logísticos</th>
                    <th scope="col">Contagens</th>
                    <th scope="col">Status</th>
                    <th scope="col" className="text-right">
                      Ações
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRegions.map((region) => (
                    <tr key={region.id} className={region.active ? '' : 'row--muted'}>
                      <td data-label="Região">
                        <strong>{region.name}</strong>
                      </td>
                      <td data-label="Centros logísticos">
                        {region._count?.logisticCenters ?? 0}
                      </td>
                      <td data-label="Contagens">{region._count?.counts ?? 0}</td>
                      <td data-label="Status">
                        <Badge tone={region.active ? 'success' : 'neutral'} dot>
                          {region.active ? 'Ativa' : 'Inativa'}
                        </Badge>
                      </td>
                      <td data-label="Ações" className="text-right">
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn--secondary btn--xs"
                            onClick={() => openRegionModal(region)}
                          >
                            <Pencil size={14} />
                            Editar
                          </button>
                          <button
                            type="button"
                            className={`btn btn--xs ${region.active ? 'btn--danger-ghost' : 'btn--success-ghost'}`}
                            onClick={() =>
                              setStatusTarget({ kind: 'region', item: region })
                            }
                          >
                            <Power size={14} />
                            {region.active ? 'Desativar' : 'Ativar'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : filteredCenters.length === 0 ? (
          <EmptyState
            icon={Building2}
            title="Nenhum centro encontrado"
            description="Cadastre um centro logístico vinculado a uma região ativa."
            action={
              <Button
                onClick={() => openCenterModal()}
                disabled={activeRegions.length === 0}
              >
                <Plus size={16} />
                Novo centro
              </Button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table responsive-table">
              <thead>
                <tr>
                  <th scope="col">Centro logístico</th>
                  <th scope="col">Região</th>
                  <th scope="col">Cidades</th>
                  <th scope="col">Contagens</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="text-right">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredCenters.map((center) => (
                  <tr key={center.id} className={center.active ? '' : 'row--muted'}>
                    <td data-label="Centro logístico">
                      <strong>{center.name}</strong>
                    </td>
                    <td data-label="Região">{center.region.name}</td>
                    <td data-label="Cidades">{center._count?.cities ?? 0}</td>
                    <td data-label="Contagens">{center._count?.counts ?? 0}</td>
                    <td data-label="Status">
                      <Badge tone={center.active ? 'success' : 'neutral'} dot>
                        {center.active ? 'Ativo' : 'Inativo'}
                      </Badge>
                    </td>
                    <td data-label="Ações" className="text-right">
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn--secondary btn--xs"
                          onClick={() => openCenterModal(center)}
                        >
                          <Pencil size={14} />
                          Editar
                        </button>
                        <button
                          type="button"
                          className={`btn btn--xs ${center.active ? 'btn--danger-ghost' : 'btn--success-ghost'}`}
                          onClick={() =>
                            setStatusTarget({ kind: 'center', item: center })
                          }
                        >
                          <Power size={14} />
                          {center.active ? 'Desativar' : 'Ativar'}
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
        open={Boolean(modal)}
        onClose={saving ? undefined : () => setModal(null)}
        title={
          isRegionModal
            ? modal?.editing
              ? 'Editar região'
              : 'Nova região'
            : modal?.editing
              ? 'Editar centro logístico'
              : 'Novo centro logístico'
        }
        description={
          isRegionModal
            ? 'A região agrupa centros logísticos e permite filtrar as contagens.'
            : 'Vincule o centro a uma região para manter a hierarquia logística.'
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setModal(null)} disabled={saving}>
              Cancelar
            </Button>
            <Button onClick={handleSave} loading={saving}>
              {modal?.editing ? 'Salvar alterações' : 'Cadastrar'}
            </Button>
          </>
        }
      >
        <form className="modal-form" onSubmit={handleSave} noValidate>
          <Input
            label={isRegionModal ? 'Nome da região' : 'Nome do centro logístico'}
            required
            id="structure-name"
            value={form.name}
            onChange={(event) => {
              setForm((current) => ({ ...current, name: event.target.value }));
              setFormErrors((current) => ({ ...current, name: undefined }));
            }}
            error={formErrors.name}
            maxLength={120}
            placeholder={isRegionModal ? 'Ex.: Região Centro' : 'Ex.: Centro Iguatu'}
          />
          {!isRegionModal ? (
            <Select
              label="Região"
              required
              id="structure-region"
              placeholder="Selecione a região"
              value={form.regionId}
              onChange={(event) => {
                setForm((current) => ({ ...current, regionId: event.target.value }));
                setFormErrors((current) => ({ ...current, regionId: undefined }));
              }}
              error={formErrors.regionId}
            >
              {regions.map((region) => (
                <option key={region.id} value={region.id} disabled={!region.active}>
                  {region.name}
                  {region.active ? '' : ' (inativa)'}
                </option>
              ))}
            </Select>
          ) : null}
          {!isRegionModal && activeRegions.length === 0 ? (
            <div className="inline-alert inline-alert--warning">
              Cadastre ou ative uma região antes de criar centros logísticos.
            </div>
          ) : null}
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(statusTarget)}
        title={
          statusTarget?.item.active ? 'Desativar cadastro?' : 'Ativar cadastro?'
        }
        message={
          statusTarget?.item.active
            ? `${statusTarget?.item.name} será desativado. Ele não aparecerá em novos cadastros e contagens, mas o histórico será preservado.`
            : `${statusTarget?.item.name} voltará a ser exibido nos formulários e filtros.`
        }
        confirmLabel={statusTarget?.item.active ? 'Desativar' : 'Ativar'}
        variant={statusTarget?.item.active ? 'danger' : 'primary'}
        loading={statusSaving}
        onCancel={() => setStatusTarget(null)}
        onConfirm={confirmStatusChange}
      />
    </div>
  );
}
