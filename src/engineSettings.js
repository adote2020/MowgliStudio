import { tr } from './i18n.js'

export const engineNames = { av: 'Antivirus', dlp: 'DLP', rbi: 'RBI', ssl: 'SSL / TLS' }
export const engineScopes = ['common', 'request', 'response']

// Le formulaire, la validation d’import et les exemples utilisent les mêmes types.
export const engineFields = {
  av: [
    ['infected', 'Corps infecté', false],
    ['probability', 'Probabilité de malware (%)', 0, 0, 100],
    ['names', 'Noms des menaces', []],
    ['tags', 'Techniques MITRE', []],
  ],
  dlp: [
    ['classes', 'Identifiants des classifications', []],
    ['terms', 'Termes de classification', []],
    ['dictionary', 'Termes du dictionnaire', []],
    ['location', 'Emplacement des correspondances', 'body', ['body','headers','both']],
    ['literal', 'Rechercher les termes dans le texte', false],
  ],
  rbi: [
    ['isolated', 'Session isolée', false],
    ['full', 'Isolation complète', false],
    ['creating', 'Création de session', false],
    ['required', 'Isolation requise mais impossible', false],
    ['marked', 'Application privée marquée pour RBI', false],
    ['seat', 'Licence attribuée à l’utilisateur', false],
    ['licenses', 'Licences disponibles', 0],
    ['used', 'Licences utilisées', 0],
    ['sessionId', 'ID de session', 'session-demo'],
    ['tabId', 'ID de l’onglet', 'tab-demo'],
    ['requestId', 'ID de requête RBI', 'request-demo'],
  ],
  ssl: [
    ['cn', 'Nom commun du serveur (CN)', ''],
    ['altNames', 'Noms alternatifs (SAN)', []],
    ['selfSigned', 'Certificat autosigné', false],
    ['days', 'Jours avant expiration', 90, -100000],
    ['validity', 'Durée de validité (jours)', 365],
    ['signature', 'Algorithme de signature', 'SHA256withRSA'],
    ['sha1', 'Empreinte SHA-1 fictive', ''],
    ['sha256', 'Empreinte SHA-256 fictive', ''],
    ['complete', 'Chaîne complète', true],
    ['known', 'Autorité connue', true],
    ['trusted', 'Autorité de confiance', true],
    ['revoked', 'Certificat révoqué', false],
    ['expiredCA', 'Autorité expirée', false],
    ['revocationKnown', 'État de révocation connu', true],
    ['violation', 'Autre anomalie de la chaîne', false],
    ['issuers', 'Émetteurs de la chaîne', ['Demo CA']],
    ['algorithms', 'Signatures de la chaîne', ['SHA256withRSA']],
    ['chain', 'Chaîne serveur fictive', ''],
    ['serverProtocol', 'Protocole serveur', 'TLSv1.3'],
    ['serverCipher', 'Chiffrement serveur', 'TLS_AES_128_GCM_SHA256'],
    ['serverBits', 'Échange de clés serveur (bits)', 256],
    ['clientProtocol', 'Protocole client', 'TLSv1.3'],
    ['clientCipher', 'Chiffrement client', 'TLS_AES_128_GCM_SHA256'],
    ['clientBits', 'Échange de clés client (bits)', 256],
    ['clientRequested', 'Certificat client demandé', false],
    ['clientSerial', 'Numéro de série client fictif', ''],
    ['applied', 'Contexte TLS client appliqué', false],
  ],
}

export const engineExamples = {
  av: [
    ['Fichier sain', {}],
    ['Menace fictive', { infected:true, names:['Demo.TestFile'], probability:98, tags:['T1204'] }],
  ],
  dlp: [
    ['Aucune correspondance', {}],
    ['Données confidentielles', { classes:['Confidential'], terms:['Internal only'], dictionary:['Restricted'] }],
    ['Recherche dans le contenu', { classes:['Confidential'], terms:['Internal only'], dictionary:['Restricted'], literal:true, location:'both' }],
  ],
  rbi: [
    ['Navigation directe', {}],
    ['Session isolée', { isolated:true, full:true, seat:true, licenses:20, used:3 }],
    ['Capacité épuisée', { required:true, licenses:20, used:20 }],
  ],
  ssl: [
    ['Certificat valide', {}],
    ['Certificat expiré', { days:-7 }],
    ['Certificat révoqué', { revoked:true }],
    ['Certificat autosigné', { selfSigned:true, trusted:false, known:false, issuers:[] }],
  ],
}

export function engineDefaults(engine) {
  return Object.fromEntries(engineFields[engine].map(([key,,initial]) => [key,initial]))
}

const record = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const validText = s => typeof s === 'string' && s.length <= 10000
export function validateEngines(input = {}) {
  const fail = field => { throw Error(tr('Paramètre de moteur invalide') + ' · ' + field) }
  if (!record(input)) fail('engines')
  for (const [scope, groups] of Object.entries(input)) {
    if (!engineScopes.includes(scope) || !record(groups)) fail(scope)
    for (const [engine, values] of Object.entries(groups)) {
      if (!Object.hasOwn(engineFields,engine) || !record(values)) fail(engine)
      for (const [key, value] of Object.entries(values)) {
        const field = engineFields[engine].find(row => row[0] === key)
        if (!field) fail(key)
        const [,label,initial,min = 0,max = Number.MAX_SAFE_INTEGER] = field
        const ok = Array.isArray(initial) ? Array.isArray(value) && value.length <= 250 && value.every(validText)
          : typeof initial === 'number' ? Number.isSafeInteger(value) && value >= min && value <= max
          : typeof initial === 'boolean' ? typeof value === 'boolean'
          : validText(value) && (!Array.isArray(min) || min.includes(value))
        if (!ok) fail(tr(label))
      }
    }
  }
  return input
}

export function engineProfile(settings, scope, engine) {
  const override = settings[scope]?.[engine] ?? settings.common?.[engine]
  if (override) return { ...engineDefaults(engine), ...override }
}
