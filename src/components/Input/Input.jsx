import { useId } from 'react'
import './Input.css'

function Input({
  label,
  type = 'text',
  placeholder = '',
  value,
  onChange,
  disabled = false,
  name,
  id,
  required = false,
  autoComplete,
  error,
  className = '',
  'aria-describedby': ariaDescribedBy,
  ...rest
}) {
  const autoId = useId()
  const inputId = id || (label ? `input-${autoId}` : undefined)
  const errorId = inputId && error ? `${inputId}-error` : undefined
  const describedBy =
    [ariaDescribedBy, errorId].filter(Boolean).join(' ') || undefined

  const inputEl = (
    <input
      className={`input ${error ? 'input--error' : ''} ${className}`}
      type={type}
      placeholder={placeholder}
      value={value}
      onChange={onChange}
      disabled={disabled}
      name={name}
      id={inputId}
      required={required}
      autoComplete={autoComplete}
      aria-invalid={error ? true : undefined}
      aria-describedby={describedBy}
      {...rest}
    />
  )

  if (!label) {
    return inputEl
  }

  return (
    <div className="input-field">
      <label htmlFor={inputId} className="input-field__label">
        {label}
        {required ? ' *' : ''}
      </label>
      {inputEl}
    </div>
  )
}

export default Input
