import { UserMinus } from 'lucide-react'
import { useState } from 'react'

import { Callout } from '@/shared/components/callout'
import { Button } from '@/shared/components/ui/button'

import type { UnlinkRequestStep } from '../../hooks/useEventMutations'
import type { QuinceEvent } from '../../types/events.schemas'
import { describeUnlinkRequest, needsUnlinkAttention } from '../../utils/unlink-request'
import { UnlinkPeopleDialog } from '../unlink-people-dialog'
import { UnlinkRequestDialog } from './unlink-request-dialog'
import { unlinkRequestStyles as styles } from './unlink-request.styles'
import { UnlinkTextDialog } from './unlink-text-dialog'

interface IUnlinkRequestNoticeProps {
  /** El de la lista o el abierto, siempre actualizado. */
  event: QuinceEvent
}

/** Cómo va la solicitud de desvinculación de un evento y, en su diálogo, qué se puede hacer. */
export function UnlinkRequestNotice({ event }: IUnlinkRequestNoticeProps) {
  const [open, setOpen] = useState<'detail' | 'unlink' | UnlinkRequestStep | null>(null)
  const summary = describeUnlinkRequest(event)
  const close = () => setOpen(null)
  if (!summary) return null

  return (
    <>
      <Callout
        tone={needsUnlinkAttention(event) ? 'warning' : 'info'}
        icon={UserMinus}
        title={summary.title}
      >
        {summary.hint}
        <div className={styles.noticeAction}>
          <Button variant="outline" size="sm" onClick={() => setOpen('detail')}>
            Ver solicitud
          </Button>
        </div>
      </Callout>

      {open === 'detail' && (
        <UnlinkRequestDialog event={event} onClose={close} onAction={setOpen} />
      )}
      {open === 'unlink' && <UnlinkPeopleDialog event={event} onClose={close} />}
      {(open === 'request' || open === 'report' || open === 'reject') && (
        <UnlinkTextDialog step={open} event={event} onClose={close} />
      )}
    </>
  )
}
