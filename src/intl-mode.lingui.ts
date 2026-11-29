import { i18n } from '@octane-xplat/lingui'
import { createdAt, dateOptions, locale, measure, sampleIntl } from './intl-probe'

i18n.loadAndActivate({ locale, messages: {} })

export const phase = 'Xplat Lingui'

export function sampleMode() {
  return {
    ...sampleIntl(),
    'Lingui date': measure(() => i18n.date(createdAt, dateOptions)),
    'Lingui number': measure(() => i18n.number(1234)),
  }
}
