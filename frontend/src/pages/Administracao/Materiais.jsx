import { useEffect, useMemo, useState } from 'react';
import { Package, Pencil, Plus, Power, RefreshCw, Search } from 'lucide-react';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import Badge from '../../components/Badge.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import Modal, { ConfirmDialog } from '../../components/Modal.jsx';
import { Input, Select } from '../../components/FormControls.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import {
  createMaterial,
  listMaterials,
  setMaterialStatus,
  updateMaterial,
} from '../../services/materialService.js';
import {
  MATERIAL_CATEGORY_OPTIONS,
  MATERIAL_TYPE_OPTIONS,
} from '../../utils/constants.js';
import {
  materialCategoryLabel,
  materialTypeLabel,
} from '../../utils/format.js';

const EMPTY_FORM = {
  code: '',
  description: '',
  type: 'CONCRETO',
  category: 'POSTE',
};

export default function MateriaisPage() {
  const toast = useToast();
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    search: '',
    type: '',
    category: '',
    status: '',
  });
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [statusTarget, setStatusTarget] = useState(null);
  const [statusSaving, setStatusSaving] = useState(false);

  async function load() {
    setLoading(true);
    setError('');
    try {
      setMaterials(await listMaterials({ includeInactive: true }));
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  const filtered = useMemo(() => {
    const term = filters.search.trim().toLowerCase();
    return materials.filter((material) => {
      if (filters.type && material.type !== filters.type) return false;
      if (filters.category && material.category !== filters.category) return false;
      if (filters.status === 'active' && !material.active) return false;
      if (filters.status === 'inactive' && material.active) return false;
      if (
        term &&
        !material.code.toLowerCase().includes(term) &&
        !material.description.toLowerCase().includes(term)
      ) {
        return false;
      }
      return true;
    });
  }, [filters, materials]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setModalOpen(true);
  }

  function openEdit(material) {
    setEditing(material);
    setForm({
      code: material.code,
      description: material.description,
      type: material.type,
      category: material.category,
    });
    setFormErrors({});
    setModalOpen(true);
  }

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setFormErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function handleSave(event) {
    event.preventDefault();
    const errors = {};
    if (!form.code.trim()) errors.code = 'Informe o código.';
    if (!form.description.trim()) errors.description = 'Informe a descrição.';
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      const payload = {
        code: form.code.trim(),
        description: form.description.trim(),
        type: form.type,
        category: form.category,
      };
      if (editing) {
        await updateMaterial(editing.id, payload);
        toast.success('Material atualizado', 'O cadastro foi salvo com sucesso.');
      } else {
        await createMaterial(payload);
        toast.success('Material criado', 'O material já está disponível nas contagens.');
      }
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
      await setMaterialStatus(statusTarget.id, !statusTarget.active);
      toast.success(
        statusTarget.active ? 'Material desativado' : 'Material ativado',
        statusTarget.active
          ? 'Ele deixa de aparecer em novas contagens, mas o histórico é preservado.'
          : 'Ele voltará a aparecer em novas contagens.',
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
        title="Materiais"
        description="Gerencie o catálogo de postes e cruzetas utilizado em todas as contagens."
        actions={
          <Button onClick={openCreate}>
            <Plus size={17} />
            Novo material
          </Button>
        }
      />

      <div className="admin-toolbar card">
        <div className="admin-toolbar__search">
          <Search size={17} aria-hidden="true" />
          <input
            className="input"
            type="search"
            placeholder="Buscar por código ou descrição"
            value={filters.search}
            onChange={(event) =>
              setFilters((current) => ({ ...current, search: event.target.value }))
            }
            aria-label="Buscar materiais"
          />
        </div>
        <div className="admin-toolbar__filters">
          <select
            className="input select"
            value={filters.type}
            onChange={(event) =>
              setFilters((current) => ({ ...current, type: event.target.value }))
            }
            aria-label="Filtrar por tipo"
          >
            <option value="">Todos os tipos</option>
            {MATERIAL_TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <select
            className="input select"
            value={filters.category}
            onChange={(event) =>
              setFilters((current) => ({ ...current, category: event.target.value }))
            }
            aria-label="Filtrar por categoria"
          >
            <option value="">Todas as categorias</option>
            {MATERIAL_CATEGORY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <select
            className="input select"
            value={filters.status}
            onChange={(event) =>
              setFilters((current) => ({ ...current, status: event.target.value }))
            }
            aria-label="Filtrar por status"
          >
            <option value="">Todos os status</option>
            <option value="active">Ativos</option>
            <option value="inactive">Inativos</option>
          </select>
          <Button variant="ghost" size="sm" onClick={() => setFilters({ search: '', type: '', category: '', status: '' })}>
            Limpar
          </Button>
        </div>
      </div>

      <div className="info-banner">
        <Package size={18} aria-hidden="true" />
        <p>
          Materiais desativados não aparecem em novas contagens, mas continuam
          preservados em todo o histórico. O código do material é único.
        </p>
      </div>

      <section className="card admin-table-card">
        <div className="admin-table-card__header">
          <div>
            <h2>Catálogo de materiais</h2>
            <p>
              {filtered.length} de {materials.length} materiais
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
            title="Não foi possível carregar os materiais"
            description={error}
            action={<Button onClick={load}>Tentar novamente</Button>}
          />
        ) : loading ? (
          <div className="skeleton-list">
            {[1, 2, 3, 4].map((item) => (
              <div className="skeleton skeleton--row" key={item} />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Package}
            title="Nenhum material encontrado"
            description="Ajuste os filtros ou cadastre um novo material."
            action={
              <Button onClick={openCreate}>
                <Plus size={16} />
                Novo material
              </Button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table responsive-table">
              <thead>
                <tr>
                  <th scope="col">Código</th>
                  <th scope="col">Descrição</th>
                  <th scope="col">Tipo</th>
                  <th scope="col">Categoria</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="text-right">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((material) => (
                  <tr key={material.id} className={material.active ? '' : 'row--muted'}>
                    <td data-label="Código">
                      <span className="mono strong">{material.code}</span>
                    </td>
                    <td data-label="Descrição">{material.description}</td>
                    <td data-label="Tipo">
                      <Badge tone={material.type === 'CONCRETO' ? 'concrete' : 'fiber'}>
                        {materialTypeLabel(material.type)}
                      </Badge>
                    </td>
                    <td data-label="Categoria">
                      {materialCategoryLabel(material.category)}
                    </td>
                    <td data-label="Status">
                      <Badge tone={material.active ? 'success' : 'neutral'} dot>
                        {material.active ? 'Ativo' : 'Inativo'}
                      </Badge>
                    </td>
                    <td data-label="Ações" className="text-right">
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn--secondary btn--xs"
                          onClick={() => openEdit(material)}
                        >
                          <Pencil size={14} />
                          Editar
                        </button>
                        <button
                          type="button"
                          className={`btn btn--xs ${material.active ? 'btn--danger-ghost' : 'btn--success-ghost'}`}
                          onClick={() => setStatusTarget(material)}
                        >
                          <Power size={14} />
                          {material.active ? 'Desativar' : 'Ativar'}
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
        title={editing ? 'Editar material' : 'Novo material'}
        description={
          editing
            ? 'As alterações não modificam contagens já registradas.'
            : 'O material ficará disponível imediatamente para novas contagens.'
        }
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
              {editing ? 'Salvar alterações' : 'Cadastrar material'}
            </Button>
          </>
        }
      >
        <form className="modal-form" onSubmit={handleSave} noValidate>
          <Input
            label="Código"
            required
            id="material-code"
            value={form.code}
            onChange={(event) => updateField('code', event.target.value)}
            error={formErrors.code}
            maxLength={30}
            placeholder="Ex.: 231228"
          />
          <Input
            label="Descrição"
            required
            id="material-description"
            value={form.description}
            onChange={(event) => updateField('description', event.target.value)}
            error={formErrors.description}
            maxLength={160}
            placeholder="Ex.: Poste 300/9"
          />
          <div className="form-grid form-grid--two">
            <Select
              label="Tipo"
              id="material-type"
              value={form.type}
              onChange={(event) => updateField('type', event.target.value)}
              error={formErrors.type}
            >
              {MATERIAL_TYPE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
            <Select
              label="Categoria"
              id="material-category"
              value={form.category}
              onChange={(event) => updateField('category', event.target.value)}
              error={formErrors.category}
            >
              {MATERIAL_CATEGORY_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </Select>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(statusTarget)}
        title={statusTarget?.active ? 'Desativar material?' : 'Ativar material?'}
        message={
          statusTarget?.active
            ? `${statusTarget?.description} deixará de aparecer nas novas contagens. Os registros históricos serão preservados.`
            : `${statusTarget?.description} voltará a aparecer nas novas contagens.`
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
