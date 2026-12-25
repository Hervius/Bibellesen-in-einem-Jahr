import { LegalPageLayout } from './LegalPageLayout'

export function PrivacyPage({ lang }: { lang: 'de' | 'fr' | 'en' }) {
  const t = {
    de: {
      title: 'Datenschutz',
      body: 'Diese App speichert deine E-Mail-Adresse, deinen Avatar, deinen Lesefortschritt und deine Notizen in Supabase (EU-Region). Keine Weitergabe an Dritte. Du kannst dein Konto jederzeit löschen.',
    },
    fr: {
      title: 'Confidentialité',
      body: "Cette application stocke votre adresse e-mail, votre avatar, votre progression de lecture et vos notes dans Supabase (région UE). Aucune transmission à des tiers. Vous pouvez supprimer votre compte à tout moment.",
    },
    en: {
      title: 'Privacy Policy',
      body: 'This app stores your email address, avatar, reading progress and notes in Supabase (EU region). No sharing with third parties. You can delete your account at any time.',
    },
  }[lang]

  return (
    <LegalPageLayout lang={lang} title={t.title}>
      <p>{t.body}</p>
    </LegalPageLayout>
  )
}