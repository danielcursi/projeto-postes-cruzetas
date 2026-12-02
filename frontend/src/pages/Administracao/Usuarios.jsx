import { useEffect, useMemo, useState } from 'react';
import {
  Pencil,
  Plus,
  Power,
  RefreshCw,
  Search,
  ShieldCheck,
  Users,
} from 'lucide-react';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import Badge from '../../components/Badge.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import Modal, { ConfirmDialog } from '../../components/Modal.jsx';
import { Input, Select, Toggle } from '../../components/FormControls.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import {
  createUser,
  listUsers,
  setUserStatus,
  updateUser,
} from '../../services/userService.js';
import { getInitials, roleLabel } from '../../utils/format.js';

const EMPTY_FORM = {
  name: '',
  email: '',
  password: '',
  role: 'USER',
  active: true,
  canViewReports: true,
  canExportReports: true,
};

export default function UsuariosPage() {
  const toast = useToast();
  const { user: currentUser, refreshUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({ search: '', role: '', status: '' });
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
      setUsers(await listUsers());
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
    return users.filter((user) => {
      if (filters.role && user.role !== filters.role) return false;
      if (filters.status === 'active' && !user.active) return false;
      if (filters.status === 'inactive' && user.active) return false;
      if (
        term &&
        !user.name.toLowerCase().includes(term) &&
        !user.email.toLowerCase().includes(term)
      ) {
        return false;
      }
      return true;
    });
  }, [filters, users]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    setFormErrors({});
    setModalOpen(true);
  }

  function openEdit(user) {
    setEditing(user);
    setForm({
      name: user.name,
      email: user.email,
      password: '',
      role: user.role,
      active: user.active,
      canViewReports: user.canViewReports,
      canExportReports: user.canExportReports,
    });
    setFormErrors({});
    setModalOpen(true);
  }

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setFormErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function handleSave(event) {
    event?.preventDefault();
    const errors = {};
    if (form.name.trim().length < 2) errors.name = 'Informe o nome completo.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      errors.email = 'Informe um e-mail válido.';
    }
    if (!editing && !form.password) {
      errors.password = 'Defina a senha inicial.';
    } else if (form.password) {
      if (form.password.length < 10) {
        errors.password = 'A senha deve ter pelo menos 10 caracteres.';
      } else if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
        errors.password = 'A senha deve conter letras e números.';
      }
    }
    setFormErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim(),
        role: form.role,
        active: form.active,
        canViewReports: form.canViewReports,
        canExportReports: form.canExportReports,
      };
      if (form.password) payload.password = form.password;
      if (editing) payload.password = form.password || undefined;
      if (!editing) payload.password = form.password;

      if (editing) {
        await updateUser(editing.id, payload);
        toast.success('Usuário atualizado', 'O cadastro foi salvo com sucesso.');
      } else {
        await createUser(payload);
        toast.success('Usuário criado', 'O acesso já pode ser utilizado.');
      }

      setModalOpen(false);
      await load();
      if (editing?.id === currentUser.id) await refreshUser();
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
      await setUserStatus(statusTarget.id, !statusTarget.active);
      toast.success(
        statusTarget.active ? 'Usuário desativado' : 'Usuário ativado',
        statusTarget.active
          ? 'O acesso ao sistema foi bloqueado imediatamente.'
          : 'O usuário poderá acessar o sistema novamente.',
      );
      setStatusTarget(null);
      await load();
    } catch (statusError) {
      toast.error('Não foi possível alterar o status', statusError.message);
    } finally {
      setStatusSaving(false);
    }
  }

  const isSelf = editing?.id === currentUser.id;

  return (
    <div className="page page--admin">
      <PageHeader
        eyebrow="Administração"
        title="Usuários"
        description="Controle quem acessa o sistema e quais permissões cada perfil possui."
        actions={
          <Button onClick={openCreate}>
            <Plus size={17} />
            Novo usuário
          </Button>
        }
      />

      <div className="info-banner">
        <ShieldCheck size={18} aria-hidden="true" />
        <p>
          Administradores acessam todas as funcionalidades. Usuários comuns podem
          realizar contagens e consultar dados conforme as permissões definidas.
        </p>
      </div>

      <div className="admin-toolbar card">
        <div className="admin-toolbar__search">
          <Search size={17} aria-hidden="true" />
          <input
            className="input"
            type="search"
            placeholder="Buscar por nome ou e-mail"
            value={filters.search}
            onChange={(event) =>
              setFilters((current) => ({ ...current, search: event.target.value }))
            }
            aria-label="Buscar usuários"
          />
        </div>
        <div className="admin-toolbar__filters">
          <select
            className="input select"
            value={filters.role}
            onChange={(event) =>
              setFilters((current) => ({ ...current, role: event.target.value }))
            }
            aria-label="Filtrar por perfil"
          >
            <option value="">Todos os perfis</option>
            <option value="ADMIN">Administradores</option>
            <option value="USER">Usuários comuns</option>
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
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setFilters({ search: '', role: '', status: '' })}
          >
            Limpar
          </Button>
        </div>
      </div>

      <section className="card admin-table-card">
        <div className="admin-table-card__header">
          <div>
            <h2>Usuários do sistema</h2>
            <p>
              {filtered.length} de {users.length} usuários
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
            title="Não foi possível carregar os usuários"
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
            icon={Users}
            title="Nenhum usuário encontrado"
            description="Ajuste os filtros ou crie um novo usuário."
            action={
              <Button onClick={openCreate}>
                <Plus size={16} />
                Novo usuário
              </Button>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="table responsive-table">
              <thead>
                <tr>
                  <th scope="col">Usuário</th>
                  <th scope="col">Perfil</th>
                  <th scope="col">Permissões de relatório</th>
                  <th scope="col">Status</th>
                  <th scope="col" className="text-right">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((user) => (
                  <tr key={user.id} className={user.active ? '' : 'row--muted'}>
                    <td data-label="Usuário">
                      <div className="user-cell">
                        <span className="avatar avatar--sm">
                          {getInitials(user.name)}
                        </span>
                        <div>
                          <strong>{user.name}</strong>
                          <span>{user.email}</span>
                        </div>
                      </div>
                    </td>
                    <td data-label="Perfil">
                      <Badge tone={user.role === 'ADMIN' ? 'info' : 'neutral'}>
                        {roleLabel(user.role)}
                      </Badge>
                    </td>
                    <td data-label="Permissões de relatório">
                      {user.role === 'ADMIN' ? (
                        <span className="muted">Acesso total</span>
                      ) : (
                        <div className="badge-row">
                          {user.canViewReports ? (
                            <Badge tone="success">Consulta</Badge>
                          ) : null}
                          {user.canExportReports ? (
                            <Badge tone="info">Exportação</Badge>
                          ) : null}
                          {!user.canViewReports && !user.canExportReports ? (
                            <Badge tone="neutral">Sem acesso</Badge>
                          ) : null}
                        </div>
                      )}
                    </td>
                    <td data-label="Status">
                      <Badge tone={user.active ? 'success' : 'neutral'} dot>
                        {user.active ? 'Ativo' : 'Inativo'}
                      </Badge>
                    </td>
                    <td data-label="Ações" className="text-right">
                      <div className="row-actions">
                        <button
                          type="button"
                          className="btn btn--secondary btn--xs"
                          onClick={() => openEdit(user)}
                        >
                          <Pencil size={14} />
                          Editar
                        </button>
                        <button
                          type="button"
                          className={`btn btn--xs ${user.active ? 'btn--danger-ghost' : 'btn--success-ghost'}`}
                          onClick={() => setStatusTarget(user)}
                          disabled={user.id === currentUser.id}
                          title={
                            user.id === currentUser.id
                              ? 'Você não pode desativar a própria conta'
                              : undefined
                          }
                        >
                          <Power size={14} />
                          {user.active ? 'Desativar' : 'Ativar'}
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
        title={editing ? 'Editar usuário' : 'Novo usuário'}
        description={
          editing
            ? 'Atualize os dados, o perfil e as permissões de acesso.'
            : 'Crie uma credencial de acesso para a equipe.'
        }
        size="lg"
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
              {editing ? 'Salvar alterações' : 'Criar usuário'}
            </Button>
          </>
        }
      >
        <form className="modal-form" onSubmit={handleSave} noValidate>
          <div className="form-grid form-grid--two">
            <Input
              label="Nome completo"
              required
              id="user-name"
              value={form.name}
              onChange={(event) => updateField('name', event.target.value)}
              error={formErrors.name}
              maxLength={120}
            />
            <Input
              label="E-mail de acesso"
              required
              type="email"
              id="user-email"
              value={form.email}
              onChange={(event) => updateField('email', event.target.value)}
              error={formErrors.email}
              maxLength={180}
              autoComplete="off"
            />
          </div>

          <Input
            label={editing ? 'Nova senha (opcional)' : 'Senha inicial'}
            required={!editing}
            type="password"
            id="user-password"
            value={form.password}
            onChange={(event) => updateField('password', event.target.value)}
            error={formErrors.password}
            hint="Mínimo de 10 caracteres, contendo letras e números."
            autoComplete="new-password"
          />

          <Select
            label="Perfil"
            id="user-role"
            value={form.role}
            onChange={(event) => updateField('role', event.target.value)}
            disabled={isSelf}
            hint={
              isSelf
                ? 'Você não pode alterar o próprio perfil.'
                : 'Administradores possuem acesso total ao sistema.'
            }
          >
            <option value="USER">Usuário comum</option>
            <option value="ADMIN">Administrador</option>
          </Select>

          <div className="permission-box">
            <h3>Permissões e acesso</h3>
            <Toggle
              label="Usuário ativo"
              description="Usuários desativados não conseguem entrar no sistema."
              checked={form.active}
              onChange={(checked) => updateField('active', checked)}
              disabled={isSelf}
            />
            <Toggle
              label="Consultar relatórios"
              description="Acesso ao relatório consolidado de histórico."
              checked={form.role === 'ADMIN' ? true : form.canViewReports}
              onChange={(checked) => {
                setForm((current) => ({
                  ...current,
                  canViewReports: checked,
                  canExportReports: checked ? current.canExportReports : false,
                }));
              }}
              disabled={form.role === 'ADMIN'}
            />
            <Toggle
              label="Exportar relatórios em Excel"
              description="A exportação exige também a permissão de consulta."
              checked={form.role === 'ADMIN' ? true : form.canExportReports}
              onChange={(checked) => {
                setForm((current) => ({
                  ...current,
                  canExportReports: checked,
                  canViewReports: checked ? true : current.canViewReports,
                }));
              }}
              disabled={form.role === 'ADMIN'}
            />
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(statusTarget)}
        title={statusTarget?.active ? 'Desativar usuário?' : 'Ativar usuário?'}
        message={
          statusTarget?.active
            ? `${statusTarget?.name} perderá o acesso ao sistema imediatamente. O histórico de ações permanece preservado.`
            : `${statusTarget?.name} poderá acessar o sistema novamente.`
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
