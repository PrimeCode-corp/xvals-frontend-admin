import type { ChangeEvent, ComponentProps } from 'react'

import { Input } from '@/shared/components/ui/input'
import { cn } from '@/shared/utils/cn'

import { otpCodeInputStyles as styles } from './otp-code-input.styles'

type IOtpCodeInputProps = Omit<ComponentProps<typeof Input>, 'type' | 'inputMode'> & {
  /** Cantidad de dígitos del código. */
  length?: number
}

/**
 * Campo para un código numérico de un solo uso (2FA). Acepta las props de `register`: deja solo
 * los dígitos antes de avisar del cambio, así que pegar "123 456" o "123-456" funciona.
 */
export function OtpCodeInput({ length = 6, className, onChange, ...props }: IOtpCodeInputProps) {
  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    event.target.value = event.target.value.replace(/\D/g, '').slice(0, length)
    onChange?.(event)
  }

  return (
    <Input
      inputMode="numeric"
      autoComplete="one-time-code"
      placeholder={'0'.repeat(length)}
      className={cn(styles.input, className)}
      onChange={handleChange}
      {...props}
    />
  )
}
