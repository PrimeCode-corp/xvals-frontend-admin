import { zodResolver } from '@hookform/resolvers/zod'
import { CircleAlert, CircleCheck, FileUp, Trash2, Upload } from 'lucide-react'
import { useState } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'

import {
  formatFieldNames,
  type ParticipantFieldsConfig,
  useParticipantFields,
} from '@/modules/settings'
import { SegmentedControl } from '@/shared/components/segmented-control'
import { Alert, AlertDescription, AlertTitle } from '@/shared/components/ui/alert'
import { Button } from '@/shared/components/ui/button'
import { Dialog, DialogClose, DialogContent, DialogFooter } from '@/shared/components/ui/dialog'
import { Input } from '@/shared/components/ui/input'
import { Spinner } from '@/shared/components/ui/spinner'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/shared/components/ui/table'

import { useImportParticipants } from '../../../hooks/useImportParticipants'
import {
  type ImportFixFormValues,
  getCompleteFixFormSchema,
  getImportFixFormSchema,
  type ImportMode,
  type ImportResult,
  MAX_EXTRA_PASSES,
} from '../../../types/participants.schemas'
import { omitInactiveFields } from '../../../utils/inactive-fields'
import { participantsStyles as styles } from '../participants.styles'
import { DialogHeading } from './DialogHeading'

type RowField = Exclude<keyof ImportFixFormValues['filas'][number], 'fila'>

const COLUMNS: { field: RowField; label: string; inputMode?: 'numeric' | 'email' | 'tel' }[] = [
  { field: 'dni', label: 'DNI', inputMode: 'numeric' },
  { field: 'nombres', label: 'Nombres' },
  { field: 'ap_paterno', label: 'Apellido paterno' },
  { field: 'ap_materno', label: 'Apellido materno' },
  { field: 'correo', label: 'Correo', inputMode: 'email' },
  { field: 'telefono', label: 'Teléfono', inputMode: 'tel' },
  { field: 'pases_asignados', label: 'Pases extra', inputMode: 'numeric' },
]

/**
 * Columnas del Excel: las de los datos activos y los pases extra (todas opcionales; basta el correo
 * o el celular).
 */
function importColumnsHelp(fields: ParticipantFieldsConfig): string {
  const column = (name: string, field: keyof ParticipantFieldsConfig) =>
    fields[field].active ? [name] : []
  return [
    ...column('DNI', 'dni'),
    'NOMBRE',
    'APELLIDO PATERNO',
    ...column('APELLIDO MATERNO', 'ap_materno'),
    'CORREO',
    'TELEFONO',
    `PASES EXTRA (opcional, de 0 a ${MAX_EXTRA_PASSES}; vacío = 0)`,
  ].join(', ')
}

interface ISummary {
  total: number
  importados: number
  completados: NonNullable<ImportResult['completados']>
  omitidos: ImportResult['omitidos']
}

const MODE_OPTIONS: { value: ImportMode; label: string }[] = [
  { value: 'registrar', label: 'Registrar nuevos' },
  { value: 'completar', label: 'Completar datos faltantes' },
]

interface IImportParticipantsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Importa participantes desde un Excel con el formato de la exportación. Las filas válidas se
 * registran directo; las que fallan aparecen en una vista previa editable para corregirlas y reintentar.
 */
