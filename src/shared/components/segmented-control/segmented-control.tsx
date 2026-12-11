import type { LucideIcon } from 'lucide-react'

import { ToggleGroup, ToggleGroupItem } from '@/shared/components/ui/toggle-group'

import { segmentedControlStyles as styles } from './segmented-control.styles'

export interface ISegmentedOption<T extends string> {
  value: T
  label: string
  icon?: LucideIcon
  count?: number
  /** Aclara qué mide `count` (tooltip y descripción accesible). */
  title?: string
}

interface ISegmentedControlProps<T extends string> {
  options: ISegmentedOption<T>[]
  value: T
  onChange: (value: T) => void
  ariaLabel: string
}

/** Selector de una opción entre varias (filtros, pestañas simples). Siempre hay una opción activa. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: ISegmentedControlProps<T>) {
  return (
    <ToggleGroup
      aria-label={ariaLabel}
      size="sm"
      spacing={0.5}
      className={styles.root}
      value={[value]}
      onValueChange={(next) => {
        // Base UI permite deseleccionar: se ignora para que siempre quede una opción activa.
        const selected = options.find((option) => option.value === next[0])
        if (selected) onChange(selected.value)
      }}
    >
      {options.map(({ value: optionValue, label, icon: Icon, count, title }) => (
        <ToggleGroupItem
          key={optionValue}
          value={optionValue}
          title={title}
          className={styles.item}
        >
          {Icon && <Icon data-icon="inline-start" />}
          {label}
          {count !== undefined && <span className={styles.count}>{count}</span>}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
