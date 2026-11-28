import { BookOpen, Globe, KeyRound, Workflow } from 'lucide-react'

import { PageHeader } from '@/shared/components/page-header'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/shared/components/ui/card'
import { cn } from '@/shared/utils/cn'

import { API_ENDPOINTS } from '../../constants/api-reference.constants'
import { apiReferenceStyles as styles } from './api-reference.styles'

export function ApiReferencePage() {
  return (
    <section className={styles.page}>
      <PageHeader
        icon={BookOpen}
        title="Referencia API"
        description="Endpoints externos (Meta Graph API v21.0 y Mailtrap) que usa el backend de XVals."
      />

      <div className={styles.grid}>
        {API_ENDPOINTS.map((ep) => (
          <Card key={ep.name} className={styles.card}>
            <CardHeader>
              <CardTitle>{ep.name}</CardTitle>
              <CardDescription>{ep.description}</CardDescription>
              <CardAction>
                <span
                  className={cn(styles.method, ep.method.startsWith('POST') && styles.methodPost)}
                >
                  {ep.method}
                </span>
              </CardAction>
            </CardHeader>
            <CardContent className={styles.body}>
              <div>
                <span className={styles.label}>
                  <Globe /> URL
                </span>
                <code className={styles.url}>{ep.path}</code>
              </div>
              <div>
                <span className={styles.label}>
                  <KeyRound /> Headers
                </span>
                <ul className={styles.headers}>
                  {ep.headers.map((h) => (
                    <li key={h}>
                      <code className={styles.header}>{h}</code>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <span className={styles.label}>
                  <Workflow /> Uso en XVals
                </span>
                <p className={styles.usage}>{ep.usoXVals}</p>
              </div>
              <div>
                <span className={styles.label}>Payload</span>
                <pre className={styles.code}>{ep.payload}</pre>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  )
}
