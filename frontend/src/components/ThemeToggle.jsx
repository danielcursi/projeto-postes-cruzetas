import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../contexts/ThemeContext.jsx';

export default function ThemeToggle({ compact = false }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      className={compact ? 'icon-btn' : 'theme-toggle'}
      onClick={toggleTheme}
      aria-label={isDark ? 'Ativar modo claro' : 'Ativar modo escuro'}
      title={isDark ? 'Ativar modo claro' : 'Ativar modo escuro'}
    >
      {isDark ? <Sun size={19} /> : <Moon size={19} />}
      {compact ? null : <span>{isDark ? 'Modo claro' : 'Modo escuro'}</span>}
    </button>
  );
}
