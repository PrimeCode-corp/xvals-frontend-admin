import type { ExportColumn } from '../types/participants.schemas'

export interface IExportColumnGroup {
  name: string
  columns: ExportColumn[]
}

/** Agrupa las columnas por `grupo`, en el orden en que llegan del backend. */
export function groupExportColumns(columns: ExportColumn[]): IExportColumnGroup[] {
  const groups = new Map<string, ExportColumn[]>()
  for (const column of columns) {
    const group = groups.get(column.grupo)
    if (group) group.push(column)
    else groups.set(column.grupo, [column])
  }
  return Array.from(groups, ([name, groupColumns]) => ({ name, columns: groupColumns }))
}
