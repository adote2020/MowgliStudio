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
  'UCE.CustomEgressAvailable': 'Teste la disponibilité du profil dans Simulateur → UCE → IP de sortie.',
  'UCE.ApplyCustomEgress': 'Applique la sortie dédiée disponible. Sinon, Studio conserve la sortie actuelle.',
  'UCE.EnforceCustomEgressIP': 'Utilise une IP dédiée ou, à défaut, une IP partagée. Avec MWG.BlockSetting, bloque en cas d’échec.',
  'UCE.GetOutboundConnectionInfo': 'JSON local pour une destination ou un identifiant. Les réponses configurées sont prioritaires.',
  'UCE.IngressCountry': 'Code pays à deux lettres du point d’entrée UCE.',
  'UCE.LicensedSeats': 'Nombre de licences UCE configuré dans Coaching.',
  'UCE.IsCoachingSessionActive': 'Teste si la durée de la session de coaching indiquée est encore positive.',
  'UCE.StartCoachingSession': 'Démarre ou renouvelle une session de coaching. Durée en secondes, strictement positive.',
  'UCE.GetPrivateApp': 'Application sélectionnée dans Simulateur → UCE ou détectée par domaine. Renvoie NULL en l’absence de correspondance.',
  'UCE.IsPrivateApp': 'Indique si une application privée a été détectée.',
  'UCE.AppGroups': 'Groupes associés à cette application dans le catalogue UCE.',
  'UCE.ContainsProfile': 'Recherche un profil du terminal sans tenir compte de la casse.',
  'UCE.GetCertConfig': 'Identifiant de la configuration TLS du proxy inverse.',
  'UCE.MarkForRBI': 'Marque cet accès pour isolation pendant la transaction simulée.',
  'UCE.ApplyTagID': 'Définit le tag Shadow IT de la transaction simulée.',
  'MWG.MapInList': 'Renvoie la valeur de même indice que la première clé exacte.',
  'MWG.MapMatchInList': 'Renvoie la valeur du premier motif correspondant. Jokers locaux * et ?.',
  'MWG.IsSmartMatchStringValid': 'Vérifie la syntaxe locale des motifs, parenthèses et opérateurs AND, OR, NOT.',
  'MWG.ListLastMatches': 'Renvoie le dernier élément trouvé ou une chaîne vide si la recherche a échoué.',
  'MWG.CacheListMatchInfo': 'Mémorise le résultat par nom de liste et renvoie le booléen reçu.',
  'MWG.StoreListMatchInfo': 'Enregistre les résultats en cache pour la règle indiquée dans le débogueur.',
  'MWG.DayOfMonthIsInRange': 'Jour du mois de 1 à 31, par exemple 1-7,29.',
  'MWG.DayOfWeekIsInRange': 'Dimanche vaut 0 et samedi vaut 6. Utiliser 1-5 pour les jours ouvrés.',
  'MWG.DayOfYearIsInRange': 'Le 1er janvier vaut 0. Le 31 décembre vaut 365 pour une année bissextile.',
  'MWG.GMTTimeIsInRange': 'Plage GMT inclusive. Deux heures seules peuvent traverser minuit.',
  'MWG.RandomNumber': 'Entier aléatoire entre deux bornes incluses. Graine facultative dans l’horloge de simulation.',
  'MWG.ModuloNumber': 'Reste de la division du premier nombre par le second.',
  'MWG.SortJSONArray': 'Tri croissant local. Les objets sont comparés selon leur texte JSON.',
  'StopWatch.Start': 'Démarre ou reprend le chronomètre nommé.',
  'StopWatch.Stop': 'Fige la durée du chronomètre nommé.',
  'StopWatch.Reset': 'Arrête et remet le chronomètre à zéro.',
  'StopWatch.GetMS': 'Millisecondes entières du chronomètre, hors pauses du débogueur.',
  'StopWatch.GetUS': 'Microsecondes entières du chronomètre, hors pauses du débogueur.',
  'MWG.BodyInfected': 'Verdict local du moteur antivirus pour le cycle actif.',
  'MWG.DLPClassificationMatches': 'Correspondances DLP simulées ou recherche littérale dans le texte.',
  'MWG.DLPDictionaryMatches': 'Correspondances DLP simulées ou recherche littérale dans le texte.',
  'RBI.IsInIsolation': 'État de la session isolée dans le simulateur.',
  'MWG.ServerCertDaysExpired': 'Nombre de jours avant expiration du certificat simulé.',
  'MWG.ApplicationRisk': 'Score numérique de l’application, indépendant du niveau choisi dans le simulateur.',
  'MWG.ApplicationRiskType': 'Niveau de risque de l’application · High, Medium, Low ou Unverified.',
  'MWG.ApplicationHasUnverifiedRisc': 'Vrai si le risque de l’application est non vérifié.',
  'MWG.ApplicationServiceGroup': 'Renvoie les identifiants des applications du groupe de services.',
  'MWG.SetApplicationActivity': 'Activité locale ajoutée à l’identifiant avec le séparateur « : ». Le service Cloud reste inchangé.',
  'MWG.URLReputation': 'Score GTI simulé de l’URL courante ou indiquée.',
  'MWG.URLReputationString': 'Libellé de réputation simulé ou niveau de risque de l’URL.',
  'MWG.UrlCategorizedByCloundLookup': 'Vrai si la source de catégorisation sélectionnée est Cloud.',
  'MWG.TIEFileReputation': 'Score de réputation du fichier renseigné dans le simulateur.',
  'MWG.DNSLookupHost': 'Renvoie les adresses IPv4 et IPv6 de la base DNS locale ou un vecteur vide.',
  'MWG.DNSLookupHostReverse': 'Renvoie tous les noms associés à cette adresse IP dans la base locale.',
  'MWG.ResolveHostViaDNS': 'Durée simulée de résolution de l’hôte courant en millisecondes.',
  'MWG.DestinationIP': 'Première adresse de l’hôte courant. Testez sa disponibilité avec Valid().',
  'MWG.OriginalDestinationIP': 'Adresse initiale de la connexion, conservée après une modification de l’URL.',
  'MWG.OutboundIPFromPool': 'Adresse de sortie du proxy à l’indice indiqué, à partir de zéro.',
  'MWG.UrlGeolocation': 'Zone configurée dans la base DNS pour l’URL courante ou indiquée.',
  'DateTime.ToString': 'Formate la date et l’heure de simulation, par exemple yyyy-MM-dd HH:mm:ss.',
  'DateTime.DateToString': 'Formate la date locale, par exemple dd/MM/yyyy.',
  'DateTime.TimeToString': 'Formate l’heure locale, par exemple HH:mm:ss.',
  'DateTime.ToNumber': 'Renvoie le nombre de secondes depuis le 1er janvier 1970 à 00:00 UTC.',
  'DateTime.GetLocalTimezoneOffset': 'Décalage par rapport à UTC en secondes, positif à l’est.',
  'DateTime.DayOfWeek': 'Lundi vaut 1 et dimanche vaut 7.',
  'DateTime.TimeIsInRange': 'Teste une plage UTC au format HH:mm-HH:mm, y compris à cheval sur minuit.',
  'DateTime.IsInRangeISO': 'Teste deux bornes ISO inclusives. Sans fuseau explicite, le décalage du simulateur s’applique.',
  'Encoding.Base64URLEncode': 'Encode en Base64 URL avec les caractères - et _ et conserve le remplissage =.',
  'Encoding.DataRefBase64Decode': 'Décode les octets sans conversion UTF-8. Une entrée invalide donne un DATAREF vide.',
  'Encoding.HexEncode': 'Renvoie les octets en hexadécimal minuscule. Les chaînes sont encodées en UTF-8.',
  'Math.Div': 'Division entière avec troncature vers zéro. Un diviseur nul donne Infinity.',
  'Math.Round': 'Arrondit au plus proche. Les demi-entiers sont arrondis en s’éloignant de zéro.',
  'Math.Sgn': 'Renvoie -1, 0 ou 1 selon le signe du nombre.',
  'Math.Sqrt': 'Une valeur négative produit un avertissement et renvoie NaN.',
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
  'MWG.CloudServiceID': 'Identifiant du service dans Simulateur → Cloud. L’objet MWG.CloudServiceID de Configuration est prioritaire.',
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
  'MWG.AuthenticationMethod': 'Méthode initiale du simulateur (SWPS par défaut) ou dernière valeur de MWG.AuthenticationSetMethod.',
  'MWG.IsAuthenticated': 'En mode automatique, dépend du nom d’utilisateur courant. Le panneau Auth permet de forcer le résultat.',
  'MWG.CycleName': 'Cycle courant · Request, Response ou EmbeddedObject.',
  'MWG.CycleTopName': 'Cycle initial, y compris dans un objet intégré.',
  'Utils.IsInPreRun': 'Lit l’attribut prerun de la routine en cours.',
  'MWG.SetErrorHandler': 'Désigne la routine qui intercepte le prochain Error.Throw de cette transaction.',
  'Error.Throw': 'Interrompt la règle et transmet le code, la catégorie et le message au gestionnaire local.',
  'MWG.SAMLAttributes': 'Attributs fictifs du panneau Auth sous forme de MAP de chaînes.',
  'MWG.SAMLParseAuthnResponse': 'Résultat simulé dans Auth → SAML. Aucune signature SAML n’est vérifiée.',
  'MWG.SetPropertyLongValue': 'Enregistre une propriété numérique partagée pendant la simulation.',
  'MWG.CreateParams': 'Crée une liste de paramètres vide ou contenant une première valeur.',
  'MWG.Add': 'Ajoute un en-tête ou renvoie une nouvelle liste de paramètres selon la signature.',
  'MWG.GetPropertyValueWithConfig': 'Lit une propriété avec les paramètres et la configuration indiqués, puis la transaction en dernier recours.',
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
  'JSON.SubNode': 'Lit un chemin JSON comme user.groups[0] ou /user/groups/0.',
  'JSON.ElementMatching': 'Cherche le premier objet dont la clé correspond à la valeur demandée.',
  'JSON.Set': 'Renvoie une copie avec le champ modifié. Formats numériques acceptés : double, int32, uint32, int64 et uint64.',
  CreateMapStringToString: 'Crée un dictionnaire vide de type MAP<STRING,STRING>.',
  GetRange: 'Extrait les éléments entre les indices de début inclus et de fin exclu.',
  'Net.Get': 'Extrait une partie du vecteur à partir d’un indice et d’un nombre d’éléments.',
  ToWebUrlCategory: 'Utilise les correspondances GTI définies dans les catégories URL simulées.',
  'MWG.Request': 'Accès à la requête HTTP.',
  'MWG.Response': 'Réponse de l’onglet Internet pour Web.Response et ses objets intégrés.',
  'MWG.StatusCode': 'Statut de la réponse HTTP simulée, ou 0 pour la requête.',
  'MWG.BodyExtractedText': 'Texte du corps courant. Extraction simplifiée pour les pages HTML.',
  'MWG.BodySize': 'Taille du corps courant en octets.',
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
  function bind(pattern, actual) {
    if (pattern === 'K' || pattern === 'T') {
      if (bindings[pattern] && bindings[pattern] !== actual) return false
      bindings[pattern] = actual
      return true
    }
    if (pattern === actual) return true
    if (pattern === 'VECTOR<T>' && actual.startsWith('VECTOR<')) return bind('T', actual.slice(7, -1))
    if (pattern === 'MAP<K,T>' && actual.startsWith('MAP<')) {
      const comma = actual.indexOf(',')
      return bind('K', actual.slice(4, comma)) && bind('T', actual.slice(comma + 1, -1))
    }
    return false
  }
  for (let i = 0; i < actual.length; i++) {
    if (actual[i] === '?') continue
    if (!bind(sig.args[i], actual[i])) return
  }
  return sig.result.replace(/\b[KT]\b/g, (x) => bindings[x] || '?')
}
