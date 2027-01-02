import { transferType, validateTransfers } from './fileTransfers.js'
import { tr } from './i18n.js'
import { azureType, exampleDirectory, indexDirectory, withDirectory } from './azureDirectory.js'
import { index, keywords, types, signatures } from './catalog.js'

export const internal = 'MWG.InternalSetting'
export const applicationType = 'MWG.ApplicationType'
export const cloudServiceId = 'MWG.CloudServiceID'
export const settingTypes = [
  internal, 'RBI.ClipboardControlList', transferType,
  ...[...types]
    .filter((t) => t !== internal && (t.endsWith('Setting') || t === 'MWG.SAMLConfiguration' ||
      t === 'MWG.SAMLDomainAuthentication' || t === 'MWG.IPRangeAuthentication' || t === applicationType))
    .sort(),
]

// Les noms des types viennent des signatures Skyhigh. Les alias sont locaux au projet.
const descriptions = {
  InternalSetting: 'Configuration interne générique',
  UrlCategorizationSetting: 'Catégorisation et réputation des URL (GTI)',
  AntimalwareSetting: 'Antivirus et détection de logiciels malveillants',
  DLPClassificationSetting: 'DLP · classification des données',
  DLPDictionarySetting: 'DLP · dictionnaire de termes',
  EnableContentInspectionSetting: 'Inspection du contenu et déchiffrement TLS',
  ReplicateServerCertSetting: 'Réplication du certificat serveur TLS',
  CertificateVerificationSetting: 'Contrôle de la chaîne de certificats',
  EnableCertificateVerificationSetting: 'Activation de la vérification des certificats',
  ClientContextFwdProxySetting: 'Contexte TLS client du proxy direct',
  ClientContextRevProxySetting: 'Contexte TLS client du proxy inverse',
  BlockSetting: 'Page de blocage',
  AnonymizationSetting: 'Anonymisation des données',
  AzureDirLookupSetting: 'Recherche dans l’annuaire Azure',
  CloudStorageEncryptionSetting: 'Chiffrement du stockage cloud',
  CloudStorageEncryptionSupportSetting: 'Support du chiffrement du stockage cloud',
  CompositeOpenerSetting: 'Ouverture de contenus composites',
  DataTricklingSetting: 'Envoi progressif de données',
  HTMLOpenerSetting: 'Analyse du contenu HTML',
  ICAPClientSetting: 'Client ICAP',
  IVXCloudSetting: 'Analyse IVX Cloud',
  LogStorageRegionSetting: 'Région de stockage des journaux',
  MATDSetting: 'Analyse avancée des menaces (ATD)',
  NextHopProxySetting: 'Proxy relais',
  ProgressPageSetting: 'Page de progression',
  ProxyControlSetting: 'Contrôle du proxy',
  SAMLConfiguration: 'Configuration SAML',
  SAMLDomainAuthentication: 'Authentification par domaine SAML',
  IPRangeAuthentication: 'Authentification par plage IP',
  SafeSearchEnforcerSetting: 'Filtrage SafeSearch',
  SamlAuthnRequestSetting: 'Requête d’authentification SAML',
  SamlAuthnResponseSetting: 'Réponse d’authentification SAML',
  TIEFileReputationSetting: 'Réputation de fichiers TIE',
  MCPSetting: 'Authentification MCP',
}

// Noms employés entre crochets dans les exemples des références de fonctions et de procédures.
const examples = {
  UrlCategorizationSetting: ['DefaultCategorization', 'default_categorization_setting'],
  InternalSetting: ['ExampleInternalSetting'],
  BlockSetting: ['default_block_setting'],
  DLPClassificationSetting: [
    'MyDLPClassificationSetting',
    'YourDLPClassificationSetting',
    'DLP_Setting_Name',
  ],
  DLPDictionarySetting: [
    'SensitiveDataDictionary',
    'SensitiveTermsDictionary',
    'myDLPDictionary',
    'example_dictionary',
  ],
  IVXCloudSetting: ['Default IVX Cloud Settings', 'ivxCloud'],
  MATDSetting: ['Default ATD Settings'],
}
const template = (name) => ({
  id: 'MWG.' + name,
  type: name === 'MCPSetting' ? 'MCP.Setting' : 'MWG.' + name,
  description: descriptions[name],
})
export const defaultConfigs = [
  ...Object.keys(descriptions).map(template).map(withDirectory),
  ...Object.entries(examples).flatMap(([key, names]) =>
    names.map((name) => ({
      ...template(key),
      id: 'MWG.' + name.replaceAll(' ', '_'),
      resource: name,
    })),
  ),
]

// Une description modifiée par l’utilisateur est une donnée du projet.
export function configDescription(item) {
  const preset = defaultConfigs.find((c) => c.id === item.id && c.type === item.type)
  return preset && preset.description === item.description ? tr(item.description) : item.description
}

export function configId(input) {
  return (
    'MWG.' +
    input
      .trim()
      .replace(/^MWG\./, '')
      .replace(/\s+/g, '_')
  )
}
export function makeConfig(draft, all, original) {
  const id = configId(draft.id)
  if (!/^MWG\.[A-Za-z_]\w*$/.test(id) || keywords.includes(id.slice(4)))
    throw Error(tr('Identifiant attendu · MWG.NomObjet, avec des lettres, chiffres et underscores.'))
  if (!settingTypes.includes(draft.type)) throw Error(tr('Type de configuration inconnu.'))
  const simulatesCloudId = id === cloudServiceId && draft.type === applicationType
  if ((index.has(id) && !simulatesCloudId) || (types.has(id) && id !== draft.type))
    throw Error(tr('Ce nom est réservé par MOWGLI.'))
  if (all.some((c) => c.id === id && c.id !== original)) throw Error(tr('Cet identifiant existe déjà.'))
  const existing = all.find((c) => c.id === original)
  const resource = existing?.id === id && existing.type === draft.type ? existing.resource : undefined
  const config = { id, type: draft.type, description: draft.description.trim(), ...(resource ? { resource } : {}) }
  if (draft.type === applicationType) {
    if (typeof draft.value !== 'string' || !draft.value.trim())
      throw Error(tr('Saisissez une valeur STRING non vide.'))
    config.value = draft.value
  }
  if (draft.type === transferType) config.transfers = validateTransfers(draft.transfers)
  if (draft.type === azureType) {
    config.azureGroups = withDirectory(draft).azureGroups
    indexDirectory(config.azureGroups)
  }
  return config
}
export function configUses(config) {
  const uses = signatures.filter((s) => s.args[0] === config.type)
  const username = config.type === azureType ? Object.keys(config.azureGroups ?? exampleDirectory)[0] : null
  return uses
    .map((s) => ({
      ...s,
      code: config.type === transferType && s.name === 'Contains'
        ? 'Contains(' + config.id + ', MWG.Host(MWG.Url()), ' +
          (s.args[2] === 'MediaType' ? 'MediaType.FromHeader()' : 'MediaType.Ensured()') + ')'
        : s.name === 'MWG.GetUserAzureGroups'
        ? s.name + '(' + config.id + ', ' + JSON.stringify(username ?? 'thierry') + ')'
        : s.name + '(' + [config.id, ...s.args.slice(1).map((_, i) => 'arg' + (i + 2))].join(', ') + ')',
    }))
    .sort((a, b) => a.args.length - b.args.length)
}
