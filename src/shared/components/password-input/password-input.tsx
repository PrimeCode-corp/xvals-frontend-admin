import { Eye, EyeOff } from 'lucide-react'
import { type ComponentProps, useState } from 'react'

import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@/shared/components/ui/input-group'

type IPasswordInputProps = Omit<ComponentProps<typeof InputGroupInput>, 'type'>

/** Campo de contraseña con botón para mostrarla u ocultarla. Acepta las props de `register`. */
export function PasswordInput(props: IPasswordInputProps) {
  const [visible, setVisible] = useState(false)

  return (
    <InputGroup>
      <InputGroupInput type={visible ? 'text' : 'password'} {...props} />
      <InputGroupAddon align="inline-end">
        <InputGroupButton
          size="icon-xs"
          aria-label="Mostrar contraseña"
          aria-pressed={visible}
          aria-controls={props.id}
          title={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          onClick={() => setVisible((value) => !value)}
        >
          {visible ? <EyeOff /> : <Eye />}
        </InputGroupButton>
      </InputGroupAddon>
    </InputGroup>
  )
}
