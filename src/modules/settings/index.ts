// Pages
export { SettingsPage } from './pages/settings'

// Hooks
export {
  useAppSettings,
  useGuestFormMode,
  useParticipantFields,
  useResponseFields,
} from './hooks/useAppSettings'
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
  toParticipantFields,
} from './utils/participant-fields'

// Schemas y tipos
export {
  appSettingsSchema,
  configurableFieldSchema,
  responseFieldSchema,
  toggleableFieldSchema,
  fieldsSettingsFormSchema,
} from './types/settings.schemas'
export type {
  AppSettings,
  ConfigurableField,
  FieldsSettingsFormValues,
  IFieldConfig,
  ParticipantFieldsConfig,
  ResponseField,
  ResponseFieldsConfig,
  ToggleableField,
  UpdateAppSettingsRequest,
} from './types/settings.schemas'
