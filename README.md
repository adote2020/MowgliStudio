# Mowgli Studio

**Français** · [English](README.en.md)

Éditeur Web indépendant, en français et en anglais, pour le langage de politique MOWGLI de Skyhigh SSE. Aucun compte, serveur ou appel au proxy n’est nécessaire.

**[Ouvrir Mowgli Studio en ligne](https://adote2020.github.io/MowgliStudio/)**

Le site enregistre les règles dans le navigateur de chaque utilisateur. Pour passer du fichier local au site ou changer de poste, utilisez **Fichier → Exporter le projet…** depuis l’ancienne version, puis **Fichier → Importer un projet…** dans la nouvelle. Les projets ne se synchronisent pas automatiquement.

## Choisir la langue de l’IDE

Dans **Affichage → Paramètres → Langue**, choisissez **Français** ou **English**. La roue dentée de la barre latérale ouvre aussi les paramètres. Le changement est immédiat. Le français est la langue par défaut. Le navigateur mémorise votre choix séparément du projet, y compris lors d’un import.

Le code, les noms de fichiers, les valeurs des listes et les libellés des catalogues Skyhigh restent inchangés. Les traces déjà produites gardent la langue de leur exécution. Relancez la simulation pour obtenir de nouvelles traces dans la langue choisie.

## Ouvrir et tester

[Télécharger le projet complet au format ZIP](https://github.com/adote2020/MowgliStudio/archive/refs/heads/main.zip), extraire l’archive et ouvrir [dist/index.html](dist/index.html) dans Chrome ou Edge. Le fichier contient l’application, les polices et les références de signatures. Pour le déplacer sur un autre ordinateur, seul ce fichier est nécessaire.

1. Ouvrir **filtrage-web.mwg**. Avec le champ **Nom d’utilisateur** vide, la règle ne prend aucune décision. Saisir `demo@example.org` dans ce champ et cliquer sur **Simuler** pour déclencher `MWG.Allow` sur le domaine de confiance.
2. Dans **Simulateur**, saisir `https://example.org/doc`, puis **Simuler** ou **Ctrl+Entrée**. La règle appelle `MWG.Block`. Cliquer sur une ligne de la console pour retrouver l’instruction. **Variables** affiche les dernières valeurs observées.
3. Essayer `https://example.net/`. La règle ne prend aucune décision. Aucun accès réseau n’est effectué vers les URL saisies.
4. Essayer **telechargements.mwg** avec le déclencheur **Web.Response** et `https://example.net/outils.exe`.
5. **Générer** assemble des conditions et une action à partir d’un formulaire. Vérifier l’aperçu puis créer un fichier ou ajouter la routine à la fin du fichier actif. C’est un générateur déterministe fonctionnant hors ligne.

L’espace de travail est enregistré dans le stockage local du navigateur. Un changement de profil, d’adresse ou d’emplacement du fichier HTML peut rendre ce stockage inaccessible. Avant un transfert, exporter le projet complet.

## Sauvegarder et partager un projet

1. Dans **Fichier → Exporter le projet…**, vérifier le contenu, choisir un nom et cliquer sur **Exporter**. Le navigateur télécharge un seul fichier `.mowgli.json` au format JSON UTF-8 version 1.
2. Sur l’autre poste, ouvrir la dernière version de Mowgli Studio. Choisir **Fichier → Importer un projet…** et sélectionner ce fichier. Consulter le résumé, puis déplier **Voir les fichiers, les Rulesets et les listes** pour consulter les noms.
3. **L’import remplace le projet local en entier.** Pour conserver le projet actuel, cliquer sur **Exporter le projet actuel avant de continuer**. Choisir ensuite **Remplacer le projet**, ou **Annuler** pour ne rien changer.
4. Le projet restauré est enregistré dans le navigateur. Cliquer sur **Simuler** pour lancer le code. L’import ne lance aucune routine.

La sauvegarde comprend tous les fichiers de règles, même fermés ou inachevés, la Root Policy, les Rulesets et leur ordre d’exécution, les listes SSE avec leurs types et valeurs (y compris les paires clé/valeur des MAP), les objets de configuration, le contexte de simulation complet et les valeurs de test JSON. Les onglets ouverts, le fichier actif, le thème, la taille et le retour à la ligne sont aussi restaurés. Les traces de simulation et l’historique d’annulation restent propres à la session.

**Le fichier est en clair.** Avant partage, contrôler le code, les listes, les en-têtes HTTP, les identifiants et les données de test. L’application et les données sont séparées. Pour un destinataire qui n’a pas encore Studio, fournir également `dist/index.html`.

Le format, la version, les identifiants et les types sont contrôlés avant le remplacement. Une erreur de lecture, un projet incompatible ou un échec d’enregistrement laisse le projet actuel intact. Les erreurs de syntaxe MOWGLI restent visibles dans l’éditeur pour permettre la reprise des brouillons.

**Essai rapide.** Importer [filtrage-demo.mowgli.json](exemples/filtrage-demo.mowgli.json) après avoir sauvegardé son projet. Le fichier actif appelle une routine dans un onglet fermé. La simulation autorise `General News` et bloque `Games`. Le projet contient une liste Category, une MAP, une configuration GTI locale et les déclarations de Root Policy.

Pour échanger uniquement une règle, utiliser **Fichier → Exporter le fichier** et **Fichier → Importer un fichier…**. Cette dernière commande ajoute une copie indépendante du fichier `.mwg` au projet existant.

## Éditer

- **Ctrl+Espace** ouvre les suggestions de symboles et de membres. Essayer après `MWG.Url.` ou `MWG.Request.Headers.`. **Tab** accepte une suggestion. Survoler un appel pour découvrir les signatures.
- **F8** valide le fichier actif. Chaque diagnostic indique sa ligne et sa colonne. Cliquer pour y aller.
- **Ctrl+F** recherche dans le fichier. **Ctrl+S** enregistre localement. **Alt+N** crée un fichier.
- Dans **Fichier** ou par clic droit sur un onglet, choisir **Fermer tous les onglets de règles**. Seule la **Root Policy** reste affichée. Les règles et leurs modifications restent accessibles dans l’explorateur.
- Le livre ouvre la référence locale. Les noms `arg1`, `arg2` insérés par la bibliothèque sont à remplacer par vos arguments.
- Dans **Paramètres**, choisir le thème, la taille et le retour à la ligne. Le séparateur de la console est déplaçable.
- Pour lire les noms de règles longs, faites glisser le bord droit de l’explorateur. Le navigateur mémorise la largeur choisie. Un double-clic sur le séparateur rétablit la largeur initiale. Au clavier, placez le focus sur le séparateur avec **Tab**, puis utilisez **←** ou **→** pour ajuster la largeur et **Entrée** pour la réinitialiser.

### Naviguer et rechercher dans le projet

| Action du menu Édition | Raccourci | Résultat |
|---|---|---|
| Aller à la définition | **F12** ou **Ctrl+clic** | Ouvre la déclaration, même dans un onglet fermé. |
| Trouver toutes les références | **Maj+F12** | Regroupe les déclarations et les utilisations par fichier. Cliquer sur un résultat pour sélectionner le passage. |
| Position précédente | **Alt+←** | Revient à la position précédant le saut. |
| Rechercher dans le projet | **Ctrl+Maj+F** ou la loupe | Recherche du texte dans toutes les règles et la Root Policy, commentaires compris. Les options permettent de respecter la casse et de chercher un mot entier. |

Par exemple, placer le curseur sur le nom dans `CALL "Telechargements"`, puis appuyer sur **F12**. Sur la déclaration de la routine, **Maj+F12** retrouve les appels et les `INCLUDE` associés. Les références tiennent compte de la portée des variables locales, globales et partagées dans un Ruleset.

Sur un ID de liste, un nom passé à une fonction de liste ou un objet de configuration, **F12** ouvre la fiche correspondante. Sur une fonction, il ouvre la référence MOWGLI. Sur la clé de `MWG.UserDefinedVar` ou `MWG.ConnectionVariablesGet`, il retrouve les écritures. En présence de plusieurs définitions, choisir dans le panneau des références. Les noms calculés uniquement à l’exécution nécessitent une recherche textuelle.

**Error Lens** affiche les erreurs en rouge et les avertissements en orange en fin de ligne. Survoler le message pour lire tous les diagnostics de la ligne. Désactiver **Paramètres → Error Lens** conserve les soulignements et l’onglet **Problèmes**. Ce réglage accompagne le projet exporté.

### Formater le code

**Édition → Formater le document** (**Maj+Alt+F**) aligne les blocs du fichier actif ou de la Root Policy. Studio ajuste les espaces et les sauts de ligne tout en préservant les chaînes, les commentaires et l’ordre des instructions. Si une chaîne ou un bloc reste ouvert, terminer la saisie avant de relancer le formatage.

Dans **Paramètres**, choisir une indentation de **2, 4 ou 8 espaces**. L’option **Formater à l’enregistrement** applique le formatage avec **Ctrl+S** ou **Fichier → Enregistrer**. Elle est désactivée par défaut. La sauvegarde en arrière-plan laisse la saisie intacte. **Ctrl+Z** annule le formatage en une seule fois.

### Documenter des routines

Placer le curseur dans une routine et appuyer sur **Maj+Alt+D**, ou faire un clic droit sur une règle dans l’explorateur et choisir **Documenter la routine**. Pour traiter toutes les déclarations du fichier actif, choisir **Édition → Documenter toutes les routines du fichier**.

Studio insère des commentaires entre `// @routine` et `// @endroutine`. Compléter la ligne **Description** avec l’intention de la règle. Relancer la commande après une modification pour actualiser les attributs, les variables partagées, les listes, les configurations, les `CALL`, les `INCLUDE` et les actions possibles. Les notes personnelles en commentaires `//` et la description sont conservées. Les balises générées décrivent les dépendances directes détectées dans le code. Elles ne prédisent pas la branche exécutée.

### Suivre les tâches du projet

Ouvrir **Affichage → TODO Tree** ou l’icône de liste dans la barre latérale. Studio regroupe par fichier les marqueurs **TODO**, **FIXME**, **BUG**, **HACK** et **NOTE** des commentaires `//` ou `#`, y compris dans les règles fermées et la Root Policy.

```mowgli
// TODO Vérifier les groupes du service Finance
STRING host = MWG.Url.Host  # FIXME Traiter les domaines internes
```

Filtrer par texte ou par nom de fichier, choisir un marqueur puis cliquer sur une tâche pour atteindre sa ligne. Cliquer à nouveau sur le même marqueur pour enlever le filtre. La liste s’actualise pendant la saisie.

## Listes SSE

Dans l’explorateur, utiliser **Listes SSE → +**. Le bouton de la barre latérale et le menu **Affichage → Listes SSE** ouvrent le même gestionnaire. Saisir un nom et choisir un type. Pour **Category** ou **MediaType**, cocher les entrées du catalogue. Pour une **MAP**, ajouter des paires clé-valeur avec des clés uniques et non vides. Pour les autres types, entrer une valeur par ligne. Cliquer sur **Enregistrer**.

L’ID commence par `list_`. Seuls les caractères A à Z, a à z, les chiffres et les underscores du nom sont conservés, sans changement de casse. Par exemple, « Allow User : Facebook_Application Domains » donne `list_AllowUserFacebook_ApplicationDomains`. Les espaces et les caractères spéciaux sont supprimés. Deux listes de types différents ne peuvent pas partager un ID.

À l’ouverture ou à l’import d’un ancien projet, les anciens ID restent lisibles comme alias dans les règles et les appels ByID. En cas de conflit, les ID d’origine sont conservés pour éviter de confondre deux listes. Renommer ou supprimer une liste ne réécrit pas le code.

Après enregistrement, cliquer sur un exemple du panneau **Insérer dans le code** ou utiliser **Ctrl+Espace** dans l’éditeur. Pour essayer les trois modes d’accès, créer une liste STRING appelée « Sites autorisés », avec `www.skyhighsecurity.com` comme première valeur.

```text
ROUTINE ExempleListes ON (Web.Request) {
    VECTOR<STRING> sites = list_Sitesautoriss
    IF MWG.StringListByNameExists("Sites autorisés") THEN {
        VECTOR<STRING> copie = MWG.StringListByName("Sites autorisés")
        DEBUG(Contains(copie, MWG.Url.Host))
    }
}
```

Le nom exact sert aux recherches par nom. Le test d’existence renvoie FALSE pour un nom absent ou une liste de type différent. La lecture avec un type incompatible produit un diagnostic pour les noms littéraux ou une erreur pendant la simulation pour les noms calculés. Les listes locales ont priorité sur les valeurs JSON de test. Une MAP se lit avec `MWG.GetMapByName("Rôles proxy")`, puis `Get(dico, "IT")` ou `HasKey(dico, "IT")`.

| Type de liste | Type du code | Lecture par nom |
|---|---|---|
| STRING | `VECTOR<STRING>` | `MWG.StringListByName` |
| NUMBER | `VECTOR<NUMBER>` | `MWG.NumberListByName` |
| IP | `VECTOR<Net.IP>` | `MWG.IPListByName` |
| IPRANGE | `VECTOR<Net.IPRange>` | `MWG.IPRangeListByName` |
| MAP | `MAP<STRING,STRING>` | `MWG.GetMapByName` |
| REGEX | `RegExJSi.List` | `MWG.RegexListByName` |
| SMARTMATCH | `MWG.SmartMatchList` | `MWG.SmartMatchListByName` (Studio) |
| Category | `VECTOR<MWG.UrlCategory>` | `MWG.WebUrlCategoryListByName` |
| MediaType | `VECTOR<MediaType>` | `MWG.MediaTypeListByName` |
| CA | `MWG.CertificateAuthorityList` | `MWG.CAListByName` |
| HostAndCertificate | `VECTOR<MWG.HostAndCertificate>` | `MWG.HostAndCertificateListByName` |

Ajouter `Exists` à ces fonctions pour tester l’existence. Les appels `MWG.GetMapByNameExists`, `MWG.SmartMatchListByName` et `MWG.SmartMatchListByNameExists` sont des extensions locales. L’ID direct fonctionne pour toutes les listes. Les fonctions `ByID` documentées pour STRING, IP, IPRANGE et REGEX sont également disponibles.

La simulation utilise IP et CIDR IPv4/IPv6, les intervalles début-fin, la comparaison REGEX sur chaîne entière via RE2JS et une approximation SMARTMATCH avec le joker `*`. Les certificats, catégories et types de média sont des valeurs de test textuelles. Studio ne vérifie pas les certificats et ne consulte pas le catalogue GTI. Les listes sont partagées entre les fichiers et stockées dans le navigateur. Elles ne sont ni synchronisées avec le tenant ni incluses dans l’export du fichier de code.

### Sélectionner des catégories URL

Le type **Category** propose les 105 catégories des 13 groupes du catalogue Skyhigh SSE fourni avec Studio. Le catalogue fonctionne hors ligne. Cliquer sur le nom d’un groupe pour le déplier ou cocher sa case pour choisir toutes ses catégories. Un tiret indique une sélection partielle.

La recherche filtre les groupes et leurs catégories. **Tous les résultats** agit uniquement sur les catégories visibles. Le panneau **Sélection** affiche toujours les choix de tous les groupes. Cliquer sur une entrée pour la retirer, puis sur **Enregistrer** pour valider la liste. Seuls les libellés des catégories sont transmis à MOWGLI.

L’import CSV attend les libellés exacts du catalogue, un par ligne. Il signale les doublons et les catégories inconnues avant toute modification. Les anciens projets conservent leurs valeurs **Hors catalogue** tant que vous ne les retirez pas. Pour transférer ces valeurs historiques, utiliser l’export du projet complet.

### Sélectionner des types de média

Le type **MediaType** propose un catalogue hors ligne de **824 entrées réparties en 10 groupes**. Cocher un groupe entier ou cliquer sur son nom pour choisir des types MIME un par un. La recherche porte sur les groupes et les libellés MIME. **Tous les résultats** ne coche que les entrées correspondant au filtre. Le panneau **Sélection** récapitule tous les choix et permet de retirer une entrée avant d’enregistrer.

Les 824 cases correspondent à 775 libellés distincts. Par exemple, `video/webm` peut être coché séparément dans **Audio**, **Streaming media** et **Video**. Chaque case cochée ajoute une valeur au vecteur MOWGLI, sans le nom du groupe. Une liste nommée « Fichiers » est accessible par `list_Fichiers` ou par son nom.

```text
VECTOR<MediaType> types = MWG.MediaTypeListByName("Fichiers")
IF Contains(types, MediaType.FromHeader()) THEN MWG.Block("Type bloqué")
```

Le CSV attend un libellé MIME exact par ligne. Il accepte les répétitions dans la limite du nombre d’entrées du catalogue. Comme le CSV ne précise pas les groupes, l’import attribue les cases dans l’ordre du catalogue. Pour conserver le choix exact des groupes, exporter le projet complet. Les anciennes valeurs **Hors catalogue** restent disponibles tant qu’elles ne sont pas retirées.

### Importer et exporter un CSV

Chaque CSV contient les données d’une liste. Les exemples [Domaines.csv](exemples/Domaines.csv) et [Services.csv](exemples/Services.csv) illustrent les deux formats.

1. Dans **Listes SSE**, ouvrir la liste cible ou choisir **Nouvelle liste**. Cliquer sur **Importer CSV** et sélectionner un fichier UTF-8.
2. Vérifier l’aperçu, le séparateur et la case des en-têtes. Sur une nouvelle liste, le nom du fichier est proposé si le nom est vide. Choisir le type voulu. Une ligne d’en-tête `Clé;Valeur` ou `Key,Value` permet de reconnaître une MAP.
3. Pour une liste déjà remplie, choisir **Ajouter les lignes** ou **Remplacer le contenu**. Une clé MAP vide ou en double bloque l’opération et le message indique la ligne concernée. Les lignes vides sont ignorées.
4. Cliquer sur **Appliquer au brouillon**, vérifier le résultat puis **Enregistrer**. Avant cet enregistrement, **Annuler** restaure le contenu initial.

**Exporter CSV** télécharge les valeurs affichées sous le nom `ID_de_la_liste.csv`, y compris les modifications valides du brouillon. Le fichier est encodé en UTF-8 avec BOM et utilise le point-virgule. Les listes simples comportent une colonne `Valeur` et les MAP deux colonnes `Clé` et `Valeur`. Le type MOWGLI et le nom de la liste ne sont pas inclus dans les colonnes.

À l’import, le point-virgule, la virgule et la tabulation sont acceptés, avec ou sans en-tête. Les champs qui contiennent le séparateur ou un guillemet sont entourés de guillemets doubles. Un guillemet dans une cellule se note `""`. Une valeur de MAP peut être vide ou contenir des retours à la ligne. Les listes simples conservent une entrée par ligne.

## Configuration des moteurs Skyhigh

Ouvrir **Configuration** dans l’explorateur ou dans **Affichage**. Studio fournit 32 modèles typés et 14 objets issus de noms de ressources cités dans les [fonctions](https://success.skyhighsecurity.com/docs/clone-function-references-v2) et [procédures Skyhigh](https://success.skyhighsecurity.com/docs/procedures-reference). Ces exemples ne constituent pas un inventaire de votre tenant. Les modèles reprennent les types du catalogue sous forme d’alias locaux. Par exemple, le type générique `MWG.InternalSetting` dispose d’un objet homonyme dans Studio.

1. Choisir **Nouvel objet**, saisir un identifiant comme `MWG.MonGTI`, sélectionner `MWG.UrlCategorizationSetting` et enregistrer. Studio ajoute le préfixe `MWG.` si nécessaire et remplace les espaces par des underscores.
2. Cliquer sur **Objet** ou **Appel** pour insérer du code à la position du curseur. Les signatures compatibles indiquent les appels dont le premier argument accepte le type choisi. Remplacer les arguments supplémentaires `arg2`, `arg3`, etc. par les valeurs voulues.
3. Réutiliser l’objet directement dans les règles et Root Policy. Les objets sont en lecture seule dans le code. Leur type est vérifié lors de la validation. Le renommage et la suppression ne réécrivent pas les fichiers. Le bouton de restauration rétablit uniquement les modèles absents.

Pour simuler `MWG.CloudServiceID()`, choisir **Nouvel objet** puis le type `MWG.ApplicationType`. Conserver l’identifiant proposé `MWG.CloudServiceID`, saisir **Valeur STRING** (par exemple `00123`, sans guillemets) et enregistrer. Les deux écritures `ToString(MWG.CloudServiceID)` et `ToString(MWG.CloudServiceID())` renvoient `"00123"` avec les zéros initiaux. Pour comparer le service à une autre application, créer un deuxième objet du même type sous un autre nom, par exemple `MWG.DemoApp`. Chaque objet conserve sa propre valeur dans le projet exporté.

```mowgli
VECTOR<MWG.UrlCategory> autorisees = MWG.WebUrlCategoryListByName("Category Whitelist")
VECTOR<MWG.UrlCategory> actuelles = MWG.UrlCategories(MWG.MonGTI)
IF Overlaps(autorisees, actuelles) THEN MWG.Allow("Catégorie autorisée")
```

[Exemple importable](exemples/categories-configuration.mwg) avec le modèle générique déjà disponible. Créer une liste **Category Whitelist** de type **Category** avec `General News` puis cocher `Games` et `General News` dans **Catégories URL simulées**. Une seule catégorie commune suffit pour que `Overlaps` renvoie TRUE. Un objet typé peut aussi être référencé à l’initialisation par son nom entre crochets, par exemple `MWG.UrlCategorizationSetting gti = ["DefaultCategorization"]`.

### Compatibilité des anciens projets

Le simulateur conserve les valeurs de test JSON déjà enregistrées dans le projet. Si un résultat a été défini pour un moteur de catégorisation, il reste prioritaire sur les catégories sélectionnées pour ce moteur. La console signale les valeurs utilisées et les anciens brouillons JSON invalides, qui sont ignorés. Pour repartir des réglages par défaut, utilisez **Réinitialiser le contexte**. Cette action réinitialise tous les paramètres de simulation.

Les activations prises en charge, comme `MWG.EnableContentInspection(MWG.EnableContentInspectionSetting)`, sont consignées dans la trace. Studio ne déchiffre aucun trafic et n’exécute ni antivirus, ni DLP, ni interrogation GTI. Configurer les résultats fictifs sous **Simulateur → Moteurs**. Une analyse sans résultat de test disponible reste indéterminée. La simulation de `MWG.LAST_USED_config` reprend le dernier objet utilisé au cours de cette exécution.

Les déclarations de configuration sont conservées dans le navigateur. Les exports de code contiennent leurs références uniquement. Vérifier les noms et la disponibilité des objets sur SSE avant tout déploiement. Ne pas enregistrer de secrets ni de clés privées dans Studio.

### Simuler les groupes Azure AD

Dans **Configuration**, recherchez `azure` et ouvrez **AzureDirLookupSetting**. L’annuaire JSON contient cinq comptes fictifs. Chaque clé est un nom d’utilisateur et chaque valeur est un tableau de chaînes. Cliquez sur **Ajouter un utilisateur**, remplacez le nom sélectionné, renseignez ses groupes entre les crochets et cliquez sur **Enregistrer**. Vous pouvez aussi remplacer le JSON entier.

```json
{
  "thierry": ["Employés", "IT", "Accès VPN"],
  "lea": ["Finance"],
  "invité": []
}
```

```mowgli
VECTOR<STRING> vect = MWG.GetUserAzureGroups(MWG.AzureDirLookupSetting, "thierry")
DEBUG(vect)
IF Contains(vect, "Accès VPN") THEN {
    MWG.Allow("Accès VPN autorisé")
}
```

La recherche ignore la casse du nom. Un compte inconnu renvoie `[]` avec un avertissement. Un compte enregistré sans groupe renvoie `[]` sans avertissement. Pour tester le compte du simulateur, remplacez `"thierry"` par `MWG.Username()`. La lecture conserve les groupes de la transaction. Utilisez `MWG.SetUserGroups(vect)` pour les remplacer explicitement.

Chaque objet de type `MWG.AzureDirLookupSetting` dispose de son propre annuaire. Les données restent dans le navigateur et figurent dans les exports de projet. Utilisez des données fictives. Le simulateur ne contacte pas Microsoft Graph.

## Parcours visuel des règles

Lancez une simulation et ouvrez **Parcours** dans le panneau du bas, ou choisissez **Affichage → Parcours**. Vous pouvez aussi lancer la simulation depuis cet onglet. Le schéma se lit de gauche à droite. Les numéros indiquent l’ordre des passages. Un même appel répété dans une boucle possède une carte par passage.

- Les liens **CALL** en bleu indiquent les appels immédiats. Les liens **INCLUDE** en violet mènent aux règles enfants évaluées à la fin de la routine parente.
- Une carte grisée signale une règle désactivée ou un déclencheur incompatible. Une branche jamais atteinte reste absente. La carte qui arrête la simulation indique la décision ou l’erreur et sa ligne.
- Cliquez sur une carte pour ouvrir la règle, ou sur **CALL** ou **INCLUDE** pour retrouver l’instruction dans le parent. L’icône de débogage ouvre les variables à l’étape enregistrée.
- Les flèches et le bouton de lecture parcourent la trace sans exécuter le code à nouveau. Pour avancer réellement dans le programme, utilisez **F10** et **F5**. En pause, seuls les passages déjà atteints apparaissent.
- Agrandissez le panneau en tirant son bord supérieur. Utilisez le zoom et **Ajuster le schéma** pour les grands projets. Le schéma conserve les 1 000 premiers passages et indique le nombre de passages omis.

**Essai guidé.** Sauvegardez votre projet avant d’importer [parcours.mowgli.json](exemples/parcours.mowgli.json). Simulez le Ruleset **Filtrage Web** avec `Web.Request`. Vous verrez six passages sur trois niveaux. Remplacez ensuite l’URL par `https://blocked.example.org/` et relancez le Ruleset. La règle **Domaine** bloque la requête avant **Decision**.

## Débogage et sortie console

Cliquez dans la marge à gauche d’un numéro de ligne ou appuyez sur **F9** sur la ligne courante. Un point rouge apparaît. Cliquez sur **Simuler** pour suspendre l’exécution **avant** l’instruction marquée. Les commentaires, les lignes vides et les branches ignorées ne provoquent aucun arrêt.

| Commande | Effet |
| --- | --- |
| **F10** · Pas à pas | Démarre à la première instruction ou exécute l’instruction surlignée, puis s’arrête à la suivante. |
| **F5** · Continuer | Reprend jusqu’au prochain point d’arrêt ou à la fin de la simulation. |
| **Maj+F5** · Arrêter | Met fin à la simulation en pause. |
| **F9** | Ajoute ou retire le point d’arrêt de la ligne du curseur. |
| **Maj+F9** | Crée ou modifie un point d’arrêt conditionnel sur cette ligne. |

### Débogage avancé

Dans **Paramètres → Débogage avancé**, activez ou désactivez les trois outils ensemble ou séparément. Ils sont activés par défaut. Les points simples et le pas à pas restent disponibles dans tous les cas.

- **Watch** — Cliquez sur l’œil dans **Variables** ou **Débogage**, ou saisissez dans **Watch** un nom comme `compteur`, `MWG.UserDefinedVar("autoriser")` ou `MWG.ConnectionVariablesGet("groupes")`. Le tableau suit l’étape sélectionnée, indique les variables hors portée et affiche la valeur précédente lors d’un changement. La sélection est conservée dans ce navigateur et exclue des fichiers de projet.
- **Valeurs en ligne** — Pendant une pause ou à la lecture de l’historique dans **Débogage** ou **Watch**, l’éditeur annote les variables à côté du code. Survolez une annotation abrégée pour lire son contenu. Les annotations ne modifient pas le fichier.
- **Points d’arrêt conditionnels** — Faites un clic droit dans la marge des points d’arrêt ou appuyez sur **Maj+F9**. Saisissez une expression MOWGLI booléenne, sans `IF` ni `THEN`. Un losange indique le point. Si vous désactivez l’option, les losanges deviennent creux et la simulation les ignore. Enregistrez une condition vide pour revenir à un point simple.

Pour essayer, placez le point conditionnel `compteur == 2` sur la ligne de l’addition et ajoutez `compteur` à **Watch**.

```text
NUMBER compteur = 0
LOOP 5 {
    compteur = compteur + 1
    DEBUG(compteur)
}
```

**Simuler** s’arrête avant la troisième addition. **F10** exécute l’addition et Watch montre le passage de 2 à 3. **F5** termine la boucle. Une condition ne peut appeler ni procédure ni `Math.Random`. Si son évaluation échoue, la console signale le problème et la simulation se poursuit.

Dans **Débogage**, vérifiez le fichier, la pile des routines et les variables visibles. Par exemple, placez un point sur `STRING host` dans la règle ci-dessous. Appuyez sur **F10** pour voir la valeur de `host`. Le pas à pas suit la Root Policy, les règles du Ruleset, les appels `CALL` et les enfants `INCLUDE` au moment de leur exécution. Une boucle peut repasser plusieurs fois par le même point.

Pendant une pause, vous pouvez parcourir l’historique et modifier les points d’arrêt. La reprise se fait toujours depuis la pause réelle. Modifier le code ou les données de simulation nécessite une nouvelle exécution. Les points sont mémorisés dans le navigateur et restent en dehors des exports. **Édition → Supprimer tous les points d’arrêt** les efface dans tous les fichiers.

Après **Simuler**, cliquer sur une condition dans la console ou ouvrir **Débogage**. La ligne concernée est surlignée dans l’éditeur. Les flèches et le curseur permettent de parcourir les états enregistrés, sans relancer les appels. Une condition fausse fait passer au bloc ELSE s’il existe. La mention « Non évalué » indique qu’un AND ou un OR avait déjà son résultat. En cas d’erreur d’exécution, la dernière étape conserve les variables disponibles au point d’arrêt.

La procédure locale `DEBUG(valeur)` accepte une variable ou une expression et affiche le résultat avec la conversion du simulateur `ToString`. Elle ne renvoie aucune valeur. Les chaînes vides sont représentées par `""`. Le code suivant affiche successivement le domaine et un booléen.

```text
ROUTINE Diagnostic ON (Web.Request) {
    STRING host = MWG.Url.Host
    DEBUG(host)
    DEBUG(host == "example.org")
}
```

**Retirer DEBUG avant déploiement.** Cette extension de Studio reste dans le fichier exporté. Les sorties de débogage peuvent contenir des données sensibles. Utiliser des données fictives.

Les traces longues sont bornées à 1 000 étapes ou 40 000 valeurs. L’état en pause et l’état final restent accessibles. La console signale les messages omis au-delà de 500 entrées. L’inspecteur abrège les valeurs dépassant 2 000 caractères.

## Root Policy

Ouvrir **Root Policy** en haut de l’explorateur ou dans **Affichage**. Cet onglet contient les déclarations partagées par tous les fichiers. Il peut rester vide. Les déclarations sont enregistrées automatiquement dans le projet du navigateur, même si on ferme l’onglet. **Fichier → Exporter le fichier** permet de les sauvegarder séparément dans `Root Policy.mwg`.

Pour essayer le partage entre deux fichiers, copier le contenu de [declarations.mwg](exemples/root-policy/declarations.mwg) dans **Root Policy**.

```mowgli
NUMBER compteur = 0
VECTOR<STRING> sites
```

Importer [audit.mwg](exemples/root-policy/audit.mwg) puis [test.mwg](exemples/root-policy/test.mwg) avec **Fichier → Importer un fichier…**. Simuler **test.mwg**. La routine Audit incrémente le compteur et ajoute le domaine à chaque appel. Après les deux appels, la console affiche `2` et le vecteur contenant deux fois le domaine. Relancer la simulation pour vérifier que le compteur repart de zéro.

- Les déclarations sont évaluées dans l’ordre, une fois par cycle, avant le code du fichier actif. Elles peuvent utiliser le contexte HTTP, les listes SSE et les variables déclarées plus haut. **Simuler** dans l’onglet Root Policy permet de vérifier uniquement l’initialisation.
- Une règle lit et modifie une globale directement par son nom. Gardez les décisions de filtrage, les affectations et les routines dans les fichiers de règles.
- Pour partir d’une liste existante, choisir **Insérer une liste** puis **Déclaration**. Par exemple, `VECTOR<STRING> sites = list_DomaineBlacklist` initialise une copie de la liste. Une routine peut ensuite écrire `sites = Add(sites, MWG.Url.Host)`. Pour une MAP, utiliser par exemple `MAP<STRING,STRING> roles = MWG.GetMapByName("Rôles proxy")` puis `roles = Set(roles, "IT", "autorisé")`. Les changements de la simulation ne modifient pas les listes SSE enregistrées.
- La complétion signale les variables de Root Policy. Les panneaux **Variables** et **Débogage** les identifient par la mention **Globale**. Un clic sur une erreur d’initialisation ouvre la ligne concernée dans Root Policy.

### Initialiser les variables temporaires

Vous pouvez appeler directement `MWG.SetUserDefinedVar`, `MWG.ConnectionVariablesAdd`, `MWG.SetPropertyValue`, `MWG.SetPropertyLongValue` et `MWG.SetUserDefinedInitDone` dans **Root Policy**. Le bloc `IF … THEN` est facultatif. Seules les écritures des branches exécutées prennent effet.

```mowgli
MWG.SetUserDefinedVar("demo.doAllow", FALSE)
MWG.SetUserDefinedVar("demo.allowBy", "")
MWG.ConnectionVariablesAdd("mode", "standard")
```

Les règles peuvent ensuite lire `MWG.UserDefinedVar("demo.doAllow").ToBoolean` et `MWG.ConnectionVariablesGet("mode")`. Les clés sont proposées en autocomplétion. Chaque nouvelle simulation réinitialise ces deux mémoires indépendantes.

### Déclarations globales conditionnelles

Dans **Root Policy**, utilisez `IF`, `ELSE IF` et `ELSE` pour déclarer des variables ou des listes. Les conditions peuvent être imbriquées. Le simulateur évalue uniquement les déclarations de la branche retenue. Il ne copie donc aucune liste de la branche ignorée. Deux branches exclusives peuvent déclarer le même nom avec le même type.

```mowgli
MWG.URL currentURL = MWG.Url()
IF MWG.Host(currentURL) == "www.google.com" THEN {
    STRING protocol = "https"
    STRING double_separator = "//"
}
```

Dans une règle, vérifiez la présence de la variable avec `Valid` avant de l’utiliser. L’éditeur connaît son type même si elle est absente de la simulation en cours.

```mowgli
IF Valid(protocol) THEN {
    DEBUG(protocol + ":" + double_separator)
}
```

Avec `https://www.google.com`, la console affiche `https://`. Avec `https://example.org`, les deux chaînes sont absentes du panneau **Variables**. Pour comparer l’URL complète, utilisez `currentURL.ToString == "https://www.google.com/"` car le simulateur ajoute la barre oblique finale à un domaine sans chemin.

## Attributs de routine

Les attributs facultatifs se placent entre les déclencheurs et l’accolade. L’éditeur propose les noms disponibles entre crochets avec **Ctrl+Espace**.

```mowgli
ROUTINE verif_category ON (Web.Request, Web.Response, EmbeddedObject) [enabled="true", displayName="verif category", prerun="false"] {
    DEBUG("bonjour")
}
```

`enabled` et `prerun` acceptent les valeurs `"true"` et `"false"`. Le nom affiché `displayName` apparaît au survol dans le plan. Pour appeler cette routine, utilisez `CALL "verif_category"`. Le simulateur applique `enabled`. `Utils.IsInPreRun()` lit `prerun` sur la routine active, avec `false` par défaut. Ce réglage ne change pas l’ordre des règles.

### Activer une règle et choisir ses déclencheurs

La case devant le nom de la règle dans l’explorateur met à jour `enabled="true"` ou `enabled="false"` dans son en-tête. Une routine sans attribut est active par défaut. Une routine désactivée est ignorée, y compris via `CALL` ou `INCLUDE`. Ses enfants ne sont donc pas parcourus depuis cette routine.

Faites un clic droit sur le nom pour cocher **Web.Request**, **Web.Response** et **EmbeddedObject**. L’en-tête change immédiatement. **ON ANY** rétablit tous les déclencheurs, y compris `Error`. Une liste vide `ON ()` réserve la routine aux appels explicites. Une modification dans le code actualise également les cases.

Pour du code sans en-tête, la première modification d’un critère crée une routine autour du code existant. Si plusieurs routines sont regroupées sur une seule ligne dans l’explorateur, la case agit sur l’ensemble et le menu permet de choisir la routine dont on modifie les déclencheurs.

### Créer et simuler un Ruleset

1. Dans l’explorateur, cliquez sur **+** à côté de **Rulesets**. Donnez un nom au groupe et choisissez **Enabled** et ses déclencheurs.
2. Cliquez sur **Créer un Ruleset** sans cocher de fichier pour créer un groupe vide. Vous pouvez aussi cocher des règles existantes dans **Règles du projet** et utiliser les flèches pour régler l’ordre.
3. Dans un groupe vide, cliquez sur **Créer une règle…** pour ajouter sa première règle. Le crayon permet d’ajouter ou de retirer des règles existantes, y compris la dernière.
4. Lancez le groupe avec son bouton **▶**. Ce bouton est désactivé tant que le groupe est vide. Ouvrir un membre donne aussi accès à **Simuler le Ruleset** et à **Ctrl+Entrée**.

**Standalone Rule** affiche les règles racines qui n’appartiennent à aucun Ruleset. Dès qu’une règle rejoint un groupe, elle s’affiche dans celui-ci avec ses enfants. Un même fichier peut être référencé par plusieurs groupes. Retirer la règle de son dernier groupe ou supprimer ce groupe la fait réapparaître dans **Standalone Rule** sans supprimer son code.

Le simulateur vérifie d’abord les critères du groupe, puis ceux des règles. Il initialise la Root Policy une fois par cycle et partage la transaction entre les membres. Il exécute chaque règle de haut en bas, enfants compris, avant de passer à la suivante. Une décision terminale, un arrêt ou une erreur interrompt le parcours. Si une règle membre devient enfant, elle ne s’exécute plus séparément à la racine. Le groupe conserve sa place pour le cas où elle redeviendrait une racine.

Le nom, les critères et l’ordre des Rulesets sont enregistrés dans le navigateur et dans l’export du projet complet. L’export d’un fichier `.mwg` conserve les critères de sa routine.

### Réutiliser une variable dans les règles suivantes

Ouvrez les fichiers depuis le même Ruleset pour que l’éditeur tienne compte de leur ordre. Les déclarations au premier niveau d’une règle ou directement dans le corps de sa routine sont visibles dans les règles suivantes, y compris les enfants exécutés par `INCLUDE`. Les valeurs sont modifiables sans redéclaration. L’autocomplétion et le survol indiquent le fichier d’origine. Les panneaux **Variables** et **Débogage** distinguent les variables **Ruleset** des globales de **Root Policy**.

Par exemple, déclarez `VECTOR<STRING> blacklist = "example.org"` dans **Root Policy**. Placez ensuite ces deux règles dans le même Ruleset, dans cet ordre.

```mowgli
// Init.mwg
ROUTINE Init ON ANY {
    MWG.URL currentURL = MWG.Url()
}
```

```mowgli
// Filtering_By_domain.mwg
ROUTINE Filtering_By_domain ON ANY {
    IF ContainsCaseInsensitive(blacklist, MWG.Host(currentURL)) THEN {
        MWG.Block("Site interdit !")
    } ELSE {
        MWG.Allow("Site autorisé !")
    }
}
```

Avec `https://example.org/`, la deuxième règle bloque la requête. Si la première règle est ignorée ou s’arrête avant la déclaration, la lecture de `currentURL` signale une variable non initialisée. Les variables déclarées dans un bloc conditionnel ou une boucle restent locales. Chaque simulation repart de zéro.

Dans **Standalone Rule**, les déclarations des autres règles du groupe ne sont pas disponibles. Pour utiliser une variable dans tous les Rulesets et lors des tests individuels, déclarez-la dans **Root Policy**.

### Créer une règle autonome

Faites un clic droit sur le dossier **Standalone Rule** et choisissez **Créer une règle…**. Saisissez le nom, ajustez les déclencheurs et cliquez sur **Créer la règle**. Studio ouvre le fichier et l’ajoute à la fin du dossier, même si vous travailliez dans un Ruleset.

### Créer une règle directement dans un Ruleset

1. Faites un clic droit sur le **nom du Ruleset** dans l’explorateur et choisissez **Créer une règle…**.
2. Saisissez un nom, par exemple `Contrôle vidéo`. L’aperçu affiche le fichier `Controle_video.mwg` et le code de sa routine. La règle est active par défaut et reprend les déclencheurs du groupe. Vous pouvez ajuster **Enabled**, **Web.Request**, **Web.Response** et **EmbeddedObject** avant de valider.
3. Cliquez sur **Créer la règle**. Studio ouvre le fichier et l’ajoute en dernière position dans ce Ruleset. Faites ensuite glisser la règle dans l’explorateur pour modifier son ordre d’exécution.

La nouvelle règle est une racine du groupe. Sa création n’ajoute aucun `INCLUDE` aux autres routines. Pour créer un enfant, faites un clic droit sur le nom d’une règle et choisissez **Créer une règle enfant…**.

## Appeler une routine du projet

Importer `exemples/appel-telechargements.mwg` ou écrire ce fragment dans un nouveau fichier du projet contenant `telechargements.mwg`.

```mowgli
CALL "Telechargements"
MWG.Allow("Site autorisé")
```

Avec **Web.Request**, essayer `https://example.org/setup.exe` puis `https://example.org/document.pdf`. Le premier essai s’arrête dans la routine avec « Extension interdite ». Dans le second, la console affiche « Retour de Telechargements » et la ligne suivante autorise le site. Cliquer sur une étape pour ouvrir le fichier correspondant dans le débogueur.

- Après `CALL "`, la complétion propose le nom exact des routines déclarées à la racine des fichiers du projet, même si leurs onglets sont fermés. Le nom du fichier peut être différent. Une variable STRING peut aussi fournir le nom à l’exécution.
- Studio donne priorité à la déclaration du fichier courant. Si plusieurs autres fichiers déclarent le même nom, l’appel est ambigu. Une cible absente produit un avertissement et interrompt la simulation si l’appel est atteint.
- Un appel explicite ignore le filtre `ON` de la routine cible. Les autres instructions à la racine de son fichier ne s’exécutent pas. Les fichiers partagent la requête, la réponse, les listes SSE et les variables de **Root Policy**. Les variables locales de l’appelant restent dans sa portée.
- La fin du bloc ou `END` rend la main. `EXIT` et `MWG.Exit("Motif")` interrompent le déclencheur. `MWG.Block("Motif")` et `MWG.Allow("Motif")` arrêtent également toute la simulation. La forme courte `MWG.Exit()` est acceptée localement. Utiliser la forme avec motif pour SSE.

## Organiser les règles enfants avec INCLUDE

### Déplacer une règle

Dans l’explorateur, faites glisser le nom d’une règle. Ses enfants la suivent. Vous pouvez la déplacer dans un même groupe, entre deux Rulesets ou entre un Ruleset et **Standalone Rule**.

- **Déposer sur le nom d’un Ruleset** ajoute la règle en fin de groupe, même si le groupe est vide ou replié.
- **Déposer sur Standalone Rule** replace la règle en fin de liste des règles autonomes.
- **Viser le bord supérieur ou inférieur** d’une règle la place avant ou après cette règle, au même niveau. Un trait indique sa future position dans l’ordre d’exécution.
- **Viser le centre** d’une règle affiche **+ Enfant** et ajoute la règle déplacée à la fin de ses `INCLUDE`.

Les autres groupes qui utilisent le même fichier conservent leur référence lors d’un transfert entre Rulesets. Si le déplacement doit retirer la règle de plusieurs groupes pour la rendre autonome ou en faire un enfant, Studio affiche les autres groupes concernés et demande confirmation. Modifier les `INCLUDE` d’un parent partagé modifie son code dans tous ses groupes.

Après un déplacement, vérifiez que les règles qui déclarent des variables précèdent toujours celles qui les utilisent. Relancez la simulation pour tester le nouvel ordre. Les flèches de **Modifier le Ruleset…** restent disponibles.

Studio modifie les `INCLUDE` concernés et enregistre le projet. Le bouton **Annuler le déplacement** apparaît pendant sept secondes. Les cycles et les doublons sont refusés. Pour préserver la logique des conditions et des boucles, modifiez à la main les inclusions situées dans ces blocs. Dans un même fichier, l’ordre des routines racines suit leurs déclarations.

Cliquez sur **▶ Simuler les règles autonomes** à droite de **Standalone Rule** pour parcourir uniquement les racines de cette section dans l’ordre affiché. Les références explicites par `CALL` et `INCLUDE` restent disponibles. La Root Policy est initialisée une fois par cycle. Une décision terminale interrompt le cycle courant. Hors Ruleset, le bouton **Simuler** de la barre d’outils reste limité au fichier actif et à ses appels et inclusions.

### Créer une règle enfant

Si le parent contient déjà `INCLUDE "Jurisdiction"`, faites un clic droit sur l’alerte **Jurisdiction** dans l’explorateur et choisissez **Créer la règle manquante**. Studio ouvre `Jurisdiction.mwg` avec une routine `ON ANY` et un commentaire `// TODO` sélectionné. Saisissez votre code pour le remplacer, ou retrouvez-le plus tard dans **TODO Tree**. L’instruction du parent conserve sa position et ses conditions. Un clic gauche sur l’alerte vous ramène à la ligne de l’inclusion.

Dans **Standalone Rule** ou dans un Ruleset, faites un clic droit sur le parent et choisissez **Créer une règle enfant…**. Si le fichier regroupe plusieurs routines, choisissez celle à modifier. Saisissez le nom, vérifiez l’aperçu puis cliquez sur **Créer la règle**.

Studio crée un fichier `.mwg` avec une routine `ON ANY`, ajoute `INCLUDE` juste avant l’accolade finale du parent et ouvre l’enfant dans l’éditeur. Pour un fragment sans routine, la commande est ajoutée en fin de fichier. Si une inclusion de cet enfant existe déjà dans le parent, elle reste à son emplacement initial. Un `END` antérieur conserve son effet.

Pour « Filtre IA », Studio crée `Filtre_IA.mwg`, conserve le libellé dans `displayName` et insère `INCLUDE "Filtre_IA"`. Les noms de fichiers et de routines déjà utilisés sont signalés avant la création.

Dans `Redirections.mwg`, ajoutez les deux règles enfants dans l’ordre souhaité.

```mowgli
ROUTINE Redirections ON (Web.Request) {
    IF MWG.Host(MWG.Url()) == "example.org" THEN {
        END (1)
    }
    INCLUDE "AI"
    INCLUDE "Translator"
}
```

Déclarez les routines `AI` et `Translator` dans le projet. Après `INCLUDE "`, la complétion propose les règles disponibles. Le nom technique est prioritaire. Studio accepte aussi un `displayName` unique ou le nom du fichier avec ou sans extension `.mwg` si celui-ci contient au plus une routine. Un fichier sans déclaration est traité comme une règle sur `ANY`.

- Dans **Standalone Rule** ou dans un Ruleset, dépliez le parent pour ouvrir ses enfants. L’arbre suit le code, y compris les conditions non exécutées. Les références partagées sont indiquées par une flèche. Un enfant manquant est signalé, une ambiguïté ou un cycle produit une erreur.
- `CALL` s’exécute immédiatement. Le simulateur retient les `INCLUDE` rencontrés dans les branches exécutées et lance les enfants à la fin normale du parent, dans l’ordre, en respectant leur déclencheur `ON`. Un enfant termine ses propres descendants avant le suivant. Les globales de **Root Policy** restent partagées.
- `END (1)` termine la routine courante sans lancer ses enfants restants. Dans un enfant, il rend la main au parent qui peut passer au suivant. Une décision terminale, `EXIT` ou une erreur arrête la simulation. La console et le débogueur indiquent le fichier et la ligne de chaque étape.
- Le projet sert de catalogue local. Les contraintes de chargement propres au tenant SSE ne sont pas reproduites. Pour transférer l’arbre complet, choisissez **Exporter le projet**.

**Essai** — Sauvegardez votre projet puis importez [regles-enfants.mowgli.json](exemples/regles-enfants.mowgli.json). Simulez `Redirections.mwg` avec `https://example.net/` pour voir `Redirections`, `AI`, `Translator` et le compteur à 2. Avec `https://example.org/`, seul le message d’arrêt apparaît dans la sortie DEBUG.

## Ce que couvre la simulation

Chaque simulation démarre avec un contexte neuf. Par défaut, la réponse suit la requête autorisée dans la même transaction. Le fichier actif ou l’ensemble des racines peuvent servir de point de départ. Les fragments sans routine sont acceptés pour tester une expression ou une suite d’instructions.

La validation locale couvre notamment les variables typées, les collections VECTOR et MAP, les opérateurs, les appels et surcharges, la notation pointée, IF/THEN/ELSE, FOR, LOOP, BREAK, CONTINUE, ROUTINE, CALL, END et EXIT. Les 861 signatures de fonctions et 149 signatures de procédures extraites des deux références Skyhigh sont complétées par des opérations génériques du guide du langage.

L’exécution est partielle. Elle couvre notamment l’hôte, le chemin, les paramètres, la méthode, les en-têtes, le statut HTTP, l’identité, les groupes, des transformations de chaînes, des fonctions mathématiques et JSON, les collections, le contrôle de flux et les décisions simples de blocage et d’autorisation. Le moteur limite chaque exécution à 25 000 opérations et borne la profondeur des appels. La durée affichée mesure uniquement l’interpréteur local.

### Identifier la règle en cours

`RoutineName()` renvoie un `STRING` contenant le nom déclaré après `ROUTINE`. Pendant un `CALL` ou un `INCLUDE`, la fonction renvoie le nom de la routine exécutée. Au retour d’un `CALL`, elle renvoie à nouveau celui du parent. Pour une règle sans en-tête, Studio utilise le nom du fichier sans l’extension `.mwg`.

```mowgli
ROUTINE VerifAcces ON ANY {
    STRING nom = RoutineName()
    DEBUG(nom)
    MWG.SetUserDefinedVar("demo.allowBy", nom)
}
```

### Variables temporaires de simulation

`MWG.SetUserDefinedVar` crée une variable ou remplace sa valeur. Son nom est une chaîne sensible à la casse. Les routines exécutées par `CALL` ou `INCLUDE` et les règles suivantes du Ruleset partagent ces variables pendant la même simulation. Chaque nouvelle simulation démarre avec une mémoire vide.

Dans `MWG.UserDefinedVar(`, tapez une partie du nom ou utilisez **Ctrl+Espace**. **Entrée** ou **Tab** insère la clé avec ses guillemets. Chaque suggestion indique le type, le fichier et la ligne de l’écriture. Si plusieurs règles écrivent la même clé, sélectionnez sa suggestion pour voir les autres emplacements.

L’autocomplétion parcourt toutes les règles du projet, même les onglets fermés. Elle reconnaît les noms écrits entre guillemets et les concaténations de chaînes fixes. Les noms calculés à l’exécution restent utilisables. Une suggestion ne garantit pas que la règle qui crée la variable a déjà été exécutée.

```mowgli
MWG.SetUserDefinedVar("demo.doAllow", TRUE)
MWG.SetUserDefinedVar("demo.allowBy", "Test")
IF ToBoolean(MWG.UserDefinedVar("demo.doAllow")) THEN {
    DEBUG(MWG.UserDefinedVar("demo.allowBy"))
}
MWG.SetUserDefinedVar("demo.doAllow", FALSE)
DEBUG(MWG.UserDefinedVar("demo.doAllow"))
```

La console affiche `Test` puis `FALSE`. Dans **Variables** et **Débogage**, le badge **UDV** identifie ces valeurs. Sélectionnez une écriture dans la console pour retrouver sa valeur à cette étape.

`MWG.UserDefinedVar` renvoie un `MWG.InternalVariant`. Utilisez par exemple `ToBoolean`, `ToString`, `ToNumber` ou `ToStringVector` pour retrouver le type attendu. Dans Studio, `Valid(MWG.UserDefinedVar("demo.doAllow"))` vaut `FALSE` si la clé est absente et `TRUE` si elle contient le booléen `FALSE`.

### Variables de connexion

Studio simule une connexion par exécution. `MWG.ConnectionVariablesAdd` crée ou remplace une valeur de type `STRING`. Pour stocker les groupes Azure, convertissez le vecteur avec `.ToString`.

```mowgli
VECTOR<STRING> groupes = MWG.GetUserAzureGroups(MWG.AzureDirLookupSetting, "thierry")
MWG.ConnectionVariablesAdd("usergroups_azure", groupes.ToString)
IF MWG.ConnectionVariablesHave("usergroups_azure") THEN {
    STRING memorise = MWG.ConnectionVariablesGet("usergroups_azure")
    DEBUG(memorise)
}
MWG.ConnectionVariablesRemove("usergroups_azure")
```

Les clés sont sensibles à la casse. Dans le simulateur, `Get` renvoie `""` si la clé est absente. `Have` permet de distinguer une clé absente d’une clé contenant une chaîne vide. `Remove` supprime la clé si elle existe.

Les règles du Ruleset, les routines appelées par `CALL` et les enfants `INCLUDE` partagent ces valeurs jusqu’à la fin de la simulation. Les pauses conservent les valeurs. Une nouvelle simulation démarre avec une mémoire vide. Une clé de connexion et une clé `MWG.UserDefinedVar` de même nom sont indépendantes.

Le badge **Connexion** distingue ces valeurs dans **Variables** et **Débogage**. Sélectionnez une écriture dans la console pour retrouver sa valeur à cette étape. **Ctrl+Espace** dans `Get`, `Have` ou `Remove` propose les clés fixes des appels à `MWG.ConnectionVariablesAdd` du projet.

### Modifier le nom d’utilisateur et les propriétés de la transaction

`MWG.SetUserName` modifie immédiatement le nom renvoyé par `MWG.Username()`. Ce changement reste visible dans les appels `CALL`, les enfants `INCLUDE` et les règles suivantes du Ruleset. En mode **Selon le nom d’utilisateur**, un nom vide rend `MWG.IsAuthenticated()` faux. Chaque nouvelle simulation repart du nom saisi dans le panneau.

```mowgli
MWG.SetPropertyValue("demo.originalUser", MWG.Username())
MWG.SetUserName("demo.editor")
MWG.SetPropertyValue("demo.role", "Editor")
DEBUG(MWG.Username())
DEBUG(MWG.GetStringProperty("demo.originalUser"))
DEBUG(MWG.GetPropertyValue("demo.role").ToString())
```

`MWG.SetPropertyValue` crée ou remplace une propriété de type `STRING`, `BOOLEAN`, `NUMBER`, `Net.IP` ou `VECTOR<STRING>`. Les clés sont sensibles à la casse. Les propriétés restent indépendantes des variables utilisateur et de connexion, même avec une clé identique. Chaque simulation repart des propriétés saisies dans le panneau.

`MWG.GetPropertyValue("clé")` renvoie un `MWG.InternalVariant`. Utilisez `Valid` pour vérifier la présence de la clé, `ToIPAddress` pour une IP et `ToStringVector` pour un vecteur. Vous pouvez aussi lire une valeur avec `MWG.GetStringProperty`, `MWG.GetBooleanProperty` ou `MWG.GetNumberProperty`. Le badge **Propriété** identifie les valeurs dans **Variables** et **Débogage**. Cliquez sur l’œil pour suivre une propriété dans **Watch**.

### Simuler le poste client et les données SCP

Dans **Simulateur**, saisir `poste.example.org` dans **Client Hostname**, juste sous l’adresse IP client. Dans **SCP Client Info**, coller un objet JSON ou cliquer sur **Insérer un exemple** lorsque le champ est vide. L’exemple contient 18 clés fictives, dont `"systemname": "desktop-demo"`. Pour un chemin Windows, doubler les antislashs dans le JSON, par exemple `"c:\\program files\\app"`.

```mowgli
STRING host = MWG.HostName()
STRING clientHostname = JSON.GetAsString(MWG.ClientSystemInfo, "systemname")
DEBUG(host)
DEBUG(clientHostname)
```

La console affiche successivement `poste.example.org` et `desktop-demo`. Les deux champs sont indépendants. Respecter la casse de `MWG.HostName()` et des clés JSON. Dans le simulateur, un champ SCP vide équivaut à `{}` et une clé absente ou nulle renvoie une chaîne vide. Si le JSON est invalide ou si sa racine n’est pas un objet, corriger la saisie avant de lancer la simulation.

Le générateur propose les deux champs et permet de choisir la clé SCP. Studio enregistre ces données dans le navigateur et dans les projets exportés. Avant de partager un projet, remplacer les données réelles du poste par des valeurs fictives.

### Simuler la méthode d’authentification

Dans **Simulateur → Authentication Method**, sélectionnez `SWPS`, `SAML`, `DIRECT` ou `RBI`. Le projet conserve ce choix. La réinitialisation du simulateur et les anciens projets sans ce champ utilisent `SWPS`.

```mowgli
STRING method = MWG.AuthenticationMethod()
DEBUG(method)
IF NOT (EqualsCaseInsensitive(MWG.AuthenticationMethod, "SWPS")) THEN {
    END
}
DEBUG("SWPS")
```

Les deux écritures renvoient la même chaîne. Le premier `DEBUG` affiche le choix courant. Le second s’exécute uniquement pour `SWPS`.

### Simuler les groupes Active Directory

Le champ **Nom d’utilisateur** est vide par défaut et après réinitialisation du simulateur. `MWG.Username()` renvoie la valeur saisie ou une chaîne vide pour simuler un utilisateur anonyme.

Dans **Simulateur → Groupe Utilisateurs**, saisir les groupes AD de l’utilisateur, un par ligne ou séparés par des virgules. Un nom distinctif commençant par `CN=` occupe une ligne entière, par exemple `CN=Support,OU=Groupes,DC=exemple,DC=fr`. Un champ vide donne un vecteur vide. Studio enregistre la saisie dans le projet et ne se connecte pas à l’annuaire.

Avec `Employés, IT` dans le champ, exécuter cet exemple.

```mowgli
VECTOR<STRING> groupes = MWG.UserGroups()
DEBUG(groupes)
MWG.SetUserGroups(Add(groupes, "Accès Web"))
DEBUG(MWG.UserGroups())
```

La console affiche d’abord `["Employés","IT"]`, puis `["Employés","IT","Accès Web"]`. `MWG.SetUserGroups` **remplace** le vecteur complet. Ici, `Add` conserve les groupes existants. Les routines appelées par `CALL`, les enfants `INCLUDE` et les règles suivantes du Ruleset partagent la nouvelle valeur. Chaque simulation repart des groupes saisis dans le panneau.

### Simulateur élargi et applications Cloud

Cliquer sur la fiole dans la barre de gauche ou choisir **Affichage → Simulateur**. Le panneau s’ouvre à côté du code. Faire glisser son bord droit pour l’élargir. Un double-clic rétablit la largeur initiale. La largeur est mémorisée séparément de celle de l’explorateur. Le panneau compact de droite partage les mêmes réglages.

À côté de chaque champ lié au code, les noms en bleu indiquent les appels MOWGLI associés. Par exemple, `MWG.Username()` lit le nom et `MWG.SetUserName(…)` le modifie. Les points de suspension indiquent des arguments obligatoires. Survoler le texte bleu pour voir les signatures complètes et les types de retour.

| Onglet | Paramètres |
|---|---|
| Requête | Déclencheur, URL cible, horloge, catégories, types de média et méthode HTTP |
| Client | IP, nom d’hôte, réseau et DNS, SCP, authentification et groupes |
| HTTP | En-têtes et corps de la requête, version et proxy |
| Internet | Statut, en-têtes et corps de la réponse locale, huit exemples |
| Contexte | Exécution, processus, progression, erreurs et données du client |
| Auth | Session, échec, IAM, SAML, MCP et identification IP |
| UCE | Applications privées, profils du terminal, tag, IP de sortie et coaching |
| Moteurs | Antivirus, DLP, RBI et SSL / TLS, par cycle ou pour tous les cycles |
| Propriétés | Valeurs de transaction, configurations et résultats par paramètres |
| Cloud | Service et application, catégories, score de risque, activité et groupes |
| Réputation | Score GTI, risque URL, source, contenu, score TIE et indicateurs RBI |

Pour un essai, dans un contexte neuf, choisir **Cloud → Insérer un exemple**, puis simuler [Cloud_Risques.mwg](exemples/Cloud_Risques.mwg). La règle bloque une activité d’envoi pour le groupe `Storage`. Passer le risque de l’application de **Élevé** à **Faible** et relancer. La règle ne bloque plus. Les scores et niveaux sont indépendants pour tester les seuils de vos propres règles. Ces valeurs sont fictives et enregistrées dans le projet. Aucun service distant n’est interrogé.

- Un objet `MWG.CloudServiceID` créé dans **Configuration** est prioritaire. À défaut, le simulateur lit **ID du service**. L’application reprend le nom et l’ID du service si ses propres champs sont vides.
- Un groupe par ligne associe le service courant à ce groupe. Pour spécifier plusieurs membres, écrire `Storage = 00123, 00456`. Les identifiants conservent leurs zéros initiaux.
- `MWG.SetApplicationActivity("Upload")` applique l’activité à l’application pendant cette simulation. Studio utilise la convention locale `00123:Upload` pour l’ID et `Storage:Upload` pour les couples groupe, catégorie ou sous-catégorie et activité. Le service Cloud reste inchangé.
- **Réputation par URL** a priorité sur la valeur de l’URL cible. Après modification de l’URL ou lors d’un appel avec une autre URL, une adresse sans correspondance donne `0` et `Unverified`. Les fragments sont ignorés. Si le libellé est vide, `MWG.URLReputationString` renvoie le niveau de risque.
- La source **Réseau et DNS** utilise la base locale. **Cloud** et **DCC** remplacent cette source pour la cible. Les noms `MWG.UrlCategorizedByCloundLookup` et `MWG.ApplicationHasUnverifiedRisc` respectent le catalogue. La procédure `RBI.ApplyRiskyWebSettings` consigne uniquement les options dans la trace.

Dans **Aide → Référence MOWGLI**, cliquer sur **Exporter la couverture (CSV)**. Le fichier contient les signatures visibles avec leur type, leur valeur de retour et leur statut. Effacer les filtres pour obtenir le catalogue complet.

### Applications privées UCE

Dans **Simulateur → UCE**, choisir **Ajouter** pour créer une application fictive. Renseigner un nom, un identifiant unique, un domaine et un protocole. Les groupes, le connecteur et l’identifiant TLS sont facultatifs. Les cases à cocher définissent l’accès par navigateur, le double chiffrement, le routage persistant et le marquage RBI initial. Après création, Studio sélectionne l’application sans changer l’URL. Le crayon permet de la modifier et la corbeille de la supprimer.

Pour tester [Applications_Privees.mwg](exemples/Applications_Privees.mwg), lancer une simulation **Web.Request** et changer d’application dans la liste.

| Exemple | Domaine | Comportement de la règle de démonstration |
|---|---|---|
| Atlas RH | `rh.example.org` | Accès navigateur autorisé, double chiffrement activé |
| Orion Finance | `finance.example.org` | Accès autorisé, marquage RBI déjà actif |
| Forge Git | `git.example.org` | Accès navigateur bloqué, protocole SSH |
| Nova Lab | `*.lab.example.org` | Accès autorisé, routage persistant activé |

En **Détection par domaine**, `UCE.GetPrivateApp()` lit l’hôte de l’URL courante, y compris après une réécriture. Le domaine exact a priorité, puis le suffixe le plus précis. `*.lab.example.org` correspond à `test.lab.example.org` et exclut `lab.example.org`. Le port, le chemin et le protocole ne participent pas à la détection locale. Choisir **Aucune application** pour forcer le cas public. Sans correspondance, `app == NULL` vaut `TRUE` et `UCE.IsPrivateApp(app)` vaut `FALSE`.

Les **Profils du terminal** sont séparés par des virgules. Avec `Managed`, la règle de démonstration conserve le marquage initial. Sinon, elle appelle `UCE.MarkForRBI(app)`. Le marquage du moteur RBI peut également activer cet indicateur. Le tag défini avec `UCE.ApplyTagID` et le marquage temporaire persistent entre routines et jusqu’à la réponse Web. Chaque nouvelle simulation repart des valeurs configurées.

Le projet conserve le catalogue, les profils et le choix de simulation. **Réinitialiser le contexte** conserve les applications et rétablit la détection automatique. Aucun connecteur, certificat ou navigateur distant n’est sollicité.

### IP de sortie et coaching UCE

Lancer [UCE_Egress.mwg](exemples/UCE_Egress.mwg) avec **Web.Request** et la réponse automatique activée. Dans **Simulateur → UCE → IP de sortie**, cliquer sur **Disponible** pour désactiver le profil `Paris` et relancer. Déplier **Résultat → Transaction HTTP** pour vérifier l’adresse de sortie et les sessions.

| Appel | Comportement du simulateur |
|---|---|
| `UCE.CustomEgressAvailable(id)` | Renvoie `TRUE` si le profil existe et est disponible. Les identifiants sont sensibles à la casse. |
| `UCE.ApplyCustomEgress(id)` | Sélectionne l’IPv4 ou l’IPv6 dédiée. Si le profil manque ou est indisponible, Studio conserve la sortie courante et affiche un avertissement. |
| `UCE.EnforceCustomEgressIP(id)` | Utilise l’IP dédiée ou se replie sur la première adresse de sortie du proxy. Si le pool est vide, Studio utilise `192.0.2.1` pour ce repli. |
| `UCE.EnforceCustomEgressIP(id, MWG.BlockSetting)` | En cas d’échec, bloque la transaction et indique l’objet de blocage. Une requête bloquée ne passe pas à la réponse. |
| `UCE.IngressCountry()` et `UCE.LicensedSeats()` | Lisent le code pays dans **IP de sortie** et le nombre de licences dans **Coaching**. |

Après sélection, `MWG.OutboundIPFromPool(0)` lit l’adresse effective. Le bouton **IP partagée** ouvre **Connexion** pour modifier le pool. Les autres indices, l’IP du client et le DNS restent inchangés. Cette simulation locale ne modifie aucun routage réel.

`UCE.GetOutboundConnectionInfo(clé)` renvoie un JSON pour l’hôte courant, une destination du DNS local, une IP, l’ID du profil actif ou de la connexion. Le schéma local contient `destination`, `destinationIP`, `outboundIP`, `outboundPort`, `egressId`, `dedicated` et `ingressCountry`. Une destination inconnue donne `{}`. La référence marque cette simulation comme partielle car les clés exactes ne sont pas documentées. Dans **Réponses JSON par destination**, saisir par exemple `{"demo.example.org":{"region":"EU"}}` puis **Appliquer** pour remplacer la réponse de cette clé.

Dans **Coaching**, ajouter des sessions initiales avec leur durée restante en secondes. `UCE.StartCoachingSession("training", 30)` démarre ou renouvelle la session. Une durée nulle ou négative laisse son état inchangé. `UCE.IsCoachingSessionActive("training")` renvoie `FALSE` dès l’expiration. Dans l’exemple, régler **Délai avant Web.Response** à 35 secondes pour obtenir `TRUE` pendant la requête puis `FALSE` pendant la réponse. Seule l’horloge du coaching avance de ce délai, sans attente réelle. Les pauses de débogage ne comptent pas.

Les réglages et sessions initiales sont enregistrés avec le projet. Les modifications effectuées par le code restent limitées à la transaction, y compris les sous-routines et la réponse.

### Simuler les moteurs de sécurité

Ouvrir **Simulateur → Moteurs**. Choisir un moteur puis un exemple, ou modifier un champ pour activer le scénario. Les réglages sont enregistrés avec le projet. Un appel qui exige un résultat absent reste indéterminé, sauf si le projet fournit déjà une réponse de test compatible par objet.

Pour tester les deux cycles avec [Moteurs.mwg](exemples/Moteurs.mwg) dans un nouveau projet, laisser la réponse automatique activée.

1. Pour **Tous les cycles**, sélectionner successivement **Antivirus → Fichier sain**, **DLP → Aucune correspondance**, **RBI → Navigation directe** et **SSL / TLS → Certificat valide**. Lancer la simulation. Les deux cycles sont autorisés.
2. Revenir à **Antivirus**, choisir **Web.Response**, puis **Menace fictive**. La requête passe. La réponse affiche `Demo.TestFile` puis la règle appelle `MWG.Block("AV")`.
3. Choisir **Rétablir les réglages communs** pour supprimer cette exception. Une modification propre à un cycle crée une copie indépendante des réglages de ce moteur. Tant que cette copie existe, les changements communs ne l’affectent plus.

| Moteur | Comportement local |
|---|---|
| Antivirus | `MWG.BodyInfected`, `MWG.VirusNames`, `MWG.MalwareProbability` et `MWG.AVMitreTags` lisent des valeurs indépendantes. Le scénario fournit le verdict. La règle décide de bloquer ou de poursuivre. |
| DLP | Choisir des résultats fixes ou **Recherche dans le contenu**. Pour ce dernier mode, placer `Internal only` dans le corps de la réponse Internet pour tester la classification ou `Restricted` pour le dictionnaire. La recherche littérale ignore la casse. Les appels MWG examinent le corps ou la chaîne fournie. `DLP.LocationMatch` peut aussi examiner les en-têtes. |
| RBI | Configurer les identifiants, les licences et l’état de la session. `RBI.MustBeIsolated()` indique une isolation requise mais impossible. Les risques de l’URL et de la session se règlent sous **Réputation**. |
| SSL / TLS | Renseigner les protocoles, les chiffrements, le certificat et sa chaîne. Le CN vide reprend l’hôte de l’URL. Un délai négatif signale une expiration. La correspondance avec `*.example.org` accepte un seul sous-domaine. |

Les valeurs DLP locales utilisent les masques 1 (en-têtes), 2 (corps, qui représente aussi les pièces jointes) et 3 (ensemble), et des niveaux de 1 à 5 de `SeverityInfo` à `SeverityCritical`. Utiliser les fonctions du catalogue dans le code. Les contrôles de chaîne utilisent les états saisis. Les demandes d’incident, de collecte de preuves et de restrictions RBI sont consignées dans la console. Studio ne transmet aucun fichier, ne lance aucune session distante et ne valide aucun certificat réel. Utiliser uniquement des données fictives.

### Simuler l’aller-retour Web

Avec **Requête → Web.Request**, la case **Simuler automatiquement Web.Response** est cochée par défaut. La règle active, les règles autonomes ou le Ruleset sélectionné sont évalués pour la requête, puis pour la réponse de l’onglet **Internet**. Les critères sont vérifiés à chaque passage. Une routine `ON ANY` peut donc s’exécuter deux fois.

- `MWG.Block()` pendant la requête empêche tout passage en réponse. `MWG.Allow()` et `MWG.Exit()` terminent le cycle courant. Une règle de réponse peut encore bloquer la transaction. Une redirection ou une réponse générée localement termine la simulation sans contacter le serveur simulé.
- L’URL, les en-têtes de requête modifiés, l’identité, les groupes, les propriétés et les variables temporaires restent accessibles. La Root Policy est réévaluée par cycle pour actualiser les valeurs comme `STRING cycleName = Trigger()`. Pour éviter de réinitialiser une valeur à la réponse, placer son initialisation dans `IF Trigger() == "Web.Request" THEN { … }`.
- La console, le débogueur et le parcours distinguent les deux cycles. Pour arrêter une routine uniquement au retour, utiliser la condition de point d’arrêt `Trigger() == "Web.Response"`.

Essayer [Aller_Retour.mwg](exemples/Aller_Retour.mwg) avec la réponse **403 · Accès refusé**. La requête est autorisée, puis la règle bloque la réponse. Avec l’URL `https://blocked.example/`, le blocage intervient dès la requête. Décocher la case pour tester uniquement la requête ou choisir directement `Web.Response` pour tester uniquement la réponse. Le projet conserve ce choix.

### Simuler une réponse Internet

1. Ouvrir la fiole à gauche, puis **Internet**. Dans **Insérer un exemple**, choisir **200 · API JSON**. L’insertion conserve l’aller-retour automatique ou un objet intégré déjà associé à une réponse. Sinon elle sélectionne `Web.Response`.
2. Ouvrir [Internet_Local.mwg](exemples/Internet_Local.mwg) et lancer la simulation. La règle affiche le statut, le type MIME, le cookie `lang`, la taille en octets et la valeur `alice` du champ `user`.
3. Choisir **403 · Accès refusé** et relancer. La même règle bloque la réponse. Déplier **Résultat → Transaction HTTP** pour voir les en-têtes et le corps après le passage des règles.

Pour votre propre scénario, cliquer sur **Activer Web.Response** si nécessaire. Saisir un statut entre 100 et 599, un en-tête par ligne et un corps UTF-8. Le format HTML, JSON ou texte met à jour `Content-Type`. Plusieurs lignes `Set-Cookie` sont possibles. Un avertissement signale un JSON incorrect et conserve le texte brut. Le simulateur ne contacte aucun serveur et n’exécute aucun script HTML.

```mowgli
STRING cycleName = Trigger()
IF cycleName == "Web.Response" THEN {
    DEBUG(MWG.StatusCode(MWG.Response()))
    DEBUG(MWG.Get(MWG.Headers(MWG.Response()), "Content-Type"))
    DEBUG(MWG.BodyAsString(0, MWG.BodySize()))
}
```

- `Trigger()` renvoie `Web.Response` et `MWG.CycleName()` renvoie `Response`. Pour un objet intégré, vérifier `InitialTrigger()`. La réponse devient accessible au début du cycle `Web.Response`.
- Le serveur local calcule `Content-Length` en l’absence de cette valeur et de `Transfer-Encoding`. Les réponses à HEAD et les statuts 1xx, 204 et 304 ignorent le corps. Les modifications par les règles durent une simulation. L’export du projet conserve les champs saisis.
- Une sélection explicite de types de média prime sur `Content-Type` pour `MediaType.Ensured()`. Une mesure réseau explicite prime sur la taille initiale du corps pour `MWG.BytesRecvFromServer()`.
- L’extraction du texte HTML et la détection de langue sont approximatives. Le corps est disponible immédiatement, sans décompression ni ouverture d’archive. `MWG.BodyWordCount` compte les occurrences littérales non superposées.

### Tester le contexte, l’authentification et les propriétés

1. Dans **Requête**, choisir `Web.Request`. Dans **Auth**, choisir `SAML`, saisir `alice` et sélectionner **Authentifié**.
2. Dans **Propriétés**, cliquer sur **Insérer un exemple** dans chacun des trois champs vides. Lancer [Contexte_Auth.mwg](exemples/Contexte_Auth.mwg). La console affiche `Request`, `SAML`, `25`, `50` et `Reader`. La règle autorise la requête.
3. Dans **Auth**, sélectionner **Échec**, saisir `401` et `Denied`, puis relancer. La règle affiche le code et bloque la requête avant la lecture des propriétés.

**Utilisez uniquement des données fictives.** Studio enregistre ces champs en clair dans le navigateur et dans les projets exportés. Il ne contacte aucun fournisseur d’identité et ne vérifie aucune signature SAML.

- **Contexte** fournit la durée simulée, la dernière règle terminale, son chemin et les informations du processus. `MWG.CycleName()` suit le déclencheur. Pour tester une erreur, appeler `MWG.SetErrorHandler("Fallback")` puis `Error.Throw(401, "Auth", "Denied")`. Une routine `ROUTINE Fallback ON (Error) { DEBUG(Error.Message()) }` peut alors lire l’erreur dans la même transaction.
- **Auth** partage le nom et la méthode avec **Client**. L’état **Selon le nom d’utilisateur** suit les changements de `MWG.SetUserName`. Les autres états restent fixes. La simulation SAML utilise les attributs et domaines saisis. Pour accepter une réponse, activer son option, laisser l’erreur SAML vide et fournir une méthode, un émetteur et une réponse. MCP compare l’ID du client à celui autorisé. L’identification IP retient le premier réseau correspondant.
- **Propriétés** accepte trois objets JSON. Pour la transaction, utiliser `{"demo.limit":25}`. Pour une configuration, utiliser `{"MWG.InternalSetting":{"demo.limit":50}}`. Pour une réponse paramétrée, utiliser `{"demo.role":[{"args":["alice","EU"],"value":"Reader"}]}`. Ajouter `"config":"MWG.InternalSetting"` à cette réponse si l’appel utilise cette configuration.
- Construire les arguments dans l’ordre avec `MWG.CreateParams` puis `params = MWG.Add(params, valeur)`. Studio cherche d’abord la réponse exacte, puis une valeur nommée dans les paramètres, puis la configuration et enfin la transaction. Les écritures restent visibles dans les `CALL`, les `INCLUDE` et les règles suivantes du Ruleset.

### Simuler le réseau et le DNS

1. Dans **Simulateur → Réseau et DNS → Base DNS locale**, ajouter un hôte ou modifier les exemples fictifs. Saisir un nom sans protocole ni port et une ou plusieurs adresses IPv4 ou IPv6 séparées par des virgules.
2. Saisir `192.0.2.10` dans **Tester un nom ou une IP**. Avec les exemples par défaut, l’aperçu affiche `example.org` et `www.example.org`. Les recherches inverses sont calculées à partir des entrées directes. Les noms sont uniques, sans distinction de casse ni de point final.
3. Cliquer sur **Appliquer**, utiliser `https://example.org/` comme URL cible et simuler [DNS_Local.mwg](exemples/DNS_Local.mwg). La console affiche les deux adresses du domaine, les deux noms associés à son IPv4, puis `12`, `192.0.2.10` et `FR`.

Le projet exporté conserve cette base et les réglages réseau. Studio ne contacte aucun serveur DNS. Une recherche sans résultat renvoie un vecteur vide. Une base vide désactive aussi les exemples.

| Appel | Comportement local |
|---|---|
| `MWG.DNSLookupHost(nom)` et `MWG.DNSLookupHostReverse(ip)` | Renvoient respectivement un `VECTOR<Net.IP>` et un `VECTOR<STRING>`. |
| `MWG.DestinationIP()` | Première IP de l’hôte courant ou IP littérale de l’URL. Utiliser `Valid()` si le nom est inconnu. |
| `MWG.OriginalDestinationIP()` | IP initiale ou valeur imposée dans **Connexion**. Elle reste fixe après `MWG.SetHost()`. |
| `MWG.ResolveHostViaDNS()` | Durée fictive de résolution de l’hôte courant, en ms dans Studio. Zéro si le nom est inconnu. |
| `MWG.UrlGeolocation()` | Texte de la colonne **Zone** pour l’URL courante ou passée en argument. |
| `MWG.UrlCategorizedByForwardDNS(...)` et `MWG.UrlCategorizedByReverseDNS(...)` | Lisent la source choisie dans **Catégorisation**. Une résolution réussie ne suffit pas à activer ces indicateurs. |

Dans **Connexion**, régler les IP et ports de sortie, l’emplacement du client et la trace. `MWG.OutboundIPFromPool(0)` lit la première IP de sortie du proxy. Un indice absent donne une valeur invalide. **Mesures** fixe les compteurs d’octets et les durées, dont `MWG.GetConnectionRunTime()` en secondes. Les champs vides valent zéro dans cet onglet.

Les procédures de relais sont partielles. `MWG.SetNextHopAddresses` enregistre les relais dans la transaction HTTP, avec le port par défaut 8081 pour `TRUE` et 8080 pour `FALSE`. `MWG.SetNextHopProxy` et `MWG.ProxyControl` consignent l’activation. Aucune connexion au proxy n’est ouverte.

### Listes, MAP et transferts de fichiers

Ouvrir [Listes_MAP.mwg](exemples/Listes_MAP.mwg) et lancer la simulation. Dans **Débogage**, sélectionner une étape pour voir la dernière recherche, l’élément trouvé et la valeur associée. Déplier **Résultats enregistrés** pour consulter les résultats de la règle.

- `MWG.MapInList(clés, valeurs, texte)` renvoie la valeur au même indice que la première clé exacte. `MWG.MapMatchInList` compare le texte entier aux motifs du premier vecteur, dans l’ordre et en respectant la casse. `*` représente zéro ou plusieurs caractères et `?` un caractère. Une clé absente ou un second vecteur trop court donne `""`.
- `MWG.ListLastMatches()` renvoie l’élément de la dernière recherche, par exemple la clé d’une MAP ou le motif retenu. Avant toute recherche ou après un échec, Studio renvoie `""`. Le résultat est partagé entre routines pendant la simulation. Les conditions des points d’arrêt ne le modifient pas.
- `MWG.CacheListMatchInfo(résultat, nom)` conserve le dernier résultat par nom de liste et renvoie le booléen reçu. `MWG.StoreListMatchInfo(RoutineName())` enregistre le contenu du cache sous le nom de la règle puis vide le cache. Ce stockage local reste distinct des variables utilisateur et disparaît à la prochaine simulation.
- `MWG.IsSmartMatchStringValid("finance* OR payroll*")` vérifie le sous-ensemble local utilisé par `MWG.SmartMatch`. Il accepte les motifs, guillemets doubles, parenthèses et opérateurs `NOT`, `AND`, `OR` dans cet ordre de priorité. La validation et le stockage sont signalés comme partiels dans la référence.

Pour tester un transfert, importer le [projet de démonstration](exemples/transferts.mowgli.json) après avoir sauvegardé son projet actuel. La réponse PDF de `files.example.org` est autorisée. Remplacer son en-tête par `Content-Type: image/png` pour voir la règle bloquer la réponse.

Pour le reproduire dans un projet existant, ouvrir **Configuration → Nouvel objet**, choisir `UCE.FileTransferControlList`, garder `MWG.FileTransfers`, puis **Insérer un exemple → Enregistrer**. Chaque ligne associe un domaine à un type du catalogue. `*.example.org` couvre les sous-domaines et exclut le domaine racine. `*` couvre tous les domaines. Les associations sont incluses dans l’export du projet.

```mowgli
BOOLEAN accepted = Contains(MWG.FileTransfers, MWG.Host(MWG.Url()), MediaType.Ensured())
```

`Contains` accepte aussi un seul type avec `MediaType.FromHeader()`. Le domaine et au moins un type doivent correspondre à la même ligne. En réponse Web, une sélection explicite de médias confirmés est prioritaire sur l’en-tête pour `MediaType.Ensured()`. La règle décide de l’action à appliquer. Aucun fichier ne transite sur le réseau.

### Calendrier, calculs et chronomètres

Importer [Calendrier.mwg](exemples/Calendrier.mwg). Dans **Simulateur → Requête → Horloge de simulation**, choisir le 29 février 2024 à 01 h 00, le fuseau **UTC+02:00** et une graine telle que `demo`. Lancer la simulation. Les quatre tests valent `TRUE`. En GMT, il est 23 h la veille. Le reste de 17 divisé par 5 vaut 2 et le tableau trié vaut `[2,7,12]`.

- `MWG.DayOfMonthIsInRange("1-7,29")` utilise les jours locaux de 1 à 31. Écrire les plages et valeurs séparées par des virgules sans espaces. Les bornes sont incluses.
- `MWG.DayOfWeekIsInRange("1-5")` utilise 0 pour dimanche et 6 pour samedi. Pour `MWG.DayOfYearIsInRange("0,59,365")`, le 1er janvier vaut 0. Ces conventions diffèrent de celles de `DateTime`.
- `MWG.GMTTimeIsInRange("22:00","06:00")` accepte les plages passant par minuit et les secondes facultatives. Deux dates GMT complètes sont aussi acceptées, par exemple `1 September 2012 09:06:03 PM` et `Sun, 2 September 2012 06:00:00 GMT`.
- `MWG.ModuloNumber` renvoie le reste signé. Un diviseur nul interrompt la simulation avec un diagnostic. `MWG.RandomNumber` tire un entier entre deux bornes incluses. Une graine facultative enregistrée dans le projet permet de rejouer la séquence de test.
- `MWG.SortJSONArray` renvoie une chaîne JSON. Le tri local classe les valeurs par type (null, booléens, nombres, chaînes, tableaux, objets), puis par ordre croissant. Les objets et tableaux sont comparés selon leur texte JSON. Cette convention est signalée comme partielle dans la référence.

Les chronomètres nommés sont partagés par les routines et les deux cycles d’une même transaction. `StopWatch.Start("total")` démarre ou reprend la mesure, `StopWatch.Stop("total")` la fige et `StopWatch.Reset("total")` l’arrête et la remet à zéro. `StopWatch.GetMS` et `StopWatch.GetUS` renvoient des nombres entiers en millisecondes et microsecondes. Une lecture avant initialisation produit un diagnostic.

Après la simulation, ouvrir **Débogage → Durées**. Le temps total comprend les appels et les enfants différés. Le temps propre les déduit. Cliquer sur un nom pour revenir au premier instantané disponible de ce passage. Les mesures portent sur l’interpréteur local, y compris la collecte des traces. Les pauses de débogage sont exclues. Une durée affichée `≈ 0 ms` est sous la résolution du navigateur. Les temps ne prédisent pas la latence SSE.

### Tester une règle à une date précise

1. Importer [DateTime_Encoding_Math.mwg](exemples/DateTime_Encoding_Math.mwg).
2. Dans **Simulateur → Horloge de simulation**, choisir le 16 mars 2026 à 10 h 15 et le décalage **UTC+02:00**.
3. Lancer la simulation. La console affiche notamment `16/Mar/2026:10:15:00 +0200`, `TRUE` pour la plage 08 h – 17 h UTC, puis `1` pour lundi. Le bouton **Utiliser l’heure actuelle** efface la date fixe et conserve le décalage choisi.

Chaque exécution conserve le même instant dans la Root Policy, les règles, les appels et le débogueur. Par défaut, le simulateur prend l’heure du navigateur au lancement. Le projet exporté conserve la date fixe et le décalage. Un décalage choisi reste constant. L’option **Fuseau du navigateur** tient compte de l’heure d’été de la machine.

| Fonctions | Comportement local |
|---|---|
| `DateTime.DayOfWeek()`, `DateTime.DayOfYear()` | Lundi vaut 1, dimanche vaut 7, le 1er janvier vaut 1. |
| `DateTime.TimeIsInRange("22:00-06:00")` | Plage UTC inclusive, même si elle traverse minuit. |
| `DateTime.IsInRangeISO(début, fin)` | Bornes inclusives. Un suffixe `Z` ou un décalage explicite prime sur le fuseau choisi. Une date de fin sans heure couvre la journée complète. |
| `DateTime.ToNumber()`, `DateTime.GetLocalTimezoneOffset()` | Horodatage Unix et décalage UTC en secondes. |
| `DateTime.ToISOStringWithMs()`, `DateTime.TimestampToISOString(n)` | Format UTC `yyyy-MM-dd HH:mm:ss`, avec millisecondes pour la première fonction. |
| `DateTime.DateToString`, `DateTime.TimeToString`, `DateTime.ToString` | Formats courants dont `dd/MM/yyyy`, `HH:mm:ss.fff`, `yyyy-MM-dd HH:mm:ss XXX`. Les noms des mois et jours sont en anglais. Le simulateur couvre une partie des formats possibles. |

### Encoder des données et vérifier les calculs

Les chaînes passent par UTF-8. `Encoding.Base64Encode("café")` donne `Y2Fmw6k=`, et `Encoding.HexEncode("café")` donne `636166c3a9`. La variante Base64 URL conserve le remplissage `=`. Pour des octets arbitraires, utiliser les décodeurs `DataRef`. Le corps HTTP conserve ces octets même quand leur aperçu texte est illisible.

```mowgli
DATAREF payload = Encoding.DataRefHexDecode("fbff0001")
DEBUG(Encoding.Base64URLEncode(payload))
MWG.SetBody(MWG.Request(), payload)
DEBUG(Encoding.HexEncode(MWG.BodyData(MWG.Request())))
```

La console affiche `-_8AAQ==` puis `fbff0001`. Une entrée Base64 incorrecte produit un avertissement et un DATAREF vide avec les décodeurs binaires. Une erreur de décodage en chaîne interrompt la simulation avec un diagnostic.

`Math.Div(-17,5)` donne `-3` par troncature vers zéro. `Math.Round(-2.5)` donne `-3`. Un diviseur nul produit `Infinity` avec `Math.Div` et `NaN` avec `Math.Modulus`. Une racine carrée négative produit un avertissement et `NaN`, détectable avec `Valid`.

### Manipuler des objets JSON, des vecteurs et des MAP

Importer [JSON_Collections.mwg](exemples/JSON_Collections.mwg), saisir `Support, IT` dans **Groupes utilisateurs**, puis lancer la simulation. La console affiche `Support | IT`, puis l’objet JSON formaté. L’exemple lit un vecteur de groupes, crée une MAP et la récupère dans une variable temporaire avec `ToStringToStringMap`.

```mowgli
JSON data = {"users":[{"id":7,"name":"Alice","groups":["Support","IT"]}]}
JSON user = JSON.ElementMatching(data, "users.id", 7)
IF Valid(user) THEN {
    VECTOR<STRING> groups = JSON.GetAsStringVector(user, "groups")
    DEBUG(Join(groups, " | "))
    DEBUG(JSON.SubNode(data, "users[0].name").AsString())
}
```

- Les objets et tableaux littéraux utilisent la syntaxe JSON stricte. Pour analyser une chaîne, utiliser `JSON.FromString` et tester le résultat avec `Valid`. Une valeur `null` explicite est valide. Une clé absente ou une chaîne JSON incorrecte produit une valeur invalide. En simulation, `JSON.FromStringIgnoreErrors` renvoie `null` si la chaîne est incorrecte.
- Les opérations comme `JSON.Set`, `JSON.ArrayAppend`, `Insert` et `Set` renvoient une copie. Réaffecter le résultat pour conserver la modification. Les indices commencent à zéro. `GetRange(v, 1, 3)` extrait les indices 1 et 2, `Remove(v, 1, 3)` retire les indices 1 à 3 et `Net.Get(ips, 1, 3)` lit trois adresses à partir de l’indice 1.
- Pour simuler des identifiants GTI, ouvrir **Catégories URL simulées → Correspondances GTI (facultatif)**. Avec la correspondance fictive `{"12345":"Travel"}`, `ToWebUrlCategory(12345)` renvoie `Travel` et `ToIDString` fait la conversion inverse. Sans correspondance, un ID reste visible sous sa forme numérique et un libellé sans ID produit un diagnostic. Le projet exporté conserve cette table.
- Les entiers JSON sont limités à la précision exacte de JavaScript. Les conversions DLP et YouTube conservent l’identifiant fourni sans interrogation externe. `ToShortString` utilise les libellés locaux. La référence MOWGLI signale ces approximations.

### Tester les URL, les cookies et les redirections

Dans **Simulateur**, choisir `Web.Request`, saisir `https://example.org/docs` puis ajouter une ligne `Cookie: lang=fr` dans **En-têtes HTTP → Requête**. Exécuter cette règle.

```mowgli
ROUTINE Demo ON (Web.Request) {
    MWG.HeaderMap h = MWG.Headers(MWG.Request())
    STRING lang = MWG.GetCookie(h, "lang")
    IF lang == "fr" AND NOT MWG.HasParameter(MWG.Url(), "lang") THEN {
        MWG.URL u = MWG.Url()
        MWG.SetParameter(u, "lang", lang)
        MWG.Redirect(MWG.Raw(u), "FR", "Demo", "Web")
    }
}
```

Ouvrir **Résultat → Transaction HTTP**. La destination est `https://example.org/docs?lang=fr`. Le simulateur représente la redirection par une réponse **302** avec un en-tête `Location`. Il arrête la simulation sans contacter le site. Relancer avec `Cookie: lang=en` pour voir la requête sans modification.

- Les routines, les enfants et les règles du Ruleset partagent la transaction. Un point d’arrêt permet d’inspecter son état. Chaque nouvelle simulation repart des données du formulaire.
- `MWG.Set`, `MWG.SetRaw` et `MWG.SetHost` modifient l’objet URL fourni. Le simulateur attend une URL HTTP ou HTTPS complète pour les deux premières procédures. `MWG.SetRaw` conserve le texte pour `MWG.Raw`. `MWG.SetParameter` cible toujours la transaction active. `MWG.ParameterString` inclut le `?` initial.
- Avec quatre ou six arguments, `MWG.Redirect` utilise le premier comme destination. Avec cinq, il lit `MWG.InternalOriginalURL()`. Les deux signatures de `MWG.GenerateResponse` terminent la simulation avec un statut **200**, même en présence du paramètre numérique historique.
- Pour tester `MWG.GetPOSTFormElement("lang")`, choisir `POST`, ajouter `Content-Type: application/x-www-form-urlencoded` et saisir `lang=fr` dans **Corps et version HTTP → Corps de la requête**. Les champs texte multipart simples sont aussi reconnus.
- Dans **Proxy HTTP**, le port et les deux URL internes sont fictifs et modifiables. Le champ d’erreur alimente `MWG.ProtocolFailureDescription()`. `MWG.RequestID()` reste stable pendant une exécution et `MWG.SetClientIP` met à jour l’adresse pour les règles suivantes.
- Pour tester une réponse, choisir `Web.Response`. Ajouter une ligne `Set-Cookie` par cookie. Les corps sont du texte UTF-8 limité à 100 000 octets. Les positions et longueurs sont en octets. Les opérations `MWG.BodyInsert`, `MWG.BodyRemove` et `MWG.BodyReplace` agissent sur la réponse.

Les projets exportés incluent les en-têtes et les corps HTTP. Utiliser des cookies et des données fictifs.

### Vérifier la simulation dans la référence

Ouvrir **Aide → Référence MOWGLI**. Le filtre de simulation se combine avec le texte recherché et le choix **Fonctions** ou **Procédures**. Le badge correspond à la signature exacte. Par exemple, `MWG.Add` est disponible pour les en-têtes HTTP et pour les listes de paramètres internes.

| Badge | Signification |
|---|---|
| 🟢 Disponible | Le simulateur exécute localement cette signature. |
| 🟠 Partielle | Le résultat est approximatif, limité à certains cas ou à la trace d’une activation. |
| 🔵 Configurable | L’appel utilise les données du simulateur, les listes ou les objets de configuration du projet. |
| 🔴 Indisponible | La validation reconnaît la signature, mais le simulateur ne calcule pas le résultat. |

### Manipuler des chaînes et extraire des captures

```mowgli
STRING text = "  eu-12 / us-23  ".Trim()
RegExJSi pattern = ToRegExJSi("([a-z]+)-([0-9]+)")
DEBUG(text.Slice(3, 2))                         // 12
DEBUG(pattern.Search(text))                     // TRUE
DEBUG(pattern.Matches(text))                    // FALSE
DEBUG(pattern.SearchAllMatches(text))           // ["eu-12","us-23"]
DEBUG(pattern.FindAll(text))                    // ["eu","12","us","23"]
DEBUG(pattern.WildcardMatch(text))              // ["eu","12"]
DEBUG(pattern.ReplaceAllMatches(text, "$2:$1")) // 12:eu / 23:us
```

Les indices commencent à zéro. `Slice`, `Erase` et `Replace` prennent une position puis une longueur facultative. `ReplaceFirst`, `ReplaceAll` et `EraseAll` recherchent du texte littéral. Pour réutiliser les captures dans un remplacement par expression régulière, écrire `"$1"` ou `"\\1"`. Les motifs suivent la syntaxe RE2. Les assertions avant et arrière et les références à des groupes dans le motif ne sont pas prises en charge.

`ToRegExJSiList` transforme les chaînes d’un vecteur en motifs exacts. Pour ajouter un motif libre, utiliser `RegExJSi.Add` sur une variable de liste en mémoire. `RegExJSi.Append` renvoie une copie. Les listes SSE enregistrées restent inchangées. `RegExJSi.GlobToRegExJSi("*.pdf", TRUE)` convertit les jokers en un motif ancré. Les appels `MWG.GetAllMatching`, `MWG.GetAnyMatching`, `MWG.HasMatchingHeader` et `MWG.RemoveAllMatching` s’appliquent aux valeurs des en-têtes simulés.

Les conversions de motifs XML et de noms de certificats sont des approximations locales. `TextLanguage` estime la langue par mots fréquents en français, anglais, allemand, espagnol, italien et portugais. Il renvoie une chaîne vide en cas d’incertitude. `ToVolumeString` utilise des unités de 1 024 octets et arrondit à l’entier.

### Tester les groupes avec une expression régulière

Dans **Groupe Utilisateurs**, saisissez `Support, Docs-Editors`, puis simulez cette règle.

```mowgli
STRING role = "Editors"
RegExJSi pattern = ToRegExJSi("^Docs-" + role + "$")
BOOLEAN canEdit = MWG.UserGroups().ContainsMatch(pattern)
DEBUG(canEdit)
```

Le résultat est `TRUE`. Remplacez `Docs-Editors` par `Docs-Readers` pour obtenir `FALSE`. La forme `ContainsMatch(MWG.UserGroups(), pattern)` est équivalente.

`ContainsMatch` recherche le motif dans chaque nom séparément. Un vecteur vide renvoie `FALSE`. Pour exiger un nom complet, utilisez `^VPN$`. Pour ignorer la casse, utilisez `(?i)^vpn$`. Le simulateur utilise RE2 et signale les motifs invalides ou non pris en charge à la ligne de conversion. `ToRegExJSi` accepte aussi une variable temporaire contenant une chaîne ou un motif.

### Séparer et réunir les groupes avec `Split` et `Join`

```mowgli
STRING groups = "Support|VPN|Web"
VECTOR<STRING> items = groups.Split("|")
MWG.SetUserGroups(items)
STRING separator = ";"
MWG.ConnectionVariablesAdd("demo.UserGroups", MWG.UserGroups.Join(separator))
DEBUG(MWG.ConnectionVariablesGet("demo.UserGroups"))
```

La console affiche `Support;VPN;Web`. La notation par méthode et la notation par fonction sont équivalentes. Par exemple, `groups.Split("|")` et `Split(groups, "|")` renvoient le même vecteur.

| Appel | Retour | Comportement |
| --- | --- | --- |
| `Split(groups, "\|", FALSE)` | `VECTOR<STRING>` | Utilise le séparateur entier, comme avec deux arguments. |
| `Split(groups, "\|;", TRUE)` | `VECTOR<STRING>` | Coupe à chaque barre verticale ou point-virgule. |
| `Split(groups, "\|", " ")` | `VECTOR<STRING>` | Retire les espaces aux extrémités de chaque élément. |
| `Join(items, ";")` | `STRING` | Insère le séparateur entre les éléments. |
| `Join(items, items)` | `VECTOR<STRING>` | Concatène deux vecteurs de même type en conservant l’ordre et les doublons. |

### Simuler les types de média

Ouvrez **Simulateur → Types de média simulés**, sous les catégories URL. Dans **Confirmés**, cochez `application/pdf` puis `image/png`. Dans **Possibles**, cochez `text/html`. Cliquez sur **Appliquer**. Le symbole `(?)` identifie les types possibles. Les deux sélections sont enregistrées avec le projet.

Vous pouvez aussi **Charger une liste SSE** de type MediaType si elle est non vide et entièrement issue du catalogue. Le chargement remplace la sélection active par une copie de la liste. Un type déplacé dans une sélection disparaît de l’autre. Chaque case cochée ajoute une entrée au vecteur, dans l’ordre de sélection. Une sélection vide donne `[]`.

Importez [MediaType_Check.mwg](exemples/MediaType_Check.mwg). La règle affiche les types confirmés et possibles séparément, puis bloque la requête si elle détecte une image.

```text
VECTOR<MediaType> current_mediatype = MediaType.Ensured()
DEBUG(current_mediatype)
DEBUG(MediaType.NotEnsured())
DEBUG(MediaType.FindMatch(current_mediatype, "image/*"))
```

Avec les choix ci-dessus, la console affiche `["application/pdf","image/png"]`, puis `["text/html"]` et enfin `1`. Les indices commencent à zéro. `FindMatch` accepte les jokers `*` et `?` et renvoie `-1` en l’absence de correspondance.

Studio simule les [fonctions MediaType](https://success.skyhighsecurity.com/docs/clone-function-references-v2) et [FixContentType](https://success.skyhighsecurity.com/docs/procedures-reference) localement, sans télécharger ni analyser de fichier.

| Appel | Comportement dans Studio |
| --- | --- |
| `MediaType.IsArchive()`, `IsAudio`, `IsDatabase`, `IsDocument`, `IsExecutable`, `IsImage`, `IsText`, `IsVideo` | Vrai si au moins un type confirmé appartient au groupe correspondant. Un même MIME peut appartenir à plusieurs groupes. |
| `MediaType.IsCompositeobject()` | En mode automatique, Studio reconnaît les archives, les types multipart, les messages RFC 822 et certains documents Office et OpenDocument. Le sélecteur permet de forcer TRUE ou FALSE. |
| `MediaType.FromHeader()`, `MWG.BodyMediaTypeFromHeader()` | Lisent le Content-Type du côté actif. Pour EmbeddedObject, le déclencheur initial détermine le côté. |
| `MediaType.NormalizedName(s)` | Normalise la casse, retire les paramètres et reconnaît des alias MIME courants. |
| `MediaType.FromExtension()` | Cherche le nom de fichier dans Content-Disposition, puis dans le chemin URL. La table locale couvre 106 extensions courantes. Une extension inconnue donne `[]`. |
| `MediaType.IsMagicBytesMismatch()` | Compare le Content-Type aux types confirmés qui simulent la détection. Renvoie FALSE si l’en-tête ou la sélection manque. |
| `MediaType.FixContentType()` | Si le Content-Type est absent ou incompatible, utilise le premier type confirmé dans la réponse simulée. La modification prend fin avec la simulation. |

### Tester plusieurs catégories pour une URL

Dans **Simulateur → Catégories URL simulées**, choisir des catégories ou des groupes dans le même catalogue que les listes SSE, puis cliquer sur **Appliquer**. Les choix sont propres au contexte de simulation et sont inclus dans le projet exporté. Les projets contenant une seule catégorie restent compatibles. **Ajouter un libellé de test** permet de conserver les scénarios utilisant des noms hors catalogue.

Par exemple, cocher `Games` puis `General News` et exécuter ce code dans Studio.

```mowgli
VECTOR<MWG.UrlCategory> actives = MWG.UrlCategories(MWG.InternalSetting)
DEBUG(actives)
DEBUG(MWG.Url().Category())
```

Le premier appel à `DEBUG` affiche `["Games","General News"]` et le second affiche `Games`. Le vecteur respecte l’ordre de sélection, sans doublons. La forme sans argument `MWG.UrlCategories()` est un raccourci de Studio. Les appels avec un moteur conservent la priorité des valeurs JSON définies pour cet objet.

Pour simuler une URL sans catégorie, appliquer une sélection vide. Le vecteur vaut alors `[]`. Après réinitialisation, la catégorisation reste **Indéterminée** tant que le contexte n’est pas renseigné.

### Tester la première catégorie

La [référence Skyhigh des fonctions](https://success.skyhighsecurity.com/docs/clone-function-references-v2) montre `MWG.Url().Category()` dans l’exemple de `Contains`, et `currentUrl.Category()` dans celui de `ToString`. Studio reconnaît cette méthode sur un objet `MWG.URL` et lui donne le type `MWG.UrlCategory`. Elle est distincte de `MWG.UrlCategories(...)`, dont le résultat est un vecteur.

1. Créer la liste **Category Whitelist** de type **Category** avec une entrée `General News`.
2. Importer [Category_Filtering.mwg](exemples/Category_Filtering.mwg). Dans **Catégories URL simulées**, sélectionner uniquement `General News`, puis cliquer sur **Appliquer**.
3. Simuler avec `General News` pour autoriser la requête, puis avec `Online Shopping` pour tester une catégorie absente. La règle fournie ne contient pas de branche ELSE, donc une condition fausse laisse la requête **Sans décision**.

Le simulateur utilise le premier libellé choisi pour l’URL cible, sans requête GTI. La comparaison respecte la casse. Si aucune catégorie n’est sélectionnée, `MWG.Url().Category()` reste **Indéterminée**. Pour les tests sans liste enregistrée, le validateur accepte aussi le vecteur de plusieurs libellés entre crochets de l’exemple Skyhigh. Un seul libellé entre crochets conserve le sens de référence à une ressource externe.

### Tester une liste de domaines

Dans **Listes SSE**, créer une liste de type **STRING** nommée `Sites` avec `example.org` et `example.net`, un domaine par ligne. Tester cette règle avec `https://example.org/`.

```text
ROUTINE FiltrerListe ON (Web.Request) {
    VECTOR<STRING> sites = MWG.StringListByName("Sites")
    IF Contains(sites, MWG.Url.Host) THEN {
        MWG.Block("Site présent dans la liste de test")
    }
}
```

Un appel nécessaire et indisponible interrompt la simulation avec un résultat indéterminé.

### Limites

- Aucun moteur Skyhigh n’est embarqué. Aucun déploiement, service GTI, inspection TLS, analyse antivirus, DLP, authentification ou téléchargement réel de listes ou de réglages du tenant.
- La structure de politique gérée par Skyhigh, les inclusions externes, les gestionnaires d’erreurs, la portée des routines et l’enchaînement réel des déclencheurs ne sont pas entièrement reproduits. Les expressions régulières propriétaires et certains types ou surcharges restent indisponibles.
- Les conversions, valeurs par défaut, comparaisons, URL, encodages et états HTTP sont des approximations locales. La validation peut manquer une erreur ou rejeter une construction propriétaire. **Sans décision** signifie qu’aucune décision terminale n’a été observée dans le fichier actif.
- Les exemples servent aux essais. Une autorisation explicite peut empêcher le traitement des déclencheurs suivants. Vérifier toute règle dans un environnement de test Skyhigh avant de la déployer.

## Développement

Version testée avec Node.js 22.23.5. Depuis ce répertoire, exécuter `npm ci`, puis `npm run dev` pour développer, `npm test` pour lancer les tests et `npm run build` pour régénérer le HTML autonome. Les tests de catalogue vérifient la cohérence interne de la résolution des appels. Ils ne constituent pas une certification Skyhigh.

| Source | Rôle |
| --- | --- |
| `src/signatures.js` et `src/catalog.js` | Signatures, surcharges, aide et types génériques |
| `src/language.js` | Analyse lexicale, syntaxique et typage |
| `src/runtime.js` | Interprétation et contexte de test local |
| `src/dateSimulation.js` et `src/encodingSimulation.js` | Horloge, formats de date, encodages et données binaires |
| `src/jsonSimulation.js`, `src/dataSimulation.js` et `src/vectorSimulation.js` | JSON, conversions, MAP et vecteurs |
| `src/lists.js` et `src/ListManager.jsx` | Listes typées, accès par nom et gestion des entrées |
| `src/MediaTypes.json` et `src/mediaCatalog.js` | Catalogue des types de média et sélection par groupe |
| `src/listCsv.js` et `src/CsvImport.jsx` | Lecture, validation, aperçu et export des CSV |
| `src/project.js` et `src/ProjectTransfer.jsx` | Format versionné, validation et transfert du projet complet |
| `src/Debugger.jsx` | Pas à pas, historique des variables et inspection des conditions |
| `src/breakpoints.js` | Gestion des points d’arrêt et suivi des lignes modifiées |
| `src/editor.jsx` | Intégration de CodeMirror, coloration et assistance |
| `src/samples.js` | Exemples et génération |
| `src/main.jsx` et `src/panels.jsx` | Interface et sauvegarde locale |
| `src/i18n.js` et `src/en.json` | Préférence de langue et traduction anglaise des libellés français |

## Références Skyhigh

- [Mowgli Language SSE](https://success.skyhighsecurity.com/docs/mowgli-language-sse)
- [Référence des fonctions](https://success.skyhighsecurity.com/docs/clone-function-references-v2)
- [Référence des procédures](https://success.skyhighsecurity.com/docs/procedures-reference)
- [Skyhigh Policy Code Essentials](https://success.skyhighsecurity.com/docs/skyhigh-policy-code-essentials)
- [Policy Code Triggers](https://success.skyhighsecurity.com/docs/policy-code-triggers-r2)
