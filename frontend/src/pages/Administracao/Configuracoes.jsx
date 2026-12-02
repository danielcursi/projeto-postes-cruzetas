import { useState } from 'react';
import {
  KeyRound,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  UserRound,
} from 'lucide-react';
import PageHeader from '../../components/PageHeader.jsx';
import Button from '../../components/Button.jsx';
import { Input } from '../../components/FormControls.jsx';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useTheme } from '../../contexts/ThemeContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { changePassword } from '../../services/authService.js';
import { getInitials, roleLabel } from '../../utils/format.js';

const EMPTY_PASSWORD_FORM = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};

export default function ConfiguracoesPage() {
  const { user } = useAuth();
  const { theme, setTheme } = useTheme();
  const toast = useToast();
  const [passwordForm, setPasswordForm] = useState(EMPTY_PASSWORD_FORM);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  function updatePasswordField(field, value) {
    setPasswordForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  async function handleChangePassword(event) {
    event.preventDefault();
    const nextErrors = {};
    if (!passwordForm.currentPassword) {
      nextErrors.currentPassword = 'Informe sua senha atual.';
    }
    if (passwordForm.newPassword.length < 10) {
      nextErrors.newPassword = 'A nova senha deve ter pelo menos 10 caracteres.';
    } else if (
      !/[A-Za-z]/.test(passwordForm.newPassword) ||
      !/\d/.test(passwordForm.newPassword)
    ) {
      nextErrors.newPassword = 'A nova senha deve conter letras e números.';
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      nextErrors.confirmPassword = 'A confirmação não confere com a nova senha.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSaving(true);
    try {
      await changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      setPasswordForm(EMPTY_PASSWORD_FORM);
      toast.success('Senha alterada', 'Sua nova senha já está ativa.');
    } catch (error) {
      const fieldErrors = {};
      for (const detail of error.details || []) {
        if (detail.field) fieldErrors[detail.field] = detail.message;
      }
      setErrors((current) => ({ ...current, ...fieldErrors }));
      toast.error('Não foi possível alterar a senha', error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="page page--settings">
      <PageHeader
        eyebrow="Sistema"
        title="Configurações"
        description="Personalize a aparência e gerencie a segurança da sua conta."
      />

      <div className="settings-grid">
        <section className="card settings-card">
          <div className="settings-card__header">
            <span className="settings-card__icon">
              {theme === 'dark' ? <Moon size={20} /> : <Sun size={20} />}
            </span>
            <div>
              <h2>Aparência</h2>
              <p>A preferência fica salva neste navegador.</p>
            </div>
          </div>

          <div className="theme-options" role="radiogroup" aria-label="Tema da interface">
            <button
              type="button"
              className={`theme-option ${theme === 'light' ? 'is-active' : ''}`}
              onClick={() => setTheme('light')}
              role="radio"
              aria-checked={theme === 'light'}
            >
              <span className="theme-preview theme-preview--light">
                <span />
                <span />
                <span />
              </span>
              <span className="theme-option__label">
                <Sun size={17} />
                Modo claro
              </span>
            </button>
            <button
              type="button"
              className={`theme-option ${theme === 'dark' ? 'is-active' : ''}`}
              onClick={() => setTheme('dark')}
              role="radio"
              aria-checked={theme === 'dark'}
            >
              <span className="theme-preview theme-preview--dark">
                <span />
                <span />
                <span />
              </span>
              <span className="theme-option__label">
                <Moon size={17} />
                Modo escuro
              </span>
            </button>
          </div>
        </section>

        <section className="card settings-card">
          <div className="settings-card__header">
            <span className="settings-card__icon">
              <UserRound size={20} />
            </span>
            <div>
              <h2>Dados da conta</h2>
              <p>Informações do usuário autenticado.</p>
            </div>
          </div>

          <div className="account-card">
            <span className="avatar avatar--lg">{getInitials(user?.name)}</span>
            <div>
              <strong>{user?.name}</strong>
              <span className="account-card__role">{roleLabel(user?.role)}</span>
            </div>
          </div>

          <dl className="account-details">
            <div>
              <dt>
                <Mail size={15} /> E-mail
              </dt>
              <dd>{user?.email}</dd>
            </div>
            <div>
              <dt>
                <ShieldCheck size={15} /> Perfil de acesso
              </dt>
              <dd>{roleLabel(user?.role)}</dd>
            </div>
            <div>
              <dt>
                <UserRound size={15} /> Status
              </dt>
              <dd>{user?.active ? 'Ativo' : 'Inativo'}</dd>
            </div>
          </dl>
        </section>

        <section className="card settings-card settings-card--wide">
          <div className="settings-card__header">
            <span className="settings-card__icon">
              <KeyRound size={20} />
            </span>
            <div>
              <h2>Alterar senha</h2>
              <p>Use uma senha forte, com letras, números e pelo menos 10 caracteres.</p>
            </div>
          </div>

          <form className="password-form" onSubmit={handleChangePassword} noValidate>
            <Input
              label="Senha atual"
              type="password"
              required
              id="current-password"
              value={passwordForm.currentPassword}
              onChange={(event) =>
                updatePasswordField('currentPassword', event.target.value)
              }
              error={errors.currentPassword}
              autoComplete="current-password"
            />
            <div className="form-grid form-grid--two">
              <Input
                label="Nova senha"
                type="password"
                required
                id="new-password"
                value={passwordForm.newPassword}
                onChange={(event) =>
                  updatePasswordField('newPassword', event.target.value)
                }
                error={errors.newPassword}
                autoComplete="new-password"
              />
              <Input
                label="Confirmar nova senha"
                type="password"
                required
                id="confirm-password"
                value={passwordForm.confirmPassword}
                onChange={(event) =>
                  updatePasswordField('confirmPassword', event.target.value)
                }
                error={errors.confirmPassword}
                autoComplete="new-password"
              />
            </div>
            <div className="settings-card__actions">
              <Button
                variant="secondary"
                onClick={() => {
                  setPasswordForm(EMPTY_PASSWORD_FORM);
                  setErrors({});
                }}
                disabled={saving}
              >
                Limpar
              </Button>
              <Button type="submit" loading={saving}>
                <KeyRound size={16} />
                Alterar senha
              </Button>
            </div>
          </form>
        </section>
      </div>

      <p className="settings-version">
        Controle de Postes e Cruzetas · versão 1.0.0
      </p>
    </div>
  );
}
