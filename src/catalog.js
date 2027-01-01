import raw from './signatures.js'

export const references = {
  'Langage MOWGLI': 'mowgli-language-sse',
  Fonctions: 'clone-function-references-v2',
  Procédures: 'procedures-reference',
  'Structure des politiques': 'skyhigh-policy-code-essentials',
  Déclencheurs: 'policy-code-triggers-r2',
}
export const triggers = ['Web.Request', 'Web.Response', 'EmbeddedObject', 'Error']
export const keywords =
  'ROUTINE ON ANY IF THEN ELSE LOOP FOR IN DO BREAK CONTINUE CALL INCLUDE EXIT END TRUE FALSE NOT OR AND SORTED'.split(
    ' ',
  )
export const help = {
  Slice: 'Extrait une sous-chaîne à partir d’un indice, avec une longueur facultative.',
  Replace: 'Remplace une portion de texte à partir de la position donnée. Sans longueur, remplace jusqu’à la fin.',
  ReplaceAll: 'Remplace toutes les occurrences littérales, sans interpréter de motif.',
  SubstringBetween: 'Extrait le texte entre deux délimiteurs. Renvoie une chaîne vide si la paire est absente.',
  TextLanguage: 'Estimation locale par mots fréquents en français, anglais, allemand, espagnol, italien et portugais. Renvoie une chaîne vide en cas de doute.',
  ToRegExJSi: 'Compile un motif avec RE2. Le préfixe (?i) ignore la casse.',
  ToRegExJSiList: 'Convertit les chaînes en motifs littéraux ancrés aux deux extrémités.',
  'RegExJSi.List': 'Crée une liste de motifs vide dans Studio.',
  'RegExJSi.Matches': 'Teste la chaîne complète avec un motif ou une liste de motifs.',
  'RegExJSi.Search': 'Recherche une correspondance dans une partie de la chaîne.',
  'RegExJSi.SearchAllMatches': 'Renvoie les correspondances entières dans l’ordre du texte.',
  'RegExJSi.FindAll': 'Renvoie les groupes capturés de chaque occurrence, ou les correspondances entières si le motif ne contient aucun groupe.',
  'RegExJSi.WildcardMatch': 'Renvoie les captures de la première correspondance.',
  'RegExJSi.Append': 'Renvoie une copie de la liste avec le motif ajouté.',
  'RegExJSi.Add': 'Ajoute le motif à la liste en mémoire.',
  'RegExJSi.GlobToRegExJSi': 'Convertit les jokers * et ?. TRUE impose une correspondance sur la chaîne entière.',
  'RegExJSi.ReplaceFirstMatch': 'Remplace la première correspondance. Utilisez $1 pour la première capture.',
  'RegExJSi.ReplaceAllMatches': 'Remplace toutes les correspondances. Utilisez $1 pour la première capture.',
  'MWG.CloudServiceID': 'Dans Configuration, créez un objet MWG.CloudServiceID de type MWG.ApplicationType avec une valeur STRING.',
  'MediaType.Ensured': 'Renvoie les types MIME confirmés dans le simulateur, dans l’ordre de sélection.',
  'MediaType.NotEnsured': 'Renvoie les types MIME possibles définis dans le simulateur.',
  'MediaType.FromExtension': 'Déduit les types possibles du nom de fichier ou du chemin de l’URL.',
  'MediaType.FromHeader': 'Lit le type MIME de l’en-tête Content-Type courant.',
  'MediaType.NormalizedName': 'Normalise la casse et retire les paramètres du type MIME.',
  'MediaType.FindMatch': 'Renvoie le premier indice correspondant au motif (* ou ?), ou −1.',
  'MediaType.FixContentType': 'Corrige le Content-Type de la réponse simulée avec le premier type confirmé si nécessaire.',
  'MediaType.IsMagicBytesMismatch': 'Compare le Content-Type aux types confirmés. Studio ne lit pas les octets du fichier.',
  'MediaType.IsCompositeobject': 'Utilise le choix Objet composite ou une estimation locale en mode automatique.',
  'MediaType.IsArchive': 'Teste si un type confirmé appartient au groupe Archives.',
  'MediaType.IsAudio': 'Teste si un type confirmé appartient au groupe Audio.',
  'MediaType.IsDatabase': 'Teste si un type confirmé appartient au groupe Databases.',
  'MediaType.IsDocument': 'Teste si un type confirmé appartient au groupe Documents.',
  'MediaType.IsExecutable': 'Teste si un type confirmé appartient au groupe Executables.',
  'MediaType.IsImage': 'Teste si un type confirmé appartient au groupe Graphics/Images.',
  'MediaType.IsText': 'Teste si un type confirmé appartient au groupe Text.',
  'MediaType.IsVideo': 'Teste si un type confirmé appartient au groupe Video.',
  'MWG.GetMapByNameExists': 'Extension locale de Studio. Vérifie la présence d’une MAP par son nom.',
  'MWG.SmartMatchListByName': 'Extension locale de Studio. Lit une liste SMARTMATCH par son nom.',
  'MWG.SmartMatchListByNameExists': 'Extension locale de Studio. Vérifie la présence d’une liste SMARTMATCH.',
  DEBUG:
    'Extension locale de Mowgli Studio. Affiche une valeur dans la console avec ToString. À retirer avant déploiement.',
  'MWG.Url': 'URL de la transaction en cours.',
  'MWG.Redirect': 'Termine la simulation avec une redirection HTTP 302. Avec cinq arguments, la cible est MWG.InternalOriginalURL().',
  'MWG.GenerateResponse': 'Termine la simulation avec une réponse HTTP 200 et le texte fourni.',
  'MWG.SetParameter': 'Modifie un paramètre de l’URL active, même si une autre URL est passée en argument.',
  'MWG.SetRaw': 'Conserve le texte exact pour MWG.Raw(). Le simulateur accepte les URL HTTP et HTTPS complètes.',
  'MWG.GetCookie': 'Lit un cookie dans les en-têtes Cookie ou Set-Cookie. Un nom absent renvoie une chaîne vide.',
  'MWG.GetPOSTFormElement': 'Lit un champ texte POST dans le corps de la requête simulée.',
  'MWG.Category': 'En simulation, MWG.Url().Category() renvoie la première catégorie sélectionnée.',
  'MWG.UrlCategories':
    'Catégories de l’URL cible dans l’ordre de sélection. La forme sans argument est un raccourci de Studio.',
  'MWG.Host': 'Nom d’hôte de l’URL, sans le port.',
  'MWG.CommandName': 'Commande de la requête, par exemple GET ou CONNECT.',
  'MWG.AuthenticationMethod': 'Méthode choisie dans Authentication Method. La valeur par défaut est SWPS.',
  'MWG.Username': 'Identifiant de l’utilisateur courant.',
  'MWG.SetUserName': 'Modifie le nom renvoyé par MWG.Username() pour la suite de la simulation.',
  'MWG.SetPropertyValue': 'Crée ou remplace une propriété temporaire de la transaction simulée.',
  'MWG.GetPropertyValue': 'Renvoie la propriété sous forme de MWG.InternalVariant. Utilisez Valid pour tester sa présence.',
  'MWG.UserGroups': 'Renvoie les groupes AD de l’utilisateur pour la transaction en cours.',
  'MWG.GetUserAzureGroups': 'Renvoie les groupes de l’utilisateur dans l’annuaire Azure AD local de l’objet sélectionné.',
  'MWG.SetUserGroups': 'Remplace les groupes de l’utilisateur jusqu’à la fin de la simulation.',
  'MWG.SetUserDefinedVar': 'Crée ou remplace une variable temporaire partagée par les règles de la simulation en cours.',
  'MWG.ConnectionVariablesAdd': 'Crée ou remplace une chaîne pour la connexion simulée. Utilisez ToString pour convertir un vecteur.',
  'MWG.ConnectionVariablesGet': 'Lit une chaîne de la connexion simulée. Une clé absente renvoie une chaîne vide.',
  'MWG.ConnectionVariablesHave': 'Vérifie si la clé existe dans la connexion simulée, même si sa valeur est vide.',
  'MWG.ConnectionVariablesRemove': 'Supprime la clé de la connexion simulée.',
  'MWG.UserDefinedVar': 'Lit une variable temporaire. Testez sa présence avec Valid et convertissez la valeur avec ToBoolean, ToString ou ToNumber.',
  'MWG.ClientIP': 'Adresse IP du client.',
  'MWG.HostName': 'Nom du poste saisi dans Client Hostname.',
  'MWG.ClientSystemInfo': 'Objet JSON saisi dans SCP Client Info. Utilisez JSON.GetAsString(MWG.ClientSystemInfo, "systemname") pour lire le nom du poste.',
  'JSON.GetAsString': 'Lit une clé JSON sous forme de chaîne. En simulation, une clé absente ou nulle renvoie une chaîne vide.',
  'MWG.Request': 'Accès à la requête HTTP.',
  'MWG.Response': 'Accès à la réponse HTTP.',
  'MWG.Headers': 'En-têtes de la requête ou de la réponse.',
  'MWG.Get': 'Lit un en-tête par son nom.',
  'MWG.Block': 'Bloque la transaction avec le motif indiqué.',
  'MWG.Exit': 'Interrompt le déclencheur et les appels en cours. La forme sans argument est locale à Studio.',
  'MWG.Allow': 'Autorise la transaction et arrête le traitement des déclencheurs suivants.',
  'MWG.Path': 'Chemin de l’URL.',
  Trigger: 'Nom du déclencheur courant.',
  RoutineName: 'Renvoie le nom déclaré de la routine en cours. Dans une règle sans en-tête, Studio utilise le nom du fichier sans .mwg.',
  InitialTrigger: 'Déclencheur à l’origine du traitement.',
  Contains: 'Teste la présence d’un élément dans une liste.',
  EndsWith: 'Vérifie le suffixe de la chaîne.',
  StartsWith: 'Vérifie le préfixe de la chaîne.',
  ToString: 'Convertit la valeur en chaîne de caractères.',
  Valid: 'Vérifie si la valeur est valide. En simulation, Valid(nom) renvoie FALSE si la déclaration globale a été ignorée.',
  ToLower: 'Convertit en minuscules.',
  Find: 'Renvoie la position de la première occurrence ou −1.',
  Add: 'Renvoie une copie du vecteur avec un élément supplémentaire.',
  Size: 'Nombre d’éléments de la collection.',
  Get: 'Lit la valeur à un indice ou une clé.',
  Set: 'Renvoie une copie avec la valeur modifiée.',
}
// Types génériques du chapitre « Basic Syntax ».
const builtins = `Math.Pi  NUMBER
Math.E  NUMBER
Math.Random NUMBER,NUMBER NUMBER
Valid T BOOLEAN
ToString VECTOR<T> STRING
ToString MAP<K,T> STRING
Add VECTOR<T>,T VECTOR<T>
Get VECTOR<T>,NUMBER T
Get MAP<K,T>,K T
Set VECTOR<T>,NUMBER,T VECTOR<T>
Set MAP<K,T>,K,T MAP<K,T>
HasKey MAP<K,T>,K BOOLEAN
GetKeys MAP<K,T> VECTOR<K>
Remove MAP<K,T>,K MAP<K,T>
Remove VECTOR<T>,NUMBER VECTOR<T>
RemoveLast VECTOR<T> VECTOR<T>
Size VECTOR<T> NUMBER
Size MAP<K,T> NUMBER
Find VECTOR<T>,T NUMBER
FindCaseInsensitive VECTOR<STRING>,STRING NUMBER
IsSorted VECTOR<T> BOOLEAN
SetSorted VECTOR<T>,BOOLEAN VECTOR<T>
IsEmpty VECTOR<T> BOOLEAN
IsEmpty MAP<K,T> BOOLEAN`

