// Pages
export { SettingsPage } from './pages/settings'

// Hooks
export { useAppSettings, useParticipantFields } from './hooks/useAppSettings'
export { useUpdateAppSettings } from './hooks/useUpdateAppSettings'

// Constants
export { settingsKeys } from './constants/settings.keys'
export { SETTINGS_ROUTES } from './constants/settings.routes'

// Utils
export {
  CONFIGURABLE_FIELDS,
  DEFAULT_PARTICIPANT_FIELDS,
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
  toggleableFieldSchema,
  fieldsSettingsFormSchema,
  CONTACT_RULE_MESSAGE,
} from './types/settings.schemas'
export type {
  AppSettings,
  ConfigurableField,
  FieldsSettingsFormValues,
  IFieldConfig,
  ParticipantFieldsConfig,
  ToggleableField,
  UpdateAppSettingsRequest,
} from './types/settings.schemas'
