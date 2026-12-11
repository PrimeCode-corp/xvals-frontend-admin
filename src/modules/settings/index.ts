// Pages
export { SettingsPage } from './pages/settings'

// Hooks
export {
  useAppSettings,
  useEventInfo,
  useParticipantFields,
  useResponseDeadline,
  useResponseFields,
} from './hooks/useAppSettings'
export type { IEventInfo, IResponseDeadline } from './hooks/useAppSettings'
export { useUpdateAppSettings } from './hooks/useUpdateAppSettings'

// Constants
export { settingsKeys } from './constants/settings.keys'
export { SETTINGS_ROUTES } from './constants/settings.routes'

// Utils
export {
  ALWAYS_REQUIRED_FIELDS,
  isAlwaysRequiredField,
  CONFIGURABLE_FIELDS,
  DEFAULT_PARTICIPANT_FIELDS,
  DEFAULT_RESPONSE_FIELDS,
  RESPONSE_FIELDS,
  toResponseFields,
  PARTICIPANT_FIELD_NAMES,
  TOGGLEABLE_FIELDS,
  formatFieldNames,
  isToggleableField,
  toPanelFields,
  toParticipantFields,
} from './utils/participant-fields'
export {
  eventTitle,
  formatEventDate,
  formatEventDateTime,
  quinceaneraFirstName,
} from './utils/event-info'

// Schemas y tipos
export {
  appSettingsSchema,
  configurableFieldSchema,
  responseFieldSchema,
  toggleableFieldSchema,
  fieldsSettingsFormSchema,
  responseDeadlineFormSchema,
} from './types/settings.schemas'
export type {
  AppSettings,
  ConfigurableField,
  FieldsSettingsFormValues,
  IFieldConfig,
  ParticipantFieldsConfig,
  ResponseField,
  ResponseDeadlineFormValues,
  ResponseFieldsConfig,
  ToggleableField,
  UpdateAppSettingsRequest,
} from './types/settings.schemas'
