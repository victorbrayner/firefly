import { useId, type ComponentPropsWithoutRef, type ReactNode, type Ref } from 'react';
import { Chevron } from './Chevron';
import css from './Field.module.css';

type Common = { label: ReactNode; error?: string };

const describe = (error: string | undefined, id: string) =>
  error ? { 'aria-invalid': true, 'aria-describedby': `${id}-error` } : {};

function Wrapper({ id, label, error, children }: Common & { id: string; children: ReactNode }) {
  return (
    <div data-ui="field" className={css.field}>
      <label htmlFor={id}>{label}</label>
      {children}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  );
}

export function FieldError({ children, ...rest }: ComponentPropsWithoutRef<'span'>) {
  return (
    <span {...rest} data-ui="error" className={css.error}>
      {children}
    </span>
  );
}

export function TextField({
  label,
  error,
  id,
  ...rest
}: Common & ComponentPropsWithoutRef<'input'> & { ref?: Ref<HTMLInputElement> }) {
  const auto = useId();
  const key = id ?? auto;
  return (
    <Wrapper id={key} label={label} error={error}>
      <input id={key} {...describe(error, key)} {...rest} />
    </Wrapper>
  );
}

export function TextAreaField({
  label,
  error,
  id,
  ...rest
}: Common & ComponentPropsWithoutRef<'textarea'>) {
  const auto = useId();
  const key = id ?? auto;
  return (
    <Wrapper id={key} label={label} error={error}>
      <textarea id={key} {...describe(error, key)} {...rest} />
    </Wrapper>
  );
}

export function SelectField({
  label,
  error,
  id,
  options,
  placeholder,
  ...rest
}: Common &
  ComponentPropsWithoutRef<'select'> & { options: readonly string[]; placeholder: string }) {
  const auto = useId();
  const key = id ?? auto;
  return (
    <Wrapper id={key} label={label} error={error}>
      <div className={css.select}>
        <select id={key} {...describe(error, key)} {...rest}>
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
        <Chevron to="down" />
      </div>
    </Wrapper>
  );
}

export function RadioField({
  label,
  error,
  name,
  options,
  value,
  onChange,
}: Common & {
  name: string;
  options: readonly string[];
  value?: string;
  onChange: (value: string) => void;
}) {
  const id = useId();
  return (
    <fieldset data-ui="field" className={css.field} {...describe(error, id)}>
      <legend>{label}</legend>
      <div className={css.choices}>
        {options.map((option) => (
          <label key={option} className={css.choice}>
            <input
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </fieldset>
  );
}

/* Rótulo para um grupo que não é campo de formulário. */
export function FieldGroup({
  label,
  children,
}: {
  label: string;
  children: (labelId: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div data-ui="field" className={css.field}>
      <span className={css.label} id={id}>
        {label}
      </span>
      {children(id)}
    </div>
  );
}
