// Deutsch – alle Texte der Website (Quelle der Keys).
// Texte mit Versprechen (README „Noch offen") tragen beim Verwenden im JSX
// einen // TODO Inett prüfen-Kommentar.
export const de = {
  // Nav & Footer
  navInspiration: 'Inspiration',
  navPlanen: 'Planen',
  navBuchen: 'Buchen',
  navBusiness: 'Für Geschäftsreisen',
  navBeta: 'Zur Beta',
  footerClaim: 'Somewhere, something awaits.',
  imprint: 'Impressum',
  privacy: 'Datenschutz',
  language: 'Sprache',
  // Slots – Hero Startseite
  heroLabel: 'From inspiration to experience',
  heroH1: 'Irgendwo wartet etwas auf dich.',
  heroText:
    'Konzert, Konferenz oder Kundentermin: Dein Termin steht fest – Voyiant plant die Stadt drumherum. Aus deinen gesammelten Orten wird ein Plan, der wirklich aufgeht.',
  heroMailLabel: 'E-Mail-Adresse',
  heroMailPlaceholder: 'deine@mail.de',
  heroCta: 'Auf die Warteliste',
  // Inspiration-Kachel (Startseite)
  inspoLabel: '01 · Entdecken & Sammeln',
  inspoTitle: 'Sammle, was dich reizt.',
  inspoText: 'Dein Board für Orte aus Reels, Guides und Tipps von Freund:innen.',
  // Nächstes Event
  eventLabel: 'Nächstes Event für dich',
  eventPlanWeekend: 'Wochenende drumherum planen',
  // WHU
  whuTitle: 'Bist du von der WHU?',
  whuText: 'Studierende und Alumni bekommen als Erste Zugang zur Beta.', // TODO Inett prüfen (früherer Zugang für WHU-Studierende)
  whuCta: 'Beta-Platz sichern',
  // Planen-Demo
  planLabel: '02 · Planen',
  planTitle: 'Ein Plan, der aufgeht.',
  planAnchorLabel: 'Dein Termin',
  planFixedTag: 'Dein Termin',
  // Geschäftsreisen-Kachel
  businessLabel: 'Für Gründer:innen & Geschäftsreisende',
  businessTitle: 'Termin am Freitag? Das Wochenende gehört dir.',
  businessText:
    'Pitch, Konferenz oder Kundentermin – Voyiant plant die freie Zeit drumherum. Und wer am Freitagabend nachreist, steigt direkt in den Plan ein.',
  businessChip1: 'Side-Events am Abend',
  businessChip2: 'Unterkunft = Basis',
  businessChipSoon: 'Nachreisende · bald',
  // Buchen-Kachel
  bookingLabel: '03 · Buchen',
  bookingTitle: 'Gebucht, wo du planst.',
  bookingText:
    'Tickets, Führungen, Anreise und Unterkunft direkt aus deinem Plan buchen. Alles landet in deinem Trip Pass – ein Code, alle Tickets, auch für die Gruppe.',
  bookingChip1: 'Events & Tickets',
  bookingChip2: 'Führungen',
  bookingChip3: 'Zug & Flug',
  bookingChip4: 'Unterkunft',
  tripPassLabel: 'Trip Pass',
  soon: 'Bald',
  // Beta-Seite
  betaTitle: 'Werde Teil der Beta.',
  betaText:
    'Voyiant ist gratis, solange wir in der Beta sind. Erzähl uns nach deinem ersten Plan in 10 Minuten, was du denkst.', // TODO Inett prüfen (kostenlos in der Beta, 10 Minuten Feedback)
  betaNameLabel: 'Dein Name',
  betaMailLabel: 'Deine E-Mail',
  betaConsentPrivacy:
    'Ich habe die Datenschutzhinweise gelesen.', // TODO Inett prüfen (Datenschutz-Text fehlt noch)
  betaConsentContact: 'Ich möchte Produkt-Updates bekommen.',
  betaSubmit: 'Auf die Warteliste',
  betaSuccess: 'Du bist dabei!',
  betaNoEndpoint:
    'Das Formular ist noch nicht angebunden – wir speichern noch nichts. Komm bald wieder.',
  betaError: 'Das hat leider nicht geklappt. Bitte später erneut versuchen.',
  betaPrivacyPromise: 'Wir verkaufen deine Daten nicht. Punkt.', // TODO Inett prüfen (wir verkaufen keine Daten)
  betaFreeVideos: '3 Videos pro Tag kostenlos', // TODO Inett prüfen (3 Videos pro Tag kostenlos)
  betaWhuFirst: 'WHU-Studierende zuerst', // TODO Inett prüfen (früher Zugang WHU)
  betaVoiceTitle: 'Deine Stimme formt das Produkt.',
  betaVoiceText:
    'In der Beta entscheidest du mit, was als Nächstes gebaut wird. Jede Rückmeldung landet direkt beim Gründer-Team.',
  // Unterseiten-Heroes
  inspirationH1: 'Entdecken & Sammeln.',
  inspirationText:
    'Orte aus OpenStreetMap, Wikipedia-Wissen und deine eigene Sammlung – alles an einem Ort.',
  planenH1: 'Ein Plan, der wirklich aufgeht.',
  planenText:
    'Dein Termin ist das Rückgrat – Voyiant füllt die Stadt drumherum. Wetter, Stoßzeiten und echte Fahrpläne inklusive.',
  buchenH1: 'Gebucht, wo du planst.',
  buchenText:
    'Noch nicht live: Tickets, Führungen, Anreise und Unterkunft direkt aus dem Plan. Der Trip Pass hält alles bereit.',
  businessH1: 'Geschäftsreise? Da steckt ein Wochenende drin.',
  businessHeroText:
    'Dein Termin steht fest. Voyiant plant die freie Zeit drumherum – mit Orten, die zu dir passen.',
  // Event-Liste (Geschäftsreisen)
  eventListLabel: 'Termine, die sich für eine Reise lohnen',
  eventListTitle: 'Events 2027.',
  eventListHint: 'Quelle: eigene Recherche, Stand Dezember 2026.',
  // Generisch
  viewPlan: 'Zum Planer',
  moreSoon: 'Mehr davon – bald.',
  // Monatsnamen (kurz) für Event-Datum, Komma-getrennt
  monthsShort: 'Jan,Feb,Mär,Apr,Mai,Jun,Jul,Aug,Sep,Okt,Nov,Dez',
}

export type Dict = Record<keyof typeof de, string>
export type TKey = keyof typeof de
