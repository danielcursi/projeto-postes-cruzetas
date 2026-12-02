import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import Brand from '../../components/Brand.jsx';
import Button from '../../components/Button.jsx';
import ThemeToggle from '../../components/ThemeToggle.jsx';
import { LoadingScreen } from '../../components/Loader.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';

export default function LoginPage() {
  const { login, loading, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const [form, setForm] = useState({ email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const redirectTo = location.state?.from?.pathname || '/';

  useEffect(() => {
    if (!loading && isAuthenticated) navigate(redirectTo, { replace: true });
  }, [isAuthenticated, loading, navigate, redirectTo]);

  if (loading) return <LoadingScreen label="Verificando sua sessão..." />;

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
    setSubmitError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    const nextErrors = {};
    if (!form.email.trim()) nextErrors.email = 'Informe seu e-mail.';
    else if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
      nextErrors.email = 'Informe um e-mail válido.';
    }
    if (!form.password) nextErrors.password = 'Informe sua senha.';

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    setSubmitError('');
    try {
      const user = await login({
        email: form.email.trim(),
        password: form.password,
      });
      toast.success('Bem-vindo!', `Acesso confirmado para ${user.name}.`);
      navigate(redirectTo, { replace: true });
    } catch (error) {
      setSubmitError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="login-page">
      <aside className="login-aside">
        <div className="login-aside__glow" aria-hidden="true" />
        <Brand light subtitle="Controle logístico" />

        <div className="login-aside__content">
          <span className="login-eyebrow">Controle diário, sem papel</span>
          <h1>
            A contagem dos seus materiais, <em>centralizada e confiável.</em>
          </h1>
          <p>
            Substitua as folhas de papel e os grupos de WhatsApp por um histórico
            organizado, relatórios profissionais e informações sempre disponíveis.
          </p>
          <ul className="login-benefits">
            <li>
              <CheckCircle2 size={19} aria-hidden="true" />
              Contagens rápidas no computador ou celular
            </li>
            <li>
              <TrendingUp size={19} aria-hidden="true" />
              Indicadores e relatórios consolidados
            </li>
            <li>
              <ShieldCheck size={19} aria-hidden="true" />
              Histórico preservado e acesso por perfil
            </li>
          </ul>
        </div>

        <p className="login-aside__footer">
          <LockKeyhole size={15} aria-hidden="true" />
          Ambiente corporativo com acesso protegido
        </p>
      </aside>

      <main className="login-main">
        <div className="login-main__topbar">
          <ThemeToggle />
        </div>

        <div className="login-card">
          <div className="login-card__mobile-brand">
            <Brand subtitle="Gestão logística" />
          </div>
          <span className="login-card__eyebrow">Acesso ao sistema</span>
          <h2>Bem-vindo de volta</h2>
          <p className="login-card__description">
            Entre com suas credenciais corporativas para continuar.
          </p>

          {submitError ? (
            <div className="inline-alert inline-alert--error" role="alert">
              {submitError}
            </div>
          ) : null}

          <form className="login-form" onSubmit={handleSubmit} noValidate>
            <div className={`field ${errors.email ? 'field--error' : ''}`}>
              <label className="field__label" htmlFor="login-email">
                E-mail
              </label>
              <input
                id="login-email"
                className="input"
                type="email"
                autoComplete="username"
                autoFocus
                placeholder="seu.nome@empresa.com"
                value={form.email}
                onChange={(event) => updateField('email', event.target.value)}
                aria-invalid={errors.email ? 'true' : undefined}
                aria-describedby={errors.email ? 'login-email-error' : undefined}
              />
              {errors.email ? (
                <p className="field__message field__message--error" id="login-email-error">
                  {errors.email}
                </p>
              ) : null}
            </div>

            <div className={`field ${errors.password ? 'field--error' : ''}`}>
              <label className="field__label" htmlFor="login-password">
                Senha
              </label>
              <div className="password-field">
                <input
                  id="login-password"
                  className="input"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Digite sua senha"
                  value={form.password}
                  onChange={(event) => updateField('password', event.target.value)}
                  aria-invalid={errors.password ? 'true' : undefined}
                  aria-describedby={errors.password ? 'login-password-error' : undefined}
                />
                <button
                  type="button"
                  className="password-field__toggle"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                >
                  {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
              {errors.password ? (
                <p
                  className="field__message field__message--error"
                  id="login-password-error"
                >
                  {errors.password}
                </p>
              ) : null}
            </div>

            <Button type="submit" size="lg" fullWidth loading={submitting}>
              Entrar no sistema
            </Button>
          </form>

          <div className="login-card__security">
            <ShieldCheck size={16} aria-hidden="true" />
            <span>Acesso restrito a usuários autorizados.</span>
          </div>
        </div>

        <p className="login-copyright">
          © {new Date().getFullYear()} Controle de Postes e Cruzetas
        </p>
      </main>
    </div>
  );
}