export function ImportParticipantsDialog({ open, onOpenChange }: IImportParticipantsDialogProps) {
  const importMutation = useImportParticipants()
  const fieldsConfig = useParticipantFields()
  const [mode, setMode] = useState<ImportMode>('registrar')
  const completing = mode === 'completar'
  // Solo las columnas de campos activos (el backend ignora las inactivas si vienen en el Excel).
  // Los pases extra no dependen de Ajustes, pero "completar" nunca los toca.
  const columns = COLUMNS.filter((c) =>
    c.field === 'pases_asignados' ? !completing : fieldsConfig[c.field].active,
  )
  const [file, setFile] = useState<File | null>(null)
  const [summary, setSummary] = useState<ISummary | null>(null)
  // Errores generales de una fila (no ligados a un campo), por índice en la vista previa
  const [rowErrors, setRowErrors] = useState<Record<number, string>>({})

  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<ImportFixFormValues>({
    // Registrar: mismas reglas que el alta. Completar: solo el nombre y el formato de lo que se llene
    resolver: zodResolver(
      completing ? getCompleteFixFormSchema(fieldsConfig) : getImportFixFormSchema(fieldsConfig),
    ),
    defaultValues: { filas: [] },
  })
  const { fields, remove } = useFieldArray({ control, name: 'filas' })

  /** Muestra en la vista previa solo las filas que no se importaron, con el error de cada campo. */
  const showPending = (result: ImportResult) => {
    reset({
      filas: result.errores.map(({ fila, datos }) => ({
        fila,
        ...datos,
        nombres: datos.nombres ?? '',
        dni: datos.dni ?? '',
        ap_paterno: datos.ap_paterno ?? '',
        ap_materno: datos.ap_materno ?? '',
        correo: datos.correo ?? '',
        telefono: datos.telefono ?? '',
        pases_asignados: String(datos.pases_asignados ?? ''),
      })),
    })
    const general: Record<number, string> = {}
    result.errores.forEach(({ errores: fieldErrors }, index) => {
      for (const [field, message] of Object.entries(fieldErrors)) {
        // `general` (p. ej. un duplicado dentro del archivo) u otro campo no visible: error de la fila
        const column = columns.find((c) => c.field === field)
        if (column) setError(`filas.${index}.${column.field}`, { message })
        else general[index] = message
      }
    })
    setRowErrors(general)
  }

  const importFile = () => {
    if (!file) return
    importMutation.mutate(
      { file, mode },
      {
        onSuccess: (result) => {
          setSummary({
            total: result.total,
            importados: result.importados,
            completados: result.completados ?? [],
            omitidos: result.omitidos,
          })
          showPending(result)
        },
      },
    )
  }

  const retry = (values: ImportFixFormValues) => {
    importMutation.mutate(
      { rows: values.filas.map((row) => omitInactiveFields(row, fieldsConfig)), mode },
      {
        onSuccess: (result) => {
          setSummary((prev) => ({
            total: prev?.total ?? result.total,
            importados: (prev?.importados ?? 0) + result.importados,
            completados: [...(prev?.completados ?? []), ...(result.completados ?? [])],
            omitidos: [...(prev?.omitidos ?? []), ...result.omitidos],
          }))
          showPending(result)
        },
      },
    )
  }

  const discardRow = (index: number) => {
    remove(index)
    setRowErrors({})
  }

  const restart = () => {
    setFile(null)
    setSummary(null)
    setRowErrors({})
    reset({ filas: [] })
    importMutation.reset()
  }

  const handleOpenChange = (next: boolean) => {
    if (!next) restart()
    onOpenChange(next)
  }

  const pending = fields.length

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className={summary && pending > 0 ? styles.dialogImport : styles.dialogWide}>
        <DialogHeading
          icon={FileUp}
          title="Importar participantes"
          description={
            completing
              ? 'Exporta los incompletos, llena el Excel y súbelo aquí: solo se llenan los campos vacíos. Basta con NOMBRE y las columnas que quieras completar.'
              : `Usa el mismo formato del Excel exportado: ${importColumnsHelp(fieldsConfig)}. Todas son opcionales, pero cada fila necesita correo o celular (al menos uno).`
          }
        />

        {!summary ? (
          <>
            <div className={styles.importPicker}>
              <SegmentedControl
                ariaLabel="Tipo de importación"
                value={mode}
                onChange={setMode}
                options={MODE_OPTIONS}
              />
              <Input
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                aria-label="Archivo Excel"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
              <p className={styles.importHint}>
                {completing
                  ? 'Se busca a cada participante por DNI, o por nombre y correo o celular, y solo se llenan sus campos vacíos: nunca se sobrescribe lo que ya tiene ni se crean participantes nuevos.'
                  : 'Las filas correctas se registran directo. Las que tengan errores o datos faltantes podrás corregirlas aquí mismo. Los participantes ya registrados (mismo DNI, o mismo nombre y correo o celular) se omiten.'}
              </p>
            </div>
            <DialogFooter className={styles.dialogFooter}>
              <DialogClose render={<Button type="button" variant="outline" />}>
                Cancelar
              </DialogClose>
              <Button onClick={importFile} disabled={!file || importMutation.isPending}>
                {importMutation.isPending ? <Spinner /> : <Upload />} Importar
              </Button>
            </DialogFooter>
          </>
        ) : (
          <form noValidate onSubmit={handleSubmit(retry)}>
            <div className={styles.importStats} aria-label="Resumen de la importación">
              {completing ? (
                <>
                  <ImportStat
                    label="Completados"
                    value={summary.completados.length}
                    tone="success"
                  />
                  <ImportStat label="Omitidos" value={summary.omitidos.length} />
                </>
              ) : (
                <>
                  <ImportStat label="Importados" value={summary.importados} tone="success" />
                  <ImportStat label="Ya registrados" value={summary.omitidos.length} />
                </>
              )}
              <ImportStat
                label="Por corregir"
                value={pending}
                tone={pending ? 'danger' : undefined}
              />
            </div>

            {pending === 0 ? (
              <Alert className={styles.importAlert}>
                <CircleCheck />
                <AlertTitle>Importación terminada</AlertTitle>
                <AlertDescription>
                  {completing
                    ? summary.completados.length > 0
                      ? `Se completaron los datos de ${summary.completados.length} participante(s).`
                      : 'No se completó ningún dato.'
                    : summary.importados > 0
                      ? `Se registraron ${summary.importados} participante(s).`
                      : 'No se registró ningún participante nuevo.'}
                </AlertDescription>
              </Alert>
            ) : (
              <>
                <Alert variant="destructive" className={styles.importAlert}>
                  <CircleAlert />
                  <AlertTitle>
                    {pending === 1
                      ? '1 fila no se pudo importar'
                      : `${pending} filas no se pudieron importar`}
                  </AlertTitle>
                  <AlertDescription>
                    Corrige los campos marcados y vuelve a importar. Si no quieres registrar una
                    fila, descártala.
                  </AlertDescription>
                </Alert>
                <div className={styles.importTable}>
                  <Table aria-label="Filas por corregir">
                    <TableHeader>
                      <TableRow>
                        <TableHead>Fila</TableHead>
                        {columns.map((c) => (
                          <TableHead key={c.field}>{c.label}</TableHead>
                        ))}
                        <TableHead>
                          <span className={styles.srOnly}>Acciones</span>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {fields.map((row, index) => (
                        <TableRow key={row.id}>
                          <TableCell className={styles.importRowNumber}>
                            {row.fila}
                            {rowErrors[index] && (
                              <span className={styles.importError}>{rowErrors[index]}</span>
                            )}
                          </TableCell>
                          {columns.map((c) => {
                            const error = errors.filas?.[index]?.[c.field]?.message
                            return (
                              <TableCell key={c.field} className={styles.importCell}>
                                <Input
                                  aria-label={`${c.label} (fila ${row.fila})`}
                                  aria-invalid={error ? true : undefined}
                                  inputMode={c.inputMode}
                                  className={styles.importInput}
                                  {...register(`filas.${index}.${c.field}`)}
                                />
                                {error && <span className={styles.importError}>{error}</span>}
                              </TableCell>
                            )
                          })}
                          <TableCell>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              aria-label={`Descartar fila ${row.fila}`}
                              onClick={() => discardRow(index)}
                            >
                              <Trash2 />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </>
            )}

            {summary.completados.length > 0 && (
              <details className={styles.importOmitted} open>
                <summary>Ver los {summary.completados.length} completados</summary>
                <ul>
                  {summary.completados.map((c) => (
                    <li key={c.fila}>
                      Fila {c.fila}: {formatFieldNames(c.campos)}{' '}
                      {c.campos.length === 1 ? 'completado' : 'completados'}
                    </li>
                  ))}
                </ul>
              </details>
            )}

            {summary.omitidos.length > 0 && (
              <details className={styles.importOmitted}>
                <summary>
                  {completing
                    ? `Ver los ${summary.omitidos.length} omitidos`
                    : `Ver los ${summary.omitidos.length} ya registrados (omitidos)`}
                </summary>
                <ul>
                  {summary.omitidos.map((o) => (
                    <li key={o.fila}>
                      Fila {o.fila} ·{' '}
                      {fieldsConfig.dni.active && o.datos.dni ? `DNI ${o.datos.dni} · ` : ''}
                      {[o.datos.nombres, o.datos.ap_paterno].filter(Boolean).join(' ') ||
                        o.datos.correo ||
                        o.datos.telefono}
                      {completing && ` — ${o.motivo}`}
                    </li>
                  ))}
                </ul>
              </details>
            )}

            <DialogFooter className={styles.dialogFooter}>
              <Button type="button" variant="outline" onClick={restart}>
                Importar otro archivo
              </Button>
              {pending > 0 ? (
                <Button type="submit" disabled={importMutation.isPending}>
                  {importMutation.isPending ? <Spinner /> : <Upload />}
                  {pending === 1
                    ? 'Importar fila corregida'
                    : `Importar ${pending} filas corregidas`}
                </Button>
              ) : (
                <DialogClose render={<Button type="button" />}>Cerrar</DialogClose>
              )}
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

interface IImportStatProps {
  label: string
  value: number
  tone?: 'success' | 'danger'
}

function ImportStat({ label, value, tone }: IImportStatProps) {
  return (
    <div className={styles.importStat} data-tone={tone}>
      <span className={styles.importStatValue}>{value}</span>
      <span className={styles.importStatLabel}>{label}</span>
    </div>
  )
}