export const types = new Set(['STRING', 'BOOLEAN', 'NUMBER', 'DATAREF', 'VECTOR', 'MAP', 'JSON'])
export const index = new Map()
export const split = (s) => (s ? s.split(/,(?![^<>]*>)/) : [])
const studio = `DEBUG T VOID
RegExJSi.List  RegExJSi.List
MWG.Exit  VOID
MWG.Category MWG.URL MWG.UrlCategory
MWG.UrlCategories  VECTOR<MWG.UrlCategory>
MWG.GetMapByNameExists STRING BOOLEAN
MWG.SmartMatchListByName STRING MWG.SmartMatchList
MWG.SmartMatchListByNameExists STRING BOOLEAN`
export const signatures = [raw, builtins, studio]
  .join('\n')
  .split(/\r?\n/)
  .map((line, i) => {
    const [name, params, result] = line.split(' ')
    const args = split(params)
    if (i < 1010)
      for (const t of [...args, result])
        for (const part of t.split(/[,<>]/)) if (part && part !== 'VOID') types.add(part)
    // Les exemples Skyhigh documentent Category uniquement sur un objet MWG.URL.
    const memberExample = name === 'MWG.Category' ? 'MWG.Url().Category()' : undefined
    const sig = {
      name,
      args,
      result,
      memberExample,
      label:
        (memberExample || name + '(' + args.join(', ') + ')') + (result === 'VOID' ? '' : ' → ' + result),
      builtin: i >= 1010,
    }
    if (!index.has(name)) index.set(name, [])
    index.get(name).push(sig)
    return sig
  })
export function match(sig, actual) {
  if (actual.length !== sig.args.length) return
  const bindings = {}
  for (let i = 0; i < actual.length; i++) {
    if (actual[i] === '?') continue
    const a = actual[i].split(/[<>,]/),
      b = sig.args[i].split(/[<>,]/)
    if (b.length !== a.length && sig.args[i] !== 'T') return
    for (let j = 0; j < b.length; j++) {
      const expected = b[j],
        got = sig.args[i] === 'T' ? actual[i] : a[j]
      if (expected === 'K' || expected === 'T') {
        if (bindings[expected] && bindings[expected] !== got) return
        bindings[expected] = got
      } else if (expected !== got) return
    }
  }
  return sig.result.replace(/\b[KT]\b/g, (x) => bindings[x] || '?')
}
