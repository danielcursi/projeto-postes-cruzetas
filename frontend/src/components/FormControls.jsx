import { useId } from 'react';
import { ChevronDown } from 'lucide-react';

function FieldShell({ id, label, error, hint, required, children, className = '' }) {
  return (
    <div className={`field ${error ? 'field--error' : ''} ${className}`.trim()}>
      {label ? (
        <label className="field__label" htmlFor={id}>
          {label}
          {required ? (
            <span className="field__required" aria-hidden="true">
              *
            </span>
          ) : null}
        </label>
      ) : null}
      {children}
      {error ? (
        <p className="field__message field__message--error" id={`${id}-error`}>
          {error}
        </p>
      ) : hint ? (
        <p className="field__message" id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
    </div>
  );
}

export function Input({
  label,
  id,
  error,
  hint,
  required,
  className,
  type = 'text',
  ...props
}) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const describedBy = error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined;

  return (
    <FieldShell
      id={inputId}
      label={label}
      error={error}
      hint={hint}
      required={required}
      className={className}
    >
      <input
        id={inputId}
        type={type}
        className="input"
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={describedBy}
        required={required}
        {...props}
      />
    </FieldShell>
  );
}

export function Select({
  label,
  id,
  error,
  hint,
  required,
  className,
  children,
  placeholder,
  ...props
}) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const describedBy = error ? `${selectId}-error` : hint ? `${selectId}-hint` : undefined;

  return (
    <FieldShell
      id={selectId}
      label={label}
      error={error}
      hint={hint}
      required={required}
      className={className}
    >
      <div className="select-wrap">
        <select
          id={selectId}
          className="input select"
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy}
          required={required}
          {...props}
        >
          {placeholder ? <option value="">{placeholder}</option> : null}
          {children}
        </select>
        <ChevronDown className="select-wrap__icon" size={17} aria-hidden="true" />
      </div>
    </FieldShell>
  );
}

export function Textarea({ label, id, error, hint, className, ...props }) {
  const generatedId = useId();
  const textareaId = id || generatedId;
  return (
    <FieldShell
      id={textareaId}
      label={label}
      error={error}
      hint={hint}
      className={className}
    >
      <textarea
        id={textareaId}
        className="input textarea"
        aria-invalid={error ? 'true' : undefined}
        {...props}
      />
    </FieldShell>
  );
}

export function Toggle({
  label,
  description,
  checked,
  onChange,
  disabled = false,
  id,
}) {
  const generatedId = useId();
  const toggleId = id || generatedId;

  return (
    <label className={`toggle ${disabled ? 'toggle--disabled' : ''}`} htmlFor={toggleId}>
      <span className="toggle__control">
        <input
          id={toggleId}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange?.(event.target.checked)}
          disabled={disabled}
        />
        <span className="toggle__track" aria-hidden="true">
          <span className="toggle__thumb" />
        </span>
      </span>
      <span className="toggle__text">
        <strong>{label}</strong>
        {description ? <small>{description}</small> : null}
      </span>
    </label>
  );
}

export function Checkbox({ label, description, checked, onChange, disabled, id }) {
  const generatedId = useId();
  const checkboxId = id || generatedId;

  return (
    <label className={`checkbox ${disabled ? 'checkbox--disabled' : ''}`} htmlFor={checkboxId}>
      <input
        id={checkboxId}
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange?.(event.target.checked)}
        disabled={disabled}
      />
      <span>
        <strong>{label}</strong>
        {description ? <small>{description}</small> : null}
      </span>
    </label>
  );
}
