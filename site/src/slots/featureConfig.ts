// Copy-Zuordnung pro Feature-Instanz: Slot|Variante → i18n-Keys + Darstellung.
// Alle Texte leben in den i18n-Dateien; hier stehen nur Key-Identifikatoren
// und Darstellungs-Flags (wie buildPlan seine Konfiguration trägt).
import type { TKey } from '../i18n/de'

export interface FeatureCopy {
  titleKey: TKey
  textKey: TKey
  labelKey?: TKey
  /** große Pixelify-Zahl oben statt Icon: '15+' aus feature.stat,
   *  Pausen aus config.lunchDefaultMin, Peak-Zeit aus config.peakTime */
  stat?: 'feature' | 'breaksConfig' | 'crowdsPeak'
  /** Schriftgröße der Kennzahl (Referenz: 15+ 64px, 45 Min./12:30 40px) */
  statSize?: number
  /** Überschriften-Größe (px) */
  hSize?: 24 | 26 | 28 | 30 | 36 | 40 | 48
  /** Icon oben (Pixel-Größe; breite Icons als {w,h}, z. B. Zug 216×72) */
  iconSize?: number | { w: number; h: number }
  /** Kachel-Innenabstand statt Standard (26) */
  padding?: number | string
  /** Mindeshöhe der Kachel (px) */
  minHeight?: number
  /** Bald-Pill (Status-Abgleich bleibt; Referenz zeigt sie z. B. beim
   *  Trip Pass nicht, obwohl status === 'soon') */
  pill?: boolean
  /** Bild oben rechts, absolut (Referenz: social-import telefon 104×125) */
  imgTopRight?: { w: number; h: number }
  /** Bild unten rechts, absolut (Referenz: group planen, gruppe 320px) */
  imgBottomRight?: boolean
  /** Bild unten in Flussrichtung: rechts (320px) oder volle Breite –
   *  schließt Kachel unten ab (Referenz: group buchen/business) */
  imgBottomStatic?: { w?: number; full?: boolean }
  /** Vollflächen-Hintergrundbild (Asset aus slot.assets) */
  bgImg?: boolean
  /** Profil-Chips aus demo.profile (Top-Kategorien + Budget) */
  profileChips?: boolean
  /** Tagespass-Tipp-Box aus demo.budgetTip (Icon aus feature.icon) */
  budgetTip?: boolean
}

export const FEATURE_COPY: Record<string, FeatureCopy> = {
  'feature:explorer': { titleKey: 'feat_explorer_title', textKey: 'feat_explorer_text', hSize: 24, iconSize: 72 },
  'feature:fame': { titleKey: 'feat_fame_title', textKey: 'feat_fame_text', stat: 'feature', statSize: 64, hSize: 24 },
  'feature:place-info': { titleKey: 'feat_place_info_title', textKey: 'feat_place_info_text', hSize: 24, iconSize: 72 },
  'feature:inspo-board': { titleKey: 'feat_inspo_board_title', textKey: 'feat_inspo_board_text', hSize: 24 },
  'feature:preferences|insp': {
    labelKey: 'feat_preferences_insp_label',
    titleKey: 'feat_preferences_insp_title',
    textKey: 'feat_preferences_text',
    hSize: 26,
    profileChips: true,
  },
  'feature:fixed-anchor': { titleKey: 'feat_fixed_anchor_title', textKey: 'feat_fixed_anchor_text', hSize: 24, iconSize: 72 },
  'feature:weather|planen': { titleKey: 'feat_weather_title', textKey: 'feat_weather_planen_text', hSize: 24, iconSize: 48 },
  'feature:crowds': {
    titleKey: 'feat_crowds_title',
    textKey: 'feat_crowds_text',
    stat: 'crowdsPeak',
    statSize: 40,
    hSize: 24,
  },
  'feature:breaks': { titleKey: 'feat_breaks_title', textKey: 'feat_breaks_text', stat: 'breaksConfig', statSize: 40, hSize: 24 },
  'feature:clustering|planen': { titleKey: 'feat_clustering_title', textKey: 'feat_clustering_planen_text', hSize: 24, iconSize: 48 },
  'feature:home-base': { titleKey: 'feat_home_base_title', textKey: 'feat_home_base_text', hSize: 24, iconSize: 72 },
  'feature:budget': {
    labelKey: 'budgetLabel',
    titleKey: 'feat_budget_title',
    textKey: 'feat_budget_text',
    hSize: 40,
    padding: 40,
    minHeight: 380,
    budgetTip: true,
  },
  'feature:restrictions': { titleKey: 'feat_restrictions_title', textKey: 'feat_restrictions_text', hSize: 24, iconSize: 72 },
  'feature:transit': { titleKey: 'feat_transit_title', textKey: 'feat_transit_text', hSize: 24, iconSize: { w: 216, h: 72 } },
  'feature:mail-export|planen': { titleKey: 'feat_mail_export_title', textKey: 'feat_mail_export_planen_text', hSize: 24, iconSize: 48 },
  'feature:group|planen': {
    labelKey: 'feat_group_planen_label',
    titleKey: 'feat_group_planen_title',
    textKey: 'feat_group_planen_text',
    hSize: 40,
    padding: '40px 40px 0',
    minHeight: 380,
    imgBottomStatic: { w: 320 },
  },
  'feature:group|buchen': {
    labelKey: 'bkGroupLabel',
    titleKey: 'bkGroupTitle',
    textKey: 'bkGroupText',
    hSize: 40,
    padding: '40px 40px 0',
    minHeight: 400,
    imgBottomStatic: { w: 320 },
  },
  'feature:group|business': {
    labelKey: 'feat_group_business_label',
    titleKey: 'feat_group_business_title',
    textKey: 'feat_group_business_text',
    hSize: 28,
    padding: '32px 32px 0',
    imgBottomStatic: { full: true },
  },
  'feature:group': { titleKey: 'feat_group_title', textKey: 'feat_group_text', hSize: 24 },
  'feature:social-import|insp': {
    labelKey: 'feat_social_import_insp_label',
    titleKey: 'feat_social_import_title',
    textKey: 'feat_social_import_insp_text',
    hSize: 40,
    padding: 32,
    minHeight: 400,
    imgTopRight: { w: 104, h: 125 },
  },
  'feature:social-import': { titleKey: 'feat_social_import_title', textKey: 'feat_social_import_text', hSize: 24 },
  'feature:trend': { titleKey: 'feat_trend_title', textKey: 'feat_trend_text', hSize: 24, iconSize: 72 },
  'feature:booking': { titleKey: 'feat_booking_title', textKey: 'feat_booking_text', hSize: 24 },
  'feature:trip-pass': {
    labelKey: 'tripPassLabel',
    titleKey: 'feat_trip_pass_title',
    textKey: 'feat_trip_pass_text',
    hSize: 40,
    iconSize: 120,
    padding: 40,
    pill: false,
  },
  'feature:guides': { titleKey: 'feat_guides_title', textKey: 'feat_guides_text', hSize: 24 },
}

/** Copy-Auflösung: erst Slot|Variante, dann Slot-Basis. */
export function featureCopyFor(slot: string, variant?: string): FeatureCopy {
  const specific = variant ? FEATURE_COPY[`${slot}|${variant}`] : undefined
  return specific ?? FEATURE_COPY[slot]
}
