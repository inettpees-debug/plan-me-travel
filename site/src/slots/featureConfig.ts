// Copy-Zuordnung pro Feature-Instanz: Slot|Variante → i18n-Keys + Darstellung.
// Alle Texte leben in den i18n-Dateien; hier stehen nur Key-Identifikatoren
// und Darstellungs-Flags (wie buildPlan seine Konfiguration trägt).
import type { TKey } from '../i18n/de'

export interface FeatureCopy {
  titleKey: TKey
  textKey: TKey
  labelKey?: TKey
  /** große Pixelify-Zahl oben statt Icon: '15+' aus feature.stat, Pausen aus config */
  stat?: 'feature' | 'breaksConfig'
  /** Überschriften-Größe (px) */
  hSize?: 24 | 30 | 36 | 40 | 48
  /** Bild rechts unten (Illustration in der Kachel, z. B. gruppe) */
  imgBottomRight?: boolean
  /** Vollflächen-Hintergrundbild (Asset aus slot.assets) */
  bgImg?: boolean
  /** Profil-Chips aus demo.profile (Top-Kategorien + Budget) */
  profileChips?: boolean
  /** Tagespass-Tipp-Box aus demo.budgetTip */
  budgetTip?: boolean
}

export const FEATURE_COPY: Record<string, FeatureCopy> = {
  'feature:explorer': { titleKey: 'feat_explorer_title', textKey: 'feat_explorer_text', hSize: 24 },
  'feature:fame': { titleKey: 'feat_fame_title', textKey: 'feat_fame_text', stat: 'feature', hSize: 24 },
  'feature:place-info': { titleKey: 'feat_place_info_title', textKey: 'feat_place_info_text', hSize: 24 },
  'feature:inspo-board': { titleKey: 'feat_inspo_board_title', textKey: 'feat_inspo_board_text', hSize: 24 },
  'feature:preferences|insp': {
    titleKey: 'feat_preferences_insp_title',
    textKey: 'feat_preferences_text',
    hSize: 24,
    profileChips: true,
  },
  'feature:fixed-anchor': { titleKey: 'feat_fixed_anchor_title', textKey: 'feat_fixed_anchor_text', hSize: 24 },
  'feature:weather|planen': { titleKey: 'feat_weather_title', textKey: 'feat_weather_planen_text', hSize: 24 },
  'feature:crowds': { titleKey: 'feat_crowds_title', textKey: 'feat_crowds_text', hSize: 24 },
  'feature:breaks': { titleKey: 'feat_breaks_title', textKey: 'feat_breaks_text', stat: 'breaksConfig', hSize: 24 },
  'feature:clustering|planen': { titleKey: 'feat_clustering_title', textKey: 'feat_clustering_planen_text', hSize: 24 },
  'feature:home-base': { titleKey: 'feat_home_base_title', textKey: 'feat_home_base_text', hSize: 24 },
  'feature:budget': { titleKey: 'feat_budget_title', textKey: 'feat_budget_text', hSize: 24, budgetTip: true },
  'feature:restrictions': { titleKey: 'feat_restrictions_title', textKey: 'feat_restrictions_text', hSize: 24 },
  'feature:transit': { titleKey: 'feat_transit_title', textKey: 'feat_transit_text', hSize: 24 },
  'feature:mail-export|planen': { titleKey: 'feat_mail_export_title', textKey: 'feat_mail_export_planen_text', hSize: 24 },
  'feature:group|planen': {
    labelKey: 'feat_group_planen_label',
    titleKey: 'feat_group_planen_title',
    textKey: 'feat_group_planen_text',
    hSize: 36,
    imgBottomRight: true,
  },
  'feature:group|buchen': {
    labelKey: 'bkGroupLabel',
    titleKey: 'bkGroupTitle',
    textKey: 'bkGroupText',
    hSize: 24,
  },
  'feature:group|business': {
    labelKey: 'feat_group_business_label',
    titleKey: 'feat_group_business_title',
    textKey: 'feat_group_business_text',
    hSize: 24,
  },
  'feature:group': { titleKey: 'feat_group_title', textKey: 'feat_group_text', hSize: 24 },
  'feature:social-import|insp': {
    titleKey: 'feat_social_import_title',
    textKey: 'feat_social_import_insp_text',
    hSize: 24,
    imgBottomRight: true,
  },
  'feature:social-import': { titleKey: 'feat_social_import_title', textKey: 'feat_social_import_text', hSize: 24 },
  'feature:trend': { titleKey: 'feat_trend_title', textKey: 'feat_trend_text', hSize: 24, bgImg: true },
  'feature:booking': { titleKey: 'feat_booking_title', textKey: 'feat_booking_text', hSize: 24 },
  'feature:trip-pass': {
    labelKey: 'tripPassLabel',
    titleKey: 'feat_trip_pass_title',
    textKey: 'feat_trip_pass_text',
    hSize: 24,
  },
  'feature:guides': { titleKey: 'feat_guides_title', textKey: 'feat_guides_text', hSize: 24 },
}

/** Copy-Auflösung: erst Slot|Variante, dann Slot-Basis. */
export function featureCopyFor(slot: string, variant?: string): FeatureCopy {
  const specific = variant ? FEATURE_COPY[`${slot}|${variant}`] : undefined
  return specific ?? FEATURE_COPY[slot]
}
