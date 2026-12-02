import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardCheck,
  Eraser,
  History,
  LayoutDashboard,
  RefreshCw,
  Send,
} from 'lucide-react';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import EmptyState from '../../components/EmptyState.jsx';
import Loader from '../../components/Loader.jsx';
import { ConfirmDialog } from '../../components/Modal.jsx';
import { Select, Input } from '../../components/FormControls.jsx';
import MaterialQuantityGroups from '../../components/MaterialQuantityGroups.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { createCount } from '../../services/countService.js';
import {
  listRegions,
  listLogisticCenters,
  listCities,
} from '../../services/logisticsService.js';
import { listMaterials } from '../../services/materialService.js';
import { formatDate, todayInputValue } from '../../utils/format.js';
import {
  hasErrors,
  validateCountForm,
} from '../../utils/validation.js';

function newRequestId() {
  return globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
}

function initialState(user) {
  return {
    regionId: '',
    logisticCenterId: '',
    cityId: '',
    countDate: todayInputValue(),
    responsible: user?.name || '',
  };
}

export default function ContagemPage() {
  const { user } = useAuth();
  const toast = useToast();

  const [form, setForm] = useState(() => initialState(user));
  const [quantities, setQuantities] = useState({});
  const [errors, setErrors] = useState({});
  const [regions, setRegions] = useState([]);
  const [centers, setCenters] = useState([]);
  const [cities, setCities] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [initialLoading, setInitialLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [loadingCenters, setLoadingCenters] = useState(false);
  const [loadingCities, setLoadingCities] = useState(false);
  const [cascadeError, setCascadeError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [clientRequestId, setClientRequestId] = useState(newRequestId);
  const [success, setSuccess] = useState(null);
  const [clearOpen, setClearOpen] = useState(false);

  async function loadBaseData() {
    setInitialLoading(true);
    setLoadError('');
    try {
      const [regionData, materialData] = await Promise.all([
        listRegions(),
        listMaterials(),
      ]);
      setRegions(regionData);
      setMaterials(materialData);
    } catch (error) {
      setLoadError(error.message);
    } finally {
      setInitialLoading(false);
    }
  }

  useEffect(() => {
    loadBaseData();
  }, []);

  useEffect(() => {
    let active = true;

    if (!form.regionId) {
      setCenters([]);
      setLoadingCenters(false);
      return () => {
        active = false;
      };
    }

    setLoadingCenters(true);
    setCascadeError('');
    listLogisticCenters({ regionId: form.regionId })
      .then((data) => {
        if (active) setCenters(data);
      })
      .catch((error) => {
        if (active) setCascadeError(error.message);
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
      setLoadingCities(false);
      return () => {
        active = false;
      };
    }

    setLoadingCities(true);
    setCascadeError('');
    listCities({ logisticCenterId: form.logisticCenterId })
      .then((data) => {
        if (active) setCities(data);
      })
      .catch((error) => {
        if (active) setCascadeError(error.message);
      })
      .finally(() => {
        if (active) setLoadingCities(false);
      });

    return () => {
      active = false;
    };
  }, [form.logisticCenterId]);

  const filledCount = useMemo(
    () =>
      materials.filter(
        (material) => String(quantities[material.id] ?? '').trim() !== '',
      ).length,
    [materials, quantities],
  );

  const totalUnits = useMemo(
    () =>
      materials.reduce(
        (sum, material) => sum + (Number(quantities[material.id]) || 0),
        0,
      ),
    [materials, quantities],
  );

  const completion = materials.length
    ? Math.round((filledCount / materials.length) * 100)
    : 0;

  function updateField(field, value) {
    setForm((current) => {
      if (field === 'regionId') {
        return { ...current, regionId: value, logisticCenterId: '', cityId: '' };
      }
      if (field === 'logisticCenterId') {
        return { ...current, logisticCenterId: value, cityId: '' };
      }
      return { ...current, [field]: value };
    });
    setErrors((current) => ({ ...current, [field]: undefined }));
    setSubmitError('');
  }

  function updateQuantity(materialId, value) {
    setQuantities((current) => ({ ...current, [materialId]: value }));
    setErrors((current) => ({ ...current, [`quantity_${materialId}`]: undefined }));
    setSubmitError('');
  }

  function resetForm(keepLocation = false) {
    const base = initialState(user);
    setForm((current) =>
      keepLocation
        ? {
            ...base,
            regionId: current.regionId,
            logisticCenterId: current.logisticCenterId,
            cityId: current.cityId,
            countDate: current.countDate,
            responsible: current.responsible,
          }
        : { ...base, countDate: '', responsible: '' },
    );
    setQuantities({});
    setErrors({});
    setSuccess(null);
    setSubmitError('');
    setClientRequestId(newRequestId());
    setCascadeError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (success || submitting) return;

    const nextErrors = validateCountForm({ ...form, materials, quantities });
    setErrors(nextErrors);

    if (hasErrors(nextErrors)) {
      setSubmitError(
        `Existem ${Object.keys(nextErrors).length} campo(s) pendente(s). Revise as informações destacadas.`,
      );
      toast.error('Contagem incompleta', 'Preencha todos os campos obrigatórios.');
      window.setTimeout(() => {
        document
          .querySelector('[aria-invalid="true"]')
          ?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 50);
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    try {
      const result = await createCount({
        clientRequestId,
        regionId: form.regionId,
        logisticCenterId: form.logisticCenterId,
        cityId: form.cityId,
        countDate: form.countDate,
        responsible: form.responsible.trim(),
        items: materials.map((material) => ({
          materialId: material.id,
          quantity: Number(quantities[material.id]),
        })),
      });

      setSuccess(result.data);
      if (result.duplicate) {
        toast.info(
          'Contagem já registrada',
          'Este envio já havia sido confirmado anteriormente.',
        );
      } else {
        toast.success('Contagem registrada!', 'Os dados foram salvos com sucesso.');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      const fieldErrors = {};
      for (const detail of error.details || []) {
        const match = detail.field?.match(/^items\.([0-9a-f-]+)$/i);
        if (match) fieldErrors[`quantity_${match[1]}`] = detail.message;
        else if (['regionId', 'logisticCenterId', 'cityId', 'countDate', 'responsible'].includes(detail.field)) {
          fieldErrors[detail.field] = detail.message;
        }
      }
      setErrors((current) => ({ ...current, ...fieldErrors }));
      setSubmitError(error.message);
      toast.error('Não foi possível salvar', error.message);
    } finally {
      setSubmitting(false);
    }
  }

  function startNewCount() {
    resetForm(true);
    listMaterials()
      .then(setMaterials)
      .catch((error) => toast.error('Falha ao atualizar materiais', error.message));
    listRegions()
      .then(setRegions)
      .catch(() => {});
  }

  if (initialLoading) {
    return (
      <div className="page">
        <PageHeader
          eyebrow="Contagem diária"
          title="Nova contagem"
          description="Carregando estrutura logística e materiais ativos..."
        />
        <div className="card">
          <Loader label="Preparando o formulário..." />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="page">
        <PageHeader eyebrow="Contagem diária" title="Nova contagem" />
        <EmptyState
          icon={RefreshCw}
          title="Não foi possível carregar o formulário"
          description={loadError}
          action={
            <Button onClick={loadBaseData} loading={initialLoading}>
              Tentar novamente
            </Button>
          }
        />
      </div>
    );
  }

  const disabled = Boolean(success);

  return (
    <div className="page page--contagem">
      <PageHeader
        eyebrow="Contagem diária"
        title="Registrar contagem de materiais"
        description="Informe a localidade, a data e a quantidade de cada material ativo. Todos os campos são obrigatórios."
      />

      {success ? (
        <section className="success-panel" role="status">
          <span className="success-panel__icon">
            <CheckCircle2 size={28} aria-hidden="true" />
          </span>
          <div className="success-panel__content">
            <span className="success-panel__eyebrow">
              {success.clientRequestId === clientRequestId
                ? 'Contagem confirmada'
                : 'Contagem registrada'}
            </span>
            <h2>Contagem salva com sucesso</h2>
            <p>
              {success.city.name} · {success.logisticCenter.name} ·{' '}
              {formatDate(success.countDate)} · Responsável: {success.responsible}
            </p>
            <small>
              Registro nº {success.id.slice(0, 8).toUpperCase()} ·{' '}
              {success.items.length} materiais contabilizados
            </small>
          </div>
          <div className="success-panel__actions">
            <Button onClick={startNewCount}>
              <ClipboardCheck size={17} />
              Nova contagem
            </Button>
            <Link to={`/historico/${success.id}`} className="btn btn--secondary">
              <History size={17} />
              Ver detalhes
            </Link>
            <Link to="/" className="btn btn--ghost">
              <LayoutDashboard size={17} />
              Dashboard
            </Link>
          </div>
        </section>
      ) : null}

      {submitError ? (
        <div className="inline-alert inline-alert--error" role="alert">
          <AlertTriangle size={18} aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="count-form">
        <section className="card form-section">
          <div className="form-section__header">
            <div>
              <span className="section-kicker">1. Identificação</span>
              <h2>Local e responsável</h2>
              <p>Selecione a estrutura logística correspondente à contagem.</p>
            </div>
          </div>

          <div className="form-grid form-grid--location">
            <Select
              label="Região"
              required
              id="count-region"
              placeholder="Selecione a região"
              value={form.regionId}
              onChange={(event) => updateField('regionId', event.target.value)}
              error={errors.regionId}
              disabled={disabled}
            >
              {regions.map((region) => (
                <option key={region.id} value={region.id}>
                  {region.name}
                </option>
              ))}
            </Select>

            <Select
              label="Centro logístico"
              required
              id="count-center"
              placeholder={
                loadingCenters
                  ? 'Carregando centros...'
                  : !form.regionId
                    ? 'Selecione primeiro a região'
                    : 'Selecione o centro logístico'
              }
              value={form.logisticCenterId}
              onChange={(event) =>
                updateField('logisticCenterId', event.target.value)
              }
              error={errors.logisticCenterId}
              disabled={disabled || !form.regionId || loadingCenters}
              hint={
                form.regionId && !loadingCenters && centers.length === 0
                  ? 'Nenhum centro ativo vinculado a esta região.'
                  : undefined
              }
            >
              {centers.map((center) => (
                <option key={center.id} value={center.id}>
                  {center.name}
                </option>
              ))}
            </Select>

            <Select
              label="Cidade"
              required
              id="count-city"
              placeholder={
                loadingCities
                  ? 'Carregando cidades...'
                  : !form.logisticCenterId
                    ? 'Selecione primeiro o centro'
                    : 'Selecione a cidade'
              }
              value={form.cityId}
              onChange={(event) => updateField('cityId', event.target.value)}
              error={errors.cityId}
              disabled={disabled || !form.logisticCenterId || loadingCities}
              hint={
                form.logisticCenterId && !loadingCities && cities.length === 0
                  ? 'Nenhuma cidade ativa vinculada a este centro.'
                  : undefined
              }
            >
              {cities.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </Select>

            <Input
              label="Data da contagem"
              required
              id="count-date"
              type="date"
              value={form.countDate}
              onChange={(event) => updateField('countDate', event.target.value)}
              error={errors.countDate}
              disabled={disabled}
              hint="Data em que a contagem foi realizada no canteiro."
            />

            <Input
              label="Responsável pela contagem"
              required
              id="count-responsible"
              value={form.responsible}
              onChange={(event) => updateField('responsible', event.target.value)}
              error={errors.responsible}
              disabled={disabled}
              maxLength={160}
              placeholder="Nome do responsável"
              hint="Sugerido automaticamente pelo usuário logado."
            />
          </div>

          {cascadeError ? (
            <div className="inline-alert inline-alert--warning" role="alert">
              <AlertTriangle size={18} aria-hidden="true" />
              <span>{cascadeError}</span>
            </div>
          ) : null}

          {regions.length === 0 ? (
            <div className="inline-alert inline-alert--warning" role="alert">
              <AlertTriangle size={18} aria-hidden="true" />
              <span>
                Nenhuma região ativa cadastrada. Procure o administrador para
                configurar a estrutura logística.
              </span>
            </div>
          ) : null}
        </section>

        <section className="count-materials-section">
          <div className="count-materials-header">
            <div>
              <span className="section-kicker">2. Materiais</span>
              <h2>Quantidades por material</h2>
              <p>
                Confirme a quantidade de cada material. Zero é um valor válido;
                não há preenchimento automático.
              </p>
            </div>
            <div className="count-progress" aria-label={`${completion}% preenchido`}>
              <div className="count-progress__text">
                <strong>
                  {filledCount} de {materials.length}
                </strong>
                <span>materiais preenchidos</span>
              </div>
              <div className="progress-bar">
                <span style={{ width: `${completion}%` }} />
              </div>
            </div>
          </div>

          {materials.length === 0 ? (
            <EmptyState
              icon={AlertTriangle}
              title="Nenhum material ativo"
              description="Cadastre ou ative materiais na área administrativa para iniciar uma contagem."
            />
          ) : (
            <MaterialQuantityGroups
              materials={materials}
              values={quantities}
              errors={errors}
              onChange={updateQuantity}
              disabled={disabled || submitting}
            />
          )}
        </section>

        <div className="count-action-bar">
          <div className="count-action-bar__summary">
            <span>
              <strong>{filledCount}</strong> de {materials.length} preenchidos
            </span>
            <span className="count-action-bar__divider" aria-hidden="true" />
            <span>
              Total parcial: <strong>{totalUnits.toLocaleString('pt-BR')} un.</strong>
            </span>
          </div>
          <div className="count-action-bar__actions">
            <Button
              variant="secondary"
              onClick={() => setClearOpen(true)}
              disabled={disabled || submitting}
            >
              <Eraser size={17} />
              Limpar formulário
            </Button>
            <Button
              type="submit"
              loading={submitting}
              disabled={disabled || materials.length === 0}
            >
              <Send size={17} />
              Enviar contagem
            </Button>
          </div>
        </div>
      </form>

      <ConfirmDialog
        open={clearOpen}
        title="Limpar formulário?"
        message="Todos os campos de identificação e as quantidades preenchidas serão apagados. Esta ação não pode ser desfeita."
        confirmLabel="Sim, limpar"
        cancelLabel="Continuar preenchendo"
        variant="danger"
        onCancel={() => setClearOpen(false)}
        onConfirm={() => {
          setClearOpen(false);
          resetForm(false);
          toast.info('Formulário limpo', 'Você pode iniciar uma nova contagem.');
        }}
      />
    </div>
  );
}
