export const httpMethods = [
  'GET',
  'POST',
  'PUT',
  'PATCH',
  'DELETE',
  'HEAD',
  'OPTIONS',
  'CONNECT',
  'CERTVERIFY',
]
export const httpVersions = ['HTTP/1.0', 'HTTP/1.1', 'HTTP/2', 'HTTP/3']
export const authenticationMethods = ['SWPS', 'SAML', 'DIRECT', 'RBI']
export const defaults = {
  simulationTime: '',
  randomSeed: '',
  timezoneOffset: '',
  trigger: 'Web.Request',
  initial: 'Web.Request',
  url: 'https://www.skyhighsecurity.com/',
  urlCategory: '',
  method: 'GET',
  httpVersion: 'HTTP/1.1',
  proxyPort: '8080',
  endUserUrl: 'https://proxy.example.org/user/',
  globalResourceUrl: 'https://proxy.example.org/global/',
  protocolFailure: '',
  requestBody: '',
  responseBody: '',
  ip: '192.168.1.25',
  clientHostname: '',
  scpClientInfo: '',
  authenticationMethod: 'SWPS',
  user: '',
  groups: 'Employés, IT',
  status: '200',
  headers: 'User-Agent: Mozilla/5.0\nAccept: text/html',
  responseHeaders: 'Content-Type: text/html',
}
// Contexte explicite pour exécuter un seul déclencheur, y compris les tests unitaires par cycle.
export const singleCycle = { ...defaults, autoResponse: false }
export const clientInfoExample = {
  systemname: 'desktop-demo',
  av: 'true',
  'av-scanstate': 'true',
  'av-up-to-date': 'true',
  exefullpath: 'c:\\program files (x86)\\microsoft\\edge\\application',
  exemd5filehash: '0'.repeat(32),
  exeproductname: 'microsoft edge',
  exerelativepath: '%programfiles% (x86)\\microsoft\\edge\\application\\msedge.exe',
  exesha256filehash: '0'.repeat(64),
  exesigner: 'microsoft code signing pca 2024',
  hostosname: 'microsoft windows [version 10.0.26200]',
  localtime: '1798554592',
  'mcp-id': '',
  macaddress: '00-00-00-00-00-00',
  policyname: 'demo policy',
  processuptime: '7212',
  timezone: '60',
  userlanguage: 'français (france)',
}
export const examples = {
  'filtrage-web.mwg': `// Politique de filtrage web
ROUTINE FiltrageWeb ON (Web.Request) [enabled="true"] {

    // Propriétés de la requête
    STRING host = MWG.Url.Host
    STRING method = MWG.CommandName
    STRING user = MWG.Username

    // Bloquer les domaines non autorisés
    IF host == "example.org" THEN {
        MWG.Block("Domaine interdit")
    }

    // Autoriser la navigation de confiance
    IF method == "GET" AND user != "" THEN {
        IF host == "www.skyhighsecurity.com" THEN {
            MWG.Allow("Domaine de confiance")
        }
    }
}`,
  'controle-acces.mwg': `// Bloquer les envois anonymes
ROUTINE ControleAcces ON (Web.Request) [enabled="true"] {
    STRING accessMethod = MWG.CommandName
    BOOLEAN anonymous = MWG.Username == ""

    IF anonymous AND accessMethod == "POST" THEN {
        MWG.Block("Authentification requise")
    }
}`,
  'en-tetes.mwg': `// Exemple de modification locale des en-têtes
ROUTINE Entetes ON (Web.Request) [enabled="true"] {
    MWG.HeaderMap headers = MWG.Request.Headers
    IF headers.HasHeader("X-Debug") THEN {
        headers.Remove("X-Debug")
    }
    headers.Add("X-Proxy", "Mowgli")
    STRING proxy = headers.Get("X-Proxy")
}`,
  'telechargements.mwg': `// Sélectionner le déclencheur Web.Response
ROUTINE Telechargements ON (Web.Response) [enabled="true"] {
    STRING extension = MWG.Url.FileExtension
    VECTOR<STRING> blocked = "exe", "bat", "cmd"
    IF Contains(blocked, ToLower(extension)) THEN {
        MWG.Block("Extension interdite")
    }
}`,
}
export const fields = {
  Domaine: 'MWG.Url.Host',
  Chemin: 'MWG.Url.Path',
  Extension: 'MWG.Url.FileExtension',
  'Méthode HTTP': 'MWG.CommandName',
  'Authentication Method': 'MWG.AuthenticationMethod()',
  Utilisateur: 'MWG.Username',
  'Adresse IP': 'MWG.ClientIP.ToString',
  'Client Hostname': 'MWG.HostName()',
  'SCP Client Info': 'MWG.ClientSystemInfo',
  'En-tête': 'MWG.Request.Headers.Get',
}
export const operations = {
  'est égal à': '==',
  'est différent de': '!=',
  'commence par': 'StartsWith',
  'se termine par': 'EndsWith',
  contient: 'Find',
}
export const template = {
  name: 'NouvelleRegle',
  trigger: 'Web.Request',
  action: 'Block',
  reason: 'Domaine interdit',
  join: 'AND',
  conditions: [{ field: 'Domaine', op: 'est égal à', value: 'example.org', header: 'User-Agent' }],
}
export function generate(rule) {
  const tests = rule.conditions.map((c) => {
    let a = fields[c.field]
    if (c.field === 'En-tête') a += '(' + JSON.stringify(c.header) + ')'
    if (c.field === 'SCP Client Info') a = 'JSON.GetAsString(' + a + ', ' + JSON.stringify(c.scpKey ?? 'systemname') + ')'
    const b = JSON.stringify(c.value),
      op = operations[c.op]
    return ['==', '!='].includes(op)
      ? a + ' ' + op + ' ' + b
      : op + '(' + a + ', ' + b + ')' + (op === 'Find' ? ' >= 0' : '')
  })
  return (
    'ROUTINE ' +
    rule.name +
    ' ON ' +
    (rule.trigger === 'ANY' ? 'ANY' : '(' + rule.trigger + ')') +
    ' [enabled="true"] {\n    IF ' +
    tests.join(' ' + rule.join + '\n        ') +
    ' THEN {\n        MWG.' +
    rule.action +
    '(' +
    JSON.stringify(rule.reason) +
    ')\n    }\n}'
  )
}
