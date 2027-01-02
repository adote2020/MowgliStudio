import { tr } from './i18n.js'
import { rangeBounds } from './lists.js'

export const authStates = ['Auto', 'Authenticated', 'Anonymous', 'Failed']
const record = value => value !== null && typeof value === 'object' && !Array.isArray(value)
const strings = value => record(value) && Object.values(value).every(item => typeof item === 'string')
const nested = value => Object.values(value).every(record)
const ipTenants = value => strings(value) && Object.keys(value).every(range => {
  rangeBounds(range)
  return true
})

// Données fictives proposées à la demande. Les clés des objets restent des données utilisateur.
export const jsonFields = {
  properties: ['Propriétés de transaction', { 'demo.region': 'EU', 'demo.limit': 25, 'demo.active': true, 'demo.groups': ['IT','Support'] }],
  configured: ['Propriétés par configuration', { 'MWG.InternalSetting': { 'demo.limit': 50 } }, nested],
  responses: ['Résultats par paramètres', { 'demo.role': [{ args: ['alice', 'EU'], value: 'Reader' }] },
    obj => Object.values(obj).every(rows => Array.isArray(rows) && rows.every(r => record(r) && Array.isArray(r.args) &&
      Object.hasOwn(r, 'value') && (r.config === undefined || typeof r.config === 'string')))],
  attributes: ['Attributs SAML', { department: 'Engineering', role: 'Reader' }, strings],
  tenants: ['Domaines et locataires SAML', { 'example.org': 'demo' }, strings],
  ipTenants: ['Réseaux et locataires', { '192.0.2.0/24': 'demo', '2001:db8::/32': 'demo' }, ipTenants],
  iam: ['Autorisations IAM par audience', { 'demo-api': 'read write' }, strings],
  samlOptions: ['Options SAML par locataire et configuration', { demo: { default: { enabled: true } } }, nested],
  tracing: ['Informations de traçage', { source: 'local', enabled: true }],
  resources: ['Ressources du client', { demo: { 'config.json': { enabled: true } } }, nested],
  assignments: ['Services par locataire', { demo: { Storage: { enabled: true } } }, nested],
}

export const sections = {
  auth: [
    ['État de session', [
      ['state', 'État d’authentification', 'Auto'], ['realm', 'Domaine d’authentification'],
      ['rawUser', 'Nom brut'], ['cache', 'Cache restant (s)', 0],
      ['landing', 'Page d’arrivée sur le serveur', false], ['serverRequest', 'Requête serveur', false],
      ['failureId', 'ID de l’échec', 0], ['failureMessage', 'Motif de l’échec'],
    ]],
    ['Identifiants fictifs et IAM', [
      ['token', 'Jeton fictif'], ['credentials', 'Données brutes fictives'],
      ['kerberos', 'Niveau de protection Kerberos', 0], ['iamError', 'Erreur IAM'], ['iam'],
    ]],
    ['SAML', [
      ['relay', 'RelayState'], ['endpoint', 'URL SSO du fournisseur'],
      ['samlLocation', 'Configuration du site'], ['samlError', 'Erreur SAML'],
      ['attributes'], ['tenants'], ['samlOptions'],
      ['samlRequest', 'Requête SAML fictive'], ['samlAccepted', 'Accepter la réponse SAML fictive', false],
    ]],
    ['MCP et identification IP', [
      ['mcpCustomer', 'ID client MCP autorisé'], ['ipTenants'],
    ]],
  ],
  context: [
    ['Exécution de la politique', [
      ['customer', 'ID du client SSE'], ['identification', 'Méthode d’identification'],
      ['uuid', 'UUID du système', '00000000-0000-4000-8000-000000000001'], ['duration', 'Durée simulée (ms)', 0],
      ['language', 'Langue des messages', 'fr'], ['region', 'Région des journaux'],
      ['controlled', 'Politique gérée par le client', true], ['initDone', 'Initialisation terminée', false],
      ['lastRule', 'Dernière règle terminale'], ['lastPath', 'Chemin du dernier Ruleset'],
    ]],
    ['Requête et processus', [
      ['processName', 'Nom du processus'], ['processPath', 'Chemin de l’exécutable'],
      ['commands', 'Catégories de commande (virgules)'], ['streamId', 'ID de flux HTTP/2', 0],
      ['upload', 'Envoi de fichier', false], ['stream', 'Flux audio ou vidéo', false],
      ['gre', 'GRE', false], ['ipsec', 'IPsec', false], ['ipsecDevice', 'Équipement IPsec'],
      ['transparent', 'TLS transparent', false], ['nextHop', 'Adresse du proxy relais'],
    ]],
    ['Blocage et progression', [
      ['blockId', 'ID du blocage', 0], ['blockReason', 'Motif du blocage'],
      ['template', 'Modèle de message'], ['popup', 'Fenêtre sans agent', false],
      ['trickling', 'Transfert progressif', false], ['progress', 'Page de progression activée', false],
      ['sent', 'Page de progression envoyée', false],
    ]],
    ['Erreurs et traçage', [
      ['errorId', 'ID de l’erreur', 0], ['severity', 'Gravité de l’erreur', 0],
      ['error', 'Erreur d’exécution'], ['tracing'],
    ]],
    ['Données du client', [['resources'], ['assignments']]],
  ],
  properties: [['Propriétés avancées', [['properties'], ['configured'], ['responses']]]],
}

const schema = Object.values(sections).flatMap(groups => groups.flatMap(([, fields]) => fields))
export const executionDefaults = Object.fromEntries(schema.map(([key, , initial = '']) => [key, initial]))

export function readObject(key, text) {
  const [title, , valid] = jsonFields[key]
  try {
    const obj = JSON.parse(text.trim() || '{}')
    if (record(obj) && (!valid || valid(obj))) return obj
  } catch { /* Regrouper les erreurs de syntaxe et de structure sans afficher les données saisies. */ }
  throw Error(tr(title) + ' · ' + tr('Objet JSON invalide. Vérifiez le format de l’exemple.'))
}

export function executionSettings(data = {}) {
  if (!record(data)) throw Error(tr('Contexte d’exécution invalide.'))
  const settings = { ...executionDefaults }
  for (const [key, initial] of Object.entries(executionDefaults)) {
    if (Object.hasOwn(data, key)) {
      const value = data[key]
      if (typeof value !== typeof initial || (typeof value === 'number' && !Number.isSafeInteger(value)) ||
          (key === 'state' && !authStates.includes(value)))
        throw Error(tr('Contexte d’exécution invalide.') + ' · ' + key)
      settings[key] = value
    }
    if (Object.hasOwn(jsonFields, key)) settings[key] = readObject(key, settings[key])
  }
  return settings
}
