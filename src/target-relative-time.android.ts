import { days, locale, measure } from './intl-probe'

export function sampleTargetRelativeTime() {
  return {
    'Android ICU version': measure(() => android.icu.util.VersionInfo.ICU_VERSION.toString()),
    'Android ICU formatNumeric': measure(() => {
      if (android.os.Build.VERSION.SDK_INT < 28) {
        return 'Requires Android API 28'
      }

      const formatter = android.icu.text.RelativeDateTimeFormatter
      return formatter
        .getInstance(
          android.icu.util.ULocale.forLanguageTag(locale),
          null!,
          formatter.Style.NARROW,
          android.icu.text.DisplayContext.CAPITALIZATION_NONE,
        )
        .formatNumeric(days, formatter.RelativeDateTimeUnit.DAY)
    }),
  }
}
