import english from './en.json' with { type: 'json' }

// La langue est une préférence du navigateur, indépendante des projets partagés.
const preference = 'mowgli-studio-language'
export const languages = { fr: 'Français', en: 'English' }
export function readLanguage() {
  try {
    return localStorage.getItem(preference) === 'en' ? 'en' : 'fr'
  } catch {
    return 'fr'
  }
}

let language = readLanguage()
export const currentLanguage = () => language
export function setLanguage(next) {
  language = next === 'en' ? 'en' : 'fr'
  try {
    localStorage.setItem(preference, language)
    return true
  } catch {
    return false
  }
}

// Seuls les libellés de Studio sont traduits. Les valeurs techniques restent stables.
export function tr(label) {
  return language === 'en' && Object.hasOwn(english, label) ? english[label] : label
}
