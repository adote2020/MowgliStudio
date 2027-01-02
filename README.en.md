# Mowgli Studio

[Français](README.md) · **English**

Mowgli Studio is an independent, browser-based IDE for writing, validating and simulating Skyhigh SSE policies in MOWGLI. It runs in English or French without an account, a server or a connection to a proxy.

**[Open Mowgli Studio online](https://adote2020.github.io/MowgliStudio/)**

Your browser stores your rules locally. To move from the standalone HTML file to the website or switch computers, choose **File → Export project…** in your current workspace, then **File → Import project…** in the new one. Projects do not sync automatically.

## Choose the IDE language

The IDE opens in French by default. Choose **Affichage → Paramètres → Langue → English**. You can also click the gear icon in the sidebar. To switch back, choose **View → Settings → Language → Français**.

The interface changes immediately. Your browser remembers the language independently of your projects, even when you import one. Code, file names, list values and Skyhigh catalog entries stay unchanged. Existing traces keep the language used during the run. Run the simulation again for traces in your new language.

## Open the IDE and try the examples

To work offline, [download the project ZIP](https://github.com/adote2020/MowgliStudio/archive/refs/heads/main.zip), extract it and open [dist/index.html](dist/index.html) in Chrome or Edge. This file contains the application, fonts and signature reference. To run Studio on another computer, you only need this HTML file.

1. Open **filtrage-web.mwg**. With **Username** empty, the rule makes no decision. Enter `demo@example.org` in this field and click **Simulate** to trigger `MWG.Allow` on the trusted domain.
2. In **Simulator**, set **Target URL** to `https://example.org/doc`, then click **Simulate** or press **Ctrl+Enter**. This time the rule calls `MWG.Block`. Click a console entry to jump to the statement. **Variables** shows the last observed values.
3. Try `https://example.net/`. The rule makes no decision. The simulator never sends network requests to the URLs you enter.
4. Open **telechargements.mwg**, set **Trigger** to **Web.Response** and try `https://example.net/outils.exe`.
5. Click **Generate** to build a rule from conditions and an action. Review the preview, then create a file or append the routine to the active file. The generator runs offline and produces the same code for the same inputs.

Changing browser profiles, switching web addresses or moving the HTML file can make your saved workspace inaccessible. **Export the entire project before moving it.**

## Back up and share a project

1. Choose **File → Export project…**, review the contents, enter a file name and click **Export**. Your browser downloads one `.mowgli.json` file in version 1 of the project format, encoded as UTF-8 JSON.
2. On the other computer, open the latest Mowgli Studio. Choose **File → Import project…**, select the file and review the summary. Expand **View files, rulesets and lists** to check their names.
3. **Importing replaces the entire local project.** To keep a backup, click **Export current project before continuing**. Then choose **Replace project** or click **Cancel** to keep your current workspace.
4. Studio saves the restored project in the browser. Importing does not run any routines. Click **Simulate** when you are ready.

The backup includes all rule files, including closed files and unfinished drafts, Root Policy, rulesets and their execution order, typed SSE lists and their values, MAP key-value pairs, configuration objects, the full simulation context and JSON test values. It also restores open tabs, the active file, theme, editor font size and word wrap. Simulation traces and undo history belong to the current session.

**The project file is plain text.** Review code, lists, HTTP headers, identifiers, credentials and test data before sharing. The application and project data are separate. If the recipient needs an offline copy of Studio, include `dist/index.html`.

Studio checks the format, version, identifiers and types before replacing the project. If the file cannot be read, is incompatible or cannot be saved, your current project stays intact. The editor keeps MOWGLI syntax errors visible so you can resume work on unfinished drafts.

**Try a sample project.** Back up your work, then import [filtrage-demo.mowgli.json](exemples/filtrage-demo.mowgli.json). The active file calls a routine in a closed tab. The simulation allows `General News` and blocks `Games`. The project includes a Category list, a MAP, a local GTI configuration and Root Policy declarations.

To share just one rule, use **File → Export file** and **File → Import file…**. Importing a single `.mwg` file adds an independent copy to the existing project.

## Edit code

- Press **Ctrl+Space** for symbol and member suggestions. Try it after `MWG.Url.` or `MWG.Request.Headers.`. Press **Tab** to accept a suggestion. Hover over a call to see its signatures.
- Press **F8** to validate the active file. Each diagnostic shows a line and column. Click it to jump to the issue.
- Press **Ctrl+F** to search the file, **Ctrl+S** to save locally and **Alt+N** to create a file.
- Open **File** or right-click a tab and choose **Close all rule tabs**. Only **Root Policy** stays open. You can reopen any rule from the explorer with your edits intact.
- Click the book icon to open the local **MOWGLI reference**. Replace placeholders such as `arg1` and `arg2` with your own arguments.
- Open **Settings** to choose the theme, editor font size and word wrap. Drag the divider above the console to resize it.
- Drag the right edge of the explorer to read long rule names. Your browser remembers the width. Double-click the divider to restore the default width. To use the keyboard, press **Tab** to focus the divider, then **←** or **→** to resize and **Enter** to reset.

### Navigate and search the project

| Edit menu command | Shortcut | Result |
|---|---|---|
| Go to Definition | **F12** or **Ctrl+click** | Opens the declaration, including files with no open tab. |
| Find All References | **Shift+F12** | Groups definitions and uses by file. Click a result to select the matching code. |
| Go Back | **Alt+←** | Returns to the position before the jump. |
| Search in Project | **Ctrl+Shift+F** or the magnifying glass | Searches all rules and Root Policy, including comments. Use the match case and whole word options to narrow the results. |

For example, place the cursor on the name in `CALL "Telechargements"` and press **F12**. From the routine declaration, press **Shift+F12** to find related calls and `INCLUDE` statements. References respect local, global and shared Ruleset variable scopes.

On a list ID, a name passed to a list lookup or a configuration object, **F12** opens the corresponding entry. On a function, it opens the MOWGLI reference. On a key in `MWG.UserDefinedVar` or `MWG.ConnectionVariablesGet`, it finds the writes. If there are multiple definitions, choose one in the references panel. Use text search for names computed only at runtime.

**Error Lens** shows errors in red and warnings in amber at the end of the line. Hover over the message to see all diagnostics on that line. Turning it off in **Settings → Error Lens** keeps the underlines and the **Problems** tab. Exported projects include this setting.

### Format code

Use **Edit → Format Document** (**Shift+Alt+F**) to indent blocks in the active file or Root Policy. Studio adjusts spaces and line breaks while preserving strings, comments and statement order. Close any unfinished strings or blocks before trying again.

In **Settings**, choose **2, 4 or 8 spaces** for indentation. Enable **Format on save** to apply formatting on **Ctrl+S** or **File → Save**. This option is off by default. Background saves leave your typing untouched. Press **Ctrl+Z** to undo formatting in one step.

### Document routines

Place the cursor inside a routine and press **Shift+Alt+D**, or right-click a rule in the explorer and select **Document Routine**. To process every declaration in the active file, choose **Edit → Document All Routines in File**.

Studio inserts comments between `// @routine` and `// @endroutine`. Fill in the **Description** line with the intent of the rule. Run the command again after editing to refresh attributes, shared variables, lists, configurations, `CALL` and `INCLUDE` targets and possible actions. Studio preserves your description and personal `//` comments. The generated tags describe direct dependencies found in the code. They do not predict which branch will run.

### Track project tasks

Choose **View → TODO Tree** or use the list icon on the activity bar. Studio groups **TODO**, **FIXME**, **BUG**, **HACK** and **NOTE** markers by file. It scans `//` and `#` comments across all rules, including closed files and Root Policy.

```mowgli
// TODO Check Finance group memberships
STRING host = MWG.Url.Host  # FIXME Handle internal domains
```

Filter by text or filename, select a marker and click a task to jump to the line. Select the same marker again to clear the filter. The list updates as you type.

## SSE lists

Click **+** next to **SSE lists** in the explorer. The sidebar button and **View → SSE lists** open the same manager. Enter a name, choose a type and fill in the values.

- For **Category** and **MediaType**, check entries in the catalog.
- For **MAP**, add key-value pairs. Each key must be unique and nonempty.
- For other types, enter one value per line.

Click **Save**. Each list ID starts with `list_`. Studio keeps only the letters A–Z and a–z, digits and underscores from the name, preserving case. It removes spaces and special characters. For example, `Allow User : Facebook_Application Domains` becomes `list_AllowUserFacebook_ApplicationDomains`. IDs must be unique across all list types.

When you open or import an older project, legacy IDs remain available as aliases in rules and `ByID` calls. If IDs conflict, Studio keeps the original IDs to distinguish the lists. Renaming or deleting a list leaves existing code unchanged.

After saving, click an example in **Insert into code** or press **Ctrl+Space** in the editor. To try direct access, an existence check and a lookup by name, create a STRING list named `Allowed sites` with `www.skyhighsecurity.com` as its first entry.

```mowgli
ROUTINE ListExample ON (Web.Request) {
    VECTOR<STRING> sites = list_Allowedsites
    IF MWG.StringListByNameExists("Allowed sites") THEN {
        VECTOR<STRING> copy = MWG.StringListByName("Allowed sites")
        DEBUG(Contains(copy, MWG.Url.Host))
    }
}
```

Lookups by name require the exact name. An existence check returns `FALSE` if the list is missing or has a different type. A read with the wrong type produces a diagnostic for a literal name or a simulation error for a computed name. Local lists take precedence over JSON test values. For a MAP, use `MAP<STRING,STRING> roles = MWG.GetMapByName("Proxy roles")`, then `Get(roles, "IT")` or `HasKey(roles, "IT")`.

| List type | MOWGLI type | Lookup by name |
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

Append `Exists` to a lookup function name to check for a list. `MWG.GetMapByNameExists`, `MWG.SmartMatchListByName` and `MWG.SmartMatchListByNameExists` are local Studio extensions. Direct ID access works for every list type. The documented `ByID` functions are also available for STRING, IP, IPRANGE and REGEX.

The simulator supports IPv4 and IPv6 addresses, CIDR notation and start-to-end ranges. It uses RE2JS to match REGEX patterns against the entire string and approximates SMARTMATCH with the `*` wildcard. Certificates, categories and media types are text values for testing. Studio does not verify certificates or query GTI. Lists are shared across project files and saved in the browser. They do not sync with your tenant and are excluded from single-file code exports.

### Select URL categories

**Category** uses the offline Skyhigh SSE catalog bundled with Studio, with **105 categories in 13 groups**. Click a group name to expand it or check its box to select the entire group. A dash indicates a partial selection.

Search filters groups and categories. **All results** applies only to visible matches. **Selected** shows your choices across all groups, even with a filter active. Click an entry to remove it, then click **Save**. MOWGLI receives only the category labels.

CSV imports require one exact catalog label per line. Studio flags duplicates and unknown categories before making changes. Older projects retain entries marked **Outside the catalog** until you remove them. Use a full project export to transfer those legacy entries.

### Select media types

**MediaType** uses an offline catalog with **824 entries in 10 groups**. Check a whole group or click its name to select individual MIME types. Search by group or MIME label. **All results** selects only matching entries. Review all your choices under **Selected** and remove any unwanted entries before saving.

The 824 checkboxes represent 775 distinct labels. For example, you can select `video/webm` independently in **Audio**, **Streaming media** and **Video**. Each checked box adds one value to the MOWGLI vector, without the group name. You can access a list named `Files` by its ID, `list_Files`, or by name.

```mowgli
VECTOR<MediaType> types = MWG.MediaTypeListByName("Files")
IF Contains(types, MediaType.FromHeader()) THEN MWG.Block("Blocked media type")
```

CSV files require one exact MIME label per line. A label can occur up to the number of times it appears in the catalog. CSV files omit group names, so Studio assigns repeated labels in catalog order. Export the entire project to preserve the exact group selections. Legacy values marked **Outside the catalog** remain available until you remove them.

### Import and export CSV files

Each CSV file holds one list. See [Domaines.csv](exemples/Domaines.csv) for a single column and [Services.csv](exemples/Services.csv) for a MAP.

1. Open the target list in **SSE lists** or choose **New list**. Click **Import CSV** and select a UTF-8 file.
2. Check the preview, delimiter and **First row contains headers** setting. For an unnamed new list, Studio suggests the file name. Choose the list type. A header such as `Clé;Valeur` or `Key,Value` identifies a MAP.
3. For an existing list, choose **Append rows** or **Replace content**. A missing or duplicate MAP key stops the import and identifies the affected line. Blank lines are ignored.
4. Click **Apply to draft**, review the result and click **Save**. Until you save, **Cancel** restores the original content.

**Export CSV** downloads the displayed values, including valid draft changes, as `<list_ID>.csv`. The file uses UTF-8 with a byte order mark (BOM) and a semicolon delimiter. The exported headers are in French in both interface languages. Simple lists have one `Valeur` column. MAPs have two columns, `Clé` and `Valeur`. The list name and MOWGLI type are not columns.

Imports accept semicolons, commas or tabs, with or without a header. Wrap fields containing a delimiter or a quotation mark in double quotes. Escape a quotation mark inside a cell as `""`. A MAP value may be empty or span multiple lines. Simple lists require one entry per line.

## Configure Skyhigh engines

Open **Configuration** in the explorer or choose **View → Configuration**. Studio includes 32 typed templates and 14 objects based on resource names in the Skyhigh [function reference](https://success.skyhighsecurity.com/docs/clone-function-references-v2) and [procedure reference](https://success.skyhighsecurity.com/docs/procedures-reference). These examples do not describe the contents of your tenant. The templates use local aliases for catalog types. For example, Studio provides an object named `MWG.InternalSetting` for the generic type of the same name.

1. Choose **New object**, enter an identifier such as `MWG.MyGTI`, select `MWG.UrlCategorizationSetting` and click **Save**. Studio adds the `MWG.` prefix if needed and replaces spaces with underscores.
2. Click **Object** or **Call** to insert code at the cursor. **Compatible signatures** lists calls that accept the selected type as their first argument. Replace additional placeholders such as `arg2` and `arg3` with your values.
3. Use the object directly in rules and Root Policy. Configuration objects are read-only in MOWGLI. Studio checks their types during validation. Renaming or deleting an object leaves existing files unchanged. **Restore missing templates** restores only missing templates.

To simulate `MWG.CloudServiceID()`, choose **New object** and select `MWG.ApplicationType`. Keep the suggested identifier `MWG.CloudServiceID`, enter a **STRING value** (for example `00123`, without quotes) and save. Both `ToString(MWG.CloudServiceID)` and `ToString(MWG.CloudServiceID())` return `"00123"` with the leading zeros intact. To compare the service with another application, create a second object of the same type with a different name, such as `MWG.DemoApp`. Each object retains its own value in the exported project.

```mowgli
VECTOR<MWG.UrlCategory> allowed = MWG.WebUrlCategoryListByName("Category Whitelist")
VECTOR<MWG.UrlCategory> current = MWG.UrlCategories(MWG.MyGTI)
IF Overlaps(allowed, current) THEN MWG.Allow("Allowed category")
```

The [importable example](exemples/categories-configuration.mwg) uses the built-in generic template. Create a **Category** list named `Category Whitelist` containing `General News`. In **Simulated URL categories**, select `Games` and `General News`. One shared category is enough for `Overlaps` to return `TRUE`.

You can also initialize a typed object by putting its resource name in brackets, as in `MWG.UrlCategorizationSetting gti = ["DefaultCategorization"]`.

### Compatibility with older projects

The simulator preserves JSON test values saved in older projects. A predefined result for a categorization engine takes precedence over the categories selected for that engine. The console reports which test values were used and flags invalid legacy JSON drafts that Studio ignored. **Reset context** restores all simulation settings to their defaults.

The trace records supported activation calls such as `MWG.EnableContentInspection(MWG.EnableContentInspectionSetting)`. Studio does not decrypt traffic, run antivirus or DLP scans, or query GTI. Configure mock results under **Simulator → Engines**. An analysis with no available test result remains undetermined. In the simulator, `MWG.LAST_USED_config` refers to the most recent configuration object used during the current run.

Your browser stores configuration declarations. Exported code contains only references to them. Check that the objects exist in SSE under the expected names before deployment. Keep secrets and private keys out of Studio.

### Simulating Azure AD groups

In **Configuration**, search for `azure` and open **AzureDirLookupSetting**. The JSON directory contains five fictional accounts. Each key is a username and each value is an array of strings. Click **Add user**, replace the selected name, enter the groups between the brackets and click **Save**. You can also replace the entire JSON object.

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
    MWG.Allow("VPN access allowed")
}
```

Username matching is case-insensitive. An unknown user returns `[]` with a warning. A known user with no groups returns `[]` without a warning. To test the simulated account, replace `"thierry"` with `MWG.Username()`. The lookup leaves the transaction’s groups unchanged. Use `MWG.SetUserGroups(vect)` to replace them explicitly.

Each `MWG.AzureDirLookupSetting` object has its own directory. The browser stores these entries and project exports include them. Use fictional data. The simulator makes no Microsoft Graph requests.

## Visual rule flow

Run a simulation and open **Flow** in the bottom panel, or choose **View → Flow**. You can also start the simulation from this tab. Read the diagram from left to right. Numbers show the order of visits. Repeated calls in a loop create one card per visit.

- Blue **CALL** links show immediate calls. Purple **INCLUDE** links lead to children evaluated at the end of their parent routine.
- Dimmed cards identify disabled rules and trigger mismatches. Branches that were never reached stay out of the diagram. The card that stops the simulation shows the decision or error and the corresponding line.
- Click a card to open its rule, or click **CALL** or **INCLUDE** to find the instruction in the parent. The debug icon opens the variables at the recorded step.
- Use the arrows and playback button to review the trace without running code again. To advance execution, use **F10** and **F5**. While paused, the diagram shows only visits reached so far.
- Drag the top edge of the panel to resize it. Use the zoom controls and **Fit diagram** for larger projects. The diagram retains the first 1,000 visits and reports any additional visits omitted.

**Try it.** Back up your project before importing [parcours.mowgli.json](exemples/parcours.mowgli.json). Simulate the **Filtrage Web** ruleset with `Web.Request`. You will see six visits across three levels. Then change the URL to `https://blocked.example.org/` and run the ruleset again. **Domaine** blocks the request before **Decision** runs.

## Debugging and console output

Click the gutter to the left of a line number or press **F9** on the current line. A red dot appears. Click **Simulate** to pause **before** the marked statement. Comments, blank lines and skipped branches do not trigger a pause.

| Command | Effect |
| --- | --- |
| **F10** · Step into | Start at the first statement or execute the highlighted statement and pause at the next one. |
| **F5** · Continue | Resume until the next breakpoint or the end of the simulation. |
| **Shift+F5** · Stop | End a paused simulation. |
| **F9** | Toggle a breakpoint on the line containing the cursor. |
| **Shift+F9** | Create or edit a conditional breakpoint on this line. |

### Advanced debugging

Under **Settings → Advanced debugging**, switch all three tools on or off together or individually. All three are on by default. Regular breakpoints and stepping remain available in either case.

- **Watch** — Click the eye in **Variables** or **Debug**, or enter a name such as `compteur`, `MWG.UserDefinedVar("allow")` or `MWG.ConnectionVariablesGet("groups")` in **Watch**. The table follows the selected step, marks variables that are out of scope and shows the previous value when a value changes. The watch list stays in this browser and is excluded from project exports.
- **Inline values** — While paused or reviewing history in **Debug** or **Watch**, the editor shows values beside the code. Hover over a shortened annotation to read its contents. Annotations leave the source file unchanged.
- **Conditional breakpoints** — Right-click the breakpoint gutter or press **Shift+F9**. Enter a boolean MOWGLI expression without `IF` or `THEN`. A diamond marks the breakpoint. Disabling the option turns the diamonds into outlines and skips those breakpoints. Save a blank condition to restore a regular breakpoint.

To try it, set the condition `compteur == 2` on the addition line and add `compteur` to **Watch**.

```text
NUMBER compteur = 0
LOOP 5 {
    compteur = compteur + 1
    DEBUG(compteur)
}
```

**Simulate** pauses before the third addition. **F10** runs the addition and Watch shows the change from 2 to 3. **F5** finishes the loop. Conditions cannot call procedures or `Math.Random`. If evaluation fails, the console reports the problem and execution continues.

Open **Debug** to inspect the file, routine stack and variables in scope. For example, set a breakpoint on `STRING host` in the rule below. Press **F10** to see the value of `host`. Stepping follows Root Policy, ruleset members, `CALL` and deferred `INCLUDE` children in execution order. Loops can hit the same breakpoint several times.

While paused, you can review history and change breakpoints. Execution always resumes from the live pause. Editing code or simulation data requires a new run. Breakpoints stay in this browser and are excluded from exports. Use **Edit → Remove all breakpoints** to clear them across all files.

After clicking **Simulate**, click a condition in the console or open **Debug**. The editor highlights the relevant line. Use the arrows or slider to review recorded states without repeating calls.

A false condition takes the `ELSE` branch if one exists. **Not evaluated** means an earlier operand had already determined the result of an `AND` or `OR` expression. If a runtime error occurs, the last step preserves the variables available when execution stopped.

The local `DEBUG(value)` procedure accepts a variable or expression. It prints the result using the simulator’s `ToString` conversion and returns no value. An empty string appears as `""`. This example prints the host followed by a Boolean.

```mowgli
ROUTINE Diagnostic ON (Web.Request) {
    STRING host = MWG.Url.Host
    DEBUG(host)
    DEBUG(host == "example.org")
}
```

**Remove `DEBUG` before deployment.** Studio leaves this local extension in exported code. Debug output can contain sensitive information. Use fictitious test data.

Studio limits long traces to 1,000 steps or 40,000 values and preserves the paused and final states. The console reports omitted messages after 500 entries. The inspector shortens values longer than 2,000 characters.

## Root Policy

Open **Root Policy** at the top of the explorer or from **View**. This optional tab holds declarations shared by all files. Studio saves them automatically in the browser project, even if you close the tab. Choose **File → Export file** to save them separately as `Root Policy.mwg`.

To try sharing variables across two files, copy [declarations.mwg](exemples/root-policy/declarations.mwg) into **Root Policy**. Keep the variable names as shown so they match the sample files.

```mowgli
NUMBER compteur = 0
VECTOR<STRING> sites
```

Use **File → Import file…** to import [audit.mwg](exemples/root-policy/audit.mwg), then [test.mwg](exemples/root-policy/test.mwg). Simulate **test.mwg**. Each call to `Audit` increments `compteur` and appends the domain to `sites`. After two calls, the console shows `2` and a vector containing the same domain twice. Run the simulation again to verify that the counter starts at zero.

- Studio evaluates declarations in order, once per cycle, before the active file runs. They can use the HTTP context, SSE lists and previously declared variables. Click **Simulate** in the Root Policy tab to check initialization alone.
- Rules can read and write a global variable by name. Keep filtering decisions, assignments and routines in rule files.
- To start from an existing list, choose **Insert a list** and then **Declaration**. For example, `VECTOR<STRING> sites = list_DomaineBlacklist` initializes a copy of the list. A routine can then run `sites = Add(sites, MWG.Url.Host)`. For a MAP, use `MAP<STRING,STRING> roles = MWG.GetMapByName("Proxy roles")` followed by `roles = Set(roles, "IT", "allowed")`. Changes during simulation leave the saved SSE lists intact.
- Autocomplete identifies Root Policy variables. **Variables** and **Debug** mark them as **Global**. Click an initialization error to open the corresponding line in Root Policy.

### Initialize temporary variables

You can call `MWG.SetUserDefinedVar`, `MWG.ConnectionVariablesAdd`, `MWG.SetPropertyValue`, `MWG.SetPropertyLongValue` and `MWG.SetUserDefinedInitDone` directly in **Root Policy**. An `IF … THEN` block is optional. Only writes in the selected branch take effect.

```mowgli
MWG.SetUserDefinedVar("demo.doAllow", FALSE)
MWG.SetUserDefinedVar("demo.allowBy", "")
MWG.ConnectionVariablesAdd("mode", "standard")
```

Rules can then read `MWG.UserDefinedVar("demo.doAllow").ToBoolean` and `MWG.ConnectionVariablesGet("mode")`. Autocomplete suggests the keys. Each simulation resets both independent stores.

### Conditional global declarations

Use `IF`, `ELSE IF` and `ELSE` in **Root Policy** to declare variables or lists. Conditions can be nested. The simulator evaluates only the declarations in the selected branch, so it skips copying lists from the other branch. Mutually exclusive branches can declare the same name with the same type.

```mowgli
MWG.URL currentURL = MWG.Url()
IF MWG.Host(currentURL) == "www.google.com" THEN {
    STRING protocol = "https"
    STRING double_separator = "//"
}
```

In a rule, check the variable with `Valid` before using it. The editor knows its type even when the variable is absent from the current simulation.

```mowgli
IF Valid(protocol) THEN {
    DEBUG(protocol + ":" + double_separator)
}
```

With `https://www.google.com`, the console prints `https://`. With `https://example.org`, both strings are absent from **Variables**. For an exact URL comparison, use `currentURL.ToString == "https://www.google.com/"` because the simulator adds a trailing slash to a domain with no path.

## Routine attributes

Place optional attributes between the trigger list and the opening brace. Inside the square brackets, press **Ctrl+Space** to see available names.

```mowgli
ROUTINE verif_category ON (Web.Request, Web.Response, EmbeddedObject) [enabled="true", displayName="verif category", prerun="false"] {
    DEBUG("hello")
}
```

Both `enabled` and `prerun` accept `"true"` or `"false"`. Hover over the routine in **Outline** to see its `displayName`. Use `CALL "verif_category"` to call it. The simulator applies `enabled`. `Utils.IsInPreRun()` reads `prerun` from the active routine and defaults to `false`. This setting does not change rule order.

### Enable a rule and choose its triggers

The checkbox next to a rule in the explorer sets `enabled="true"` or `enabled="false"` in the routine header. Routines are enabled by default. Studio skips disabled routines, even when reached through `CALL` or `INCLUDE`. Their children do not run through that parent.

Right-click the rule name to select **Web.Request**, **Web.Response** and **EmbeddedObject** individually. The header updates immediately. **ON ANY** restores all triggers, including `Error`. An empty trigger list, `ON ()`, reserves the routine for explicit calls. Editing the header in the code also updates the checkboxes.

For a file without a header, the first criteria change wraps the existing code in a routine. If a single explorer row represents multiple routines, the checkbox applies to all of them. Use the context menu to choose which routine’s triggers to edit.

### Create and simulate a ruleset

1. Click **+** next to **Rulesets** in the explorer. Name the group, set **Enabled** and choose the triggers.
2. To create an empty group, click **Create a ruleset** without selecting a file. You can also select existing rules under **Project rules** and use the arrows to set their **Execution order**.
3. Inside an empty group, click **Create a rule…** to add its first rule. Use the pencil icon to add or remove existing rules, including the last one.
4. Click the group’s **▶** button to run it. This button is disabled for an empty group. Opening a member also lets you use **Simulate ruleset** or **Ctrl+Enter**.

**Standalone Rule** shows top-level rules that belong to no ruleset. When a rule joins a group, it appears there with its children. Several groups can reference the same file. Removing the rule from its last group or deleting that group returns it to **Standalone Rule** without deleting its code.

The simulator checks the group criteria first, then each rule’s criteria. It initializes Root Policy once per cycle and shares the transaction across members. Rules run from top to bottom. Each rule finishes its children before the next rule begins. A terminal decision, a stop instruction that ends the trigger or an error stops the run. If a member becomes a child, it stops running separately at the top level. The group retains its position in case it becomes a top-level rule again.

Studio saves ruleset names, criteria and execution order in the browser and in full project exports. A single `.mwg` export keeps its routine’s criteria.

### Reuse variables in later rules

Open files from the same ruleset so the editor can use their execution order. A declaration at the top level of a rule file or directly in its routine body is visible to later rules, including children run through `INCLUDE`. You can update the value without redeclaring it. Autocomplete and hover information show the source file. **Variables** and **Debug** distinguish **Ruleset** variables from **Global** variables declared in **Root Policy**.

For example, declare `VECTOR<STRING> blacklist = "example.org"` in **Root Policy**. Add the following two rules to the same ruleset in this order.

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
        MWG.Block("Site blocked")
    } ELSE {
        MWG.Allow("Site allowed")
    }
}
```

With `https://example.org/` as the target URL, the second rule blocks the request. If the first rule is skipped or stops before the declaration, reading `currentURL` reports an uninitialized variable. Declarations inside a conditional block or loop stay local. Each simulation starts fresh.

**Standalone Rule** does not inherit declarations from other rules in a ruleset. To share a variable across all rulesets and individual tests, declare it in **Root Policy**.

### Create a standalone rule

Right-click the **Standalone Rule** folder and choose **Create a rule…**. Enter a name, adjust the triggers, and click **Create rule**. Studio opens the file and adds it to the end of the folder, even if you were working in a ruleset.

### Create a rule directly in a ruleset

1. Right-click the **ruleset name** in the explorer and choose **Create a rule…**.
2. Enter a name such as `Video control`. The preview shows `Video_control.mwg` and its routine. The rule starts enabled and inherits the group’s triggers. You can adjust **Enabled**, **Web.Request**, **Web.Response** and **EmbeddedObject** before saving.
3. Click **Create rule**. Studio opens the file and adds it to the end of the ruleset. Drag it in the explorer to change its execution order.

The new rule is a top-level member. Creating it leaves other routines’ `INCLUDE` statements unchanged. To create a child instead, right-click a rule name and select **Create a child rule…**.

## Call a routine in the project

Import [appel-telechargements.mwg](exemples/appel-telechargements.mwg) or paste the following snippet into a new file in a project that contains `telechargements.mwg`.

```mowgli
CALL "Telechargements"
MWG.Allow("Site allowed")
```

Set the trigger to **Web.Request**. Try `https://example.org/setup.exe`, then `https://example.org/document.pdf`. The first run stops inside the called routine with the message `Extension interdite` (“Blocked extension”) from the sample code. In the second run, the console shows `Return from Telechargements` and the next line allows the site. Click a step to open the corresponding file in the debugger.

- After `CALL "`, autocomplete suggests the exact names of routines declared at the top level of project files, even in closed tabs. The file name can differ from the routine name. A STRING variable can also supply the name at runtime.
- Studio first looks for a declaration in the current file. If several other files define the same name, the call is ambiguous. A missing target produces a warning and stops the simulation if execution reaches the call.
- An explicit call ignores the target routine’s `ON` filter. Other top-level statements in the target file do not run. Files share the request, response, SSE lists and **Root Policy** variables. The caller’s local variables remain in its own scope.
- Reaching the end of the block or executing `END` returns control to the caller. `EXIT` and `MWG.Exit("Reason")` stop the trigger. `MWG.Block("Reason")` and `MWG.Allow("Reason")` end the entire simulation. Studio also accepts `MWG.Exit()` locally. Use the form with a reason for SSE.

## Organize child rules with INCLUDE

### Move a rule

Drag a rule by its name in the explorer. Its children move with it. You can move rules within a group, between two rulesets, or between a ruleset and **Standalone Rule**.

| Drop target | Result |
| --- | --- |
| Ruleset name | Appends the rule to the group, even if the group is empty or collapsed. |
| **Standalone Rule** | Appends the rule to the standalone list. |
| Top or bottom edge of another rule | Places the rule before or after the target at the same level. A line marks its new position in the execution order. |
| Center of another rule | Shows **+ Child** and adds the moved rule as the target’s last `INCLUDE`. |

When moving a file between rulesets, other groups that use it keep their references. If making a rule standalone or turning it into a child requires removing it from several groups, Studio lists the other affected groups and asks for confirmation. Editing a shared parent’s `INCLUDE` statements changes its code in every group that uses it.

After a move, check that rules declaring variables still come before the rules that use them. Run the simulation again to test the new order. You can also use the arrows in **Edit ruleset**.

Studio updates the affected `INCLUDE` statements and saves the project. **Undo move** is available for seven seconds. Studio rejects cycles and duplicates. To preserve the logic of conditions and loops, edit any inclusions inside those blocks by hand. Within a single file, top-level routines run in declaration order.

Click **▶ Simulate standalone rules** next to **Standalone Rule** to run the top-level rules in that section in the order shown. Explicit `CALL` and `INCLUDE` references still work. Root Policy initializes once per cycle. A terminal decision stops the current cycle. Outside a ruleset, the toolbar’s **Simulate** button runs only the active file and the routines it calls or includes.

### Create a child rule

If the parent already contains `INCLUDE "Jurisdiction"`, right-click the **Jurisdiction** warning in Explorer and choose **Create missing rule**. Studio opens `Jurisdiction.mwg` with an `ON ANY` routine and a selected `// TODO` comment. Type to replace it or find it later in **TODO Tree**. The parent keeps the original statement, its position and its conditions. Left-click the warning to jump to the include line.

In **Standalone Rule** or a ruleset, right-click the parent and choose **Create a child rule…**. If the file contains multiple routines, select the one to update. Enter the child’s name, check the preview and click **Create rule**.

Studio creates a `.mwg` file with an `ON ANY` routine, inserts `INCLUDE` just before the parent’s closing brace and opens the child in the editor. For a snippet with no routine, Studio appends the command to the file. If the parent already includes that child, the existing statement stays where it is. An earlier `END` still takes effect.

For example, enter `AI filter`. Studio creates `AI_filter.mwg`, keeps the label in `displayName` and inserts `INCLUDE "AI_filter"`. Studio flags file or routine names that are already in use before creating the child.

In `Redirections.mwg`, include two child rules in the order you want them to run.

```mowgli
ROUTINE Redirections ON (Web.Request) {
    IF MWG.Host(MWG.Url()) == "example.org" THEN {
        END (1)
    }
    INCLUDE "AI"
    INCLUDE "Translator"
}
```

Declare the `AI` and `Translator` routines in the project. After `INCLUDE "`, autocomplete suggests available rules. Studio looks for a technical name first. It also accepts a unique `displayName`, or a file name with or without the `.mwg` extension if that file contains at most one routine. A file with no routine declaration runs as an `ANY` rule.

- Expand the parent in **Standalone Rule** or a ruleset to open its children. The tree reflects the code, including branches that did not run. An arrow marks shared references. Studio flags missing children and reports errors for ambiguous references and cycles.
- `CALL` runs immediately. The simulator queues `INCLUDE` statements as it reaches them in executed branches. When the parent finishes normally, children run in order, subject to their own `ON` triggers. Each child finishes its descendants before the next child starts. **Root Policy** globals remain shared.
- `END (1)` ends the current routine and skips its remaining children. Inside a child, it returns control to the parent, which can proceed to the next child. A terminal decision, `EXIT` or an error stops the simulation. The console and debugger show the file and line for each step.
- The project acts as the local catalog. Studio does not reproduce tenant-specific SSE loading constraints. Choose **Export project…** to transfer the complete hierarchy.

**Try the sample hierarchy.** Back up your work and import [regles-enfants.mowgli.json](exemples/regles-enfants.mowgli.json). Simulate `Redirections.mwg` with `https://example.net/`. You should see `Redirections`, `AI` and `Translator` run, with the counter reaching `2`. With `https://example.org/`, only the stop message appears in the `DEBUG` output.

## What the simulator covers

Each simulation starts with a fresh context. By default, an allowed request is followed by a response in the same transaction. You can start from the active file or run a set of top-level rules. Use snippets without a routine to test expressions or sequences of statements.

Local validation covers typed variables, VECTOR and MAP collections, operators, calls and overloads, dot notation, `IF/THEN/ELSE`, `FOR`, `LOOP`, `BREAK`, `CONTINUE`, `ROUTINE`, `CALL`, `END` and `EXIT`. The catalog combines 861 function signatures and 149 procedure signatures from the two Skyhigh references with generic operations from the language guide.

The simulator implements a subset of the language. It handles URL hosts, paths and parameters, HTTP methods, headers and status codes, user identities and groups, string transformations, math and JSON functions, collections, control flow and basic block and allow decisions. Each run has a limit of 25,000 operations and a bounded call depth. The displayed time measures only the local interpreter.

### Identify the current rule

`RoutineName()` returns the name declared after `ROUTINE` as a `STRING`. During a `CALL` or `INCLUDE`, it returns the name of the routine being executed. Once a `CALL` returns, it reports the parent’s name again. For a rule without a header, Studio uses the file name without the `.mwg` extension.

```mowgli
ROUTINE VerifAcces ON ANY {
    STRING name = RoutineName()
    DEBUG(name)
    MWG.SetUserDefinedVar("demo.allowBy", name)
}
```

### Temporary simulation variables

`MWG.SetUserDefinedVar` creates a variable or replaces its value. Its name is a case-sensitive string. Routines run through `CALL` or `INCLUDE` and subsequent rules in the ruleset share these variables during the same simulation. Each new run starts with an empty store.

Inside `MWG.UserDefinedVar(`, type part of a name or press **Ctrl+Space**. **Enter** or **Tab** inserts the key with its quotes. Each suggestion shows the value type, file and line of the write. If several rules write to the same key, highlight the suggestion to see the other locations.

Autocomplete checks all project rules, including files in closed tabs. It recognizes quoted names and concatenations of fixed strings. You can still enter names computed at runtime. A suggestion does not guarantee that the rule that sets the variable has already run.

```mowgli
MWG.SetUserDefinedVar("demo.doAllow", TRUE)
MWG.SetUserDefinedVar("demo.allowBy", "Test")
IF ToBoolean(MWG.UserDefinedVar("demo.doAllow")) THEN {
    DEBUG(MWG.UserDefinedVar("demo.allowBy"))
}
MWG.SetUserDefinedVar("demo.doAllow", FALSE)
DEBUG(MWG.UserDefinedVar("demo.doAllow"))
```

The console prints `Test`, then `FALSE`. The **UDV** badge identifies these values in **Variables** and **Debug**. Select a write in the console to inspect its value at that step.

`MWG.UserDefinedVar` returns an `MWG.InternalVariant`. Use a conversion such as `ToBoolean`, `ToString`, `ToNumber` or `ToStringVector` to retrieve the expected type. In Studio, `Valid(MWG.UserDefinedVar("demo.doAllow"))` returns `FALSE` for a missing key and `TRUE` for a key containing the boolean value `FALSE`.

### Connection variables

Studio simulates one connection per run. `MWG.ConnectionVariablesAdd` creates or replaces a `STRING` value. To store Azure groups, convert the vector with `.ToString`.

```mowgli
VECTOR<STRING> groups = MWG.GetUserAzureGroups(MWG.AzureDirLookupSetting, "thierry")
MWG.ConnectionVariablesAdd("usergroups_azure", groups.ToString)
IF MWG.ConnectionVariablesHave("usergroups_azure") THEN {
    STRING stored = MWG.ConnectionVariablesGet("usergroups_azure")
    DEBUG(stored)
}
MWG.ConnectionVariablesRemove("usergroups_azure")
```

Keys are case-sensitive. In the simulator, `Get` returns `""` for a missing key. Use `Have` to distinguish a missing key from a stored empty string. `Remove` deletes a key if it exists.

Ruleset members, routines called with `CALL` and children executed by `INCLUDE` share these values across pauses until the simulation ends. Each new run starts with an empty store. A connection key and an `MWG.UserDefinedVar` key of the same name are independent.

The **Connection** badge identifies these values in **Variables** and **Debug**. Select a write in the console to inspect its value at that step. Press **Ctrl+Space** in `Get`, `Have` or `Remove` for keys from fixed names in `MWG.ConnectionVariablesAdd` calls across the project.

### Change the username and transaction properties

`MWG.SetUserName` immediately changes the value returned by `MWG.Username()`. The new name remains available in routines invoked through `CALL`, children run through `INCLUDE` and later rules in the ruleset. In **Based on username** mode, an empty name makes `MWG.IsAuthenticated()` return false. Each new simulation starts with the username entered in the panel.

```mowgli
MWG.SetPropertyValue("demo.originalUser", MWG.Username())
MWG.SetUserName("demo.editor")
MWG.SetPropertyValue("demo.role", "Editor")
DEBUG(MWG.Username())
DEBUG(MWG.GetStringProperty("demo.originalUser"))
DEBUG(MWG.GetPropertyValue("demo.role").ToString())
```

`MWG.SetPropertyValue` creates or replaces a `STRING`, `BOOLEAN`, `NUMBER`, `Net.IP` or `VECTOR<STRING>` property. Keys are case-sensitive. Properties remain independent of user-defined and connection variables even when their keys match. Each simulation starts with the properties entered in the panel.

`MWG.GetPropertyValue("key")` returns an `MWG.InternalVariant`. Use `Valid` to check for a key, `ToIPAddress` for an IP address and `ToStringVector` for a vector. You can also read a value with `MWG.GetStringProperty`, `MWG.GetBooleanProperty` or `MWG.GetNumberProperty`. The **Property** badge identifies values in **Variables** and **Debug**. Click the eye to track a property in **Watch**.

### Simulate the client computer and SCP data

In **Simulator**, enter `poste.example.org` in **Client Hostname**, just below the client IP address. Paste a JSON object into **SCP Client Info** or click **Insert example** when the field is empty. The sample contains 18 keys with fictional values, including `"systemname": "desktop-demo"`. Double the backslashes in Windows paths inside JSON, for example `"c:\\program files\\app"`.

```mowgli
STRING host = MWG.HostName()
STRING clientHostname = JSON.GetAsString(MWG.ClientSystemInfo, "systemname")
DEBUG(host)
DEBUG(clientHostname)
```

The console prints `poste.example.org` followed by `desktop-demo`. The two fields are independent. Both `MWG.HostName()` and JSON keys are case-sensitive. The simulator treats an empty SCP field as `{}` and returns an empty string for a missing or null key. If the JSON is invalid or its root is not an object, correct the input before running the simulation.

The generator offers both fields and lets you choose the SCP key. Studio saves these values in the browser and in exported projects. Replace real device data with fictional values before sharing a project.

### Simulate the authentication method

In **Simulator → Authentication Method**, select `SWPS`, `SAML`, `DIRECT` or `RBI`. The project saves this selection. Resetting the simulator or opening an older project without this field defaults to `SWPS`.

```mowgli
STRING method = MWG.AuthenticationMethod()
DEBUG(method)
IF NOT (EqualsCaseInsensitive(MWG.AuthenticationMethod, "SWPS")) THEN {
    END
}
DEBUG("SWPS")
```

Both forms return the same string. The first `DEBUG` prints the current selection. The second runs only for `SWPS`.

### Simulate Active Directory groups

The **Username** field starts empty and clears when you reset the simulator. `MWG.Username()` returns the entered value or an empty string to simulate an anonymous user.

In **Simulator → User groups**, enter the user’s AD groups on separate lines or separate them with commas. Give each distinguished name starting with `CN=` its own line, for example `CN=Support,OU=Groups,DC=example,DC=org`. An empty field produces an empty vector. Studio saves the input with the project and does not connect to a directory.

Enter `Employees, IT` and run the following code.

```mowgli
VECTOR<STRING> groups = MWG.UserGroups()
DEBUG(groups)
MWG.SetUserGroups(Add(groups, "Web Access"))
DEBUG(MWG.UserGroups())
```

The console first shows `["Employees","IT"]`, then `["Employees","IT","Web Access"]`. `MWG.SetUserGroups` **replaces the entire vector**. Here, `Add` keeps the existing groups. Routines called with `CALL`, children included with `INCLUDE` and later rules in the ruleset share the updated value. Each new simulation starts with the groups entered in the panel.

### Expanded simulator and cloud applications

Click the flask in the left toolbar or choose **View → Simulator**. The panel opens beside the code. Drag its right edge to resize it. Double-click to restore the default width. Studio remembers this width separately from the Explorer width. The compact panel on the right shares the same settings.

Blue labels show the MOWGLI calls associated with each field. For example, `MWG.Username()` reads the name and `MWG.SetUserName(…)` changes it. An ellipsis indicates required arguments. Hover over the blue text to see full signatures and return types.

| Tab | Settings |
|---|---|
| Request | Trigger, target URL, clock, categories, media types and HTTP method |
| Client | IP, hostname, network and DNS, SCP, authentication and groups |
| HTTP | Request headers and body, version and proxy |
| Internet | Local response status, headers and body, eight examples |
| Context | Execution, processes, progress, errors and customer data |
| Auth | Session, failure, IAM, SAML, MCP and IP identification |
| UCE | Private applications, device profiles, tag, egress IP and coaching |
| Engines | Antivirus, DLP, RBI and SSL / TLS for one cycle or all cycles |
| Properties | Transaction values, configurations and parameterized responses |
| Cloud | Service and application, categories, risk score, activity and groups |
| Reputation | GTI score, URL risk, source, content, TIE score and RBI flags |

In a fresh context, choose **Cloud → Insert example** and run [Cloud_Risques.mwg](exemples/Cloud_Risques.mwg). The rule blocks an upload for the `Storage` group. Change the application risk from **High** to **Low** and run again. The rule no longer blocks the upload. Scores and levels are independent so you can test your own thresholds. The project saves these simulated values. Studio never contacts remote services.

- A `MWG.CloudServiceID` object created in **Configuration** takes priority over **Service ID**. The application defaults to the service name and ID when its own fields are empty.
- Enter one group per line to assign the current service to those groups. To specify several members, enter `Storage = 00123, 00456`. IDs retain leading zeros.
- `MWG.SetApplicationActivity("Upload")` sets the application activity for this simulation. Studio uses the local convention `00123:Upload` for the ID and `Storage:Upload` for a group, category or subcategory paired with an activity. The cloud service stays unchanged.
- **Per-URL reputation** overrides the target URL defaults. If the URL changes or a function specifies a different URL, an unmatched address returns `0` and `Unverified`. Fragments are ignored. If the label is empty, `MWG.URLReputationString` returns the risk level.
- **Network and DNS** uses the local database. **Cloud** and **DCC** override this source for the target. The names `MWG.UrlCategorizedByCloundLookup` and `MWG.ApplicationHasUnverifiedRisc` follow the catalog. The `RBI.ApplyRiskyWebSettings` procedure only logs its options.

Under **Help → MOWGLI reference**, click **Export coverage (CSV)** to get the visible signatures, their type, return value and status. Clear the filters to export the entire catalog.

### UCE private applications

Open **Simulator → UCE** and select **Add** to create a fictitious application. Enter a name, unique ID, domain and protocol. Application groups, connector and TLS configuration ID are optional. Checkboxes control browser access, double encryption, sticky routing and the initial RBI flag. Studio selects the new application and leaves the target URL unchanged. Use the pencil to edit an entry or the trash icon to delete it.

Run [Applications_Privees.mwg](exemples/Applications_Privees.mwg) on **Web.Request** and switch between the sample applications.

| Example | Domain | Demo rule behavior |
|---|---|---|
| Atlas RH | `rh.example.org` | Browser access allowed, double encryption enabled |
| Orion Finance | `finance.example.org` | Access allowed, already marked for RBI |
| Forge Git | `git.example.org` | Browser access blocked, SSH protocol |
| Nova Lab | `*.lab.example.org` | Access allowed, sticky routing enabled |

In **Detect by domain** mode, `UCE.GetPrivateApp()` reads the current URL host, including after a rewrite. Exact matches take priority, followed by the most specific wildcard suffix. `*.lab.example.org` matches `test.lab.example.org` and excludes `lab.example.org`. Local detection ignores the port, path and protocol. Select **No application** to force a public destination. Without a match, `app == NULL` returns `TRUE` and `UCE.IsPrivateApp(app)` returns `FALSE`.

Separate **Device profiles** with commas. With the `Managed` profile, the demo preserves the initial RBI flag. Otherwise it calls `UCE.MarkForRBI(app)`. The RBI engine setting can also enable this flag. The tag set by `UCE.ApplyTagID` and temporary RBI marks persist across routines and through Web.Response. A new simulation starts with the configured values.

The project saves the catalog, profiles and selection. Resetting the simulation context preserves the applications and restores automatic detection. Studio does not contact a remote connector, certificate service or browser.

### UCE egress IP and coaching

Run [UCE_Egress.mwg](exemples/UCE_Egress.mwg) on **Web.Request** with automatic response enabled. In **Simulator → UCE → Egress IP**, click **Available** to disable the `Paris` profile and run again. Expand **Result → HTTP transaction** to check the egress IP and sessions.

| Call | Simulator behavior |
|---|---|
| `UCE.CustomEgressAvailable(id)` | Returns `TRUE` for an existing, available profile. IDs are case-sensitive. |
| `UCE.ApplyCustomEgress(id)` | Selects the dedicated IPv4 or IPv6 address. If the profile is missing or unavailable, Studio keeps the current egress and displays a warning. |
| `UCE.EnforceCustomEgressIP(id)` | Uses the dedicated IP or falls back to the first proxy egress IP. Studio uses `192.0.2.1` for this fallback when the pool is empty. |
| `UCE.EnforceCustomEgressIP(id, MWG.BlockSetting)` | On failure, blocks the transaction and reports the block setting ID. A blocked request skips the response. |
| `UCE.IngressCountry()` and `UCE.LicensedSeats()` | Read the country code under **Egress IP** and the licensed seat count under **Coaching**. |

After selection, `MWG.OutboundIPFromPool(0)` reads the effective address. Click **Shared IP** to open **Connection** and change the pool. Other indices, the client IP and DNS remain unchanged. Simulation does not affect real network routing.

`UCE.GetOutboundConnectionInfo(key)` returns JSON for the current host, a local DNS destination, an IP, the active profile ID or the connection ID. The local schema includes `destination`, `destinationIP`, `outboundIP`, `outboundPort`, `egressId`, `dedicated` and `ingressCountry`. Unknown destinations return `{}`. The reference marks this simulation as partial because the exact keys are undocumented. Under **JSON responses by destination**, enter a mapping such as `{"demo.example.org":{"region":"EU"}}` and click **Apply** to override the response for that key.

In **Coaching**, add initial sessions with their remaining duration in seconds. `UCE.StartCoachingSession("training", 30)` starts or renews the session. A zero or negative duration keeps its state unchanged. `UCE.IsCoachingSessionActive("training")` returns `FALSE` at expiry. In the example, set **Delay before Web.Response** to 35 seconds to see `TRUE` during the request and `FALSE` during the response. Only the coaching clock advances by this delay. No real wait is required. Debug pauses do not count.

Projects save the settings and initial sessions. Changes made by policy code last for the current transaction, including subroutines and the response.

### Simulate security engines

Open **Simulator → Engines**. Pick an engine and select a preset or edit a field to activate a scenario. Project exports include these settings. A call requiring a missing result remains undetermined unless the project already supplies a compatible test response for that object.

To try [Moteurs.mwg](exemples/Moteurs.mwg) in a new project, leave automatic responses enabled.

1. Under **All cycles**, choose **Antivirus → Clean file**, **DLP → No matches**, **RBI → Direct browsing** and **SSL / TLS → Valid certificate**. Run the simulation. Both cycles are allowed.
2. Return to **Antivirus**, select **Web.Response**, then **Simulated threat**. The request passes. The response displays `Demo.TestFile` and the rule calls `MWG.Block("AV")`.
3. Select **Restore shared settings** to remove the override. Editing a single cycle creates an independent copy of that engine’s settings. Changes to shared settings will no longer affect that copy.

| Engine | Local behavior |
|---|---|
| Antivirus | `MWG.BodyInfected`, `MWG.VirusNames`, `MWG.MalwareProbability` and `MWG.AVMitreTags` read independent values. The scenario supplies the verdict. The rule decides whether to block or continue. |
| DLP | Choose fixed results or **Search content**. In the latter mode, put `Internal only` in the Internet response body to test classification or `Restricted` for the dictionary. Literal searches ignore case. MWG calls inspect the body or a supplied string. `DLP.LocationMatch` can also inspect headers. |
| RBI | Configure identifiers, seats and session state. `RBI.MustBeIsolated()` indicates that isolation was required but unavailable. Set URL and session risk under **Reputation**. |
| SSL / TLS | Set protocols, ciphers, certificate details and chain status. An empty CN uses the URL host. Negative days indicate an expired certificate. A name such as `*.example.org` matches one subdomain level. |

Local DLP masks are 1 for headers, 2 for the body (including simulated attachments) and 3 for both. Local severity levels range from 1 to 5, from `SeverityInfo` to `SeverityCritical`. Use the catalog functions in your code. Chain checks use the configured states. The console records requests to create incidents, save evidence or apply RBI controls. Studio does not send files, start remote sessions or validate real certificates. Use fictional data only.

### Simulate a web round trip

With **Request → Web.Request**, **Automatically simulate Web.Response** is checked by default. Studio runs the active rule, standalone rules or selected ruleset for the request, then for the response from the **Internet** tab. Criteria apply separately to each cycle. An `ON ANY` routine may therefore run twice.

- `MWG.Block()` during the request prevents a response cycle. `MWG.Allow()` and `MWG.Exit()` end the current cycle. A response rule can still block the transaction. A redirect or locally generated response ends the simulation without contacting the simulated server.
- The URL, modified request headers, identity, groups, properties and temporary variables remain available. Root Policy runs in each cycle to refresh values such as `STRING cycleName = Trigger()`. To avoid resetting a value on the response, initialize it inside `IF Trigger() == "Web.Request" THEN { … }`.
- The console, debugger and flow diagram distinguish the two cycles. To pause only on the return path, use the breakpoint condition `Trigger() == "Web.Response"`.

Try [Aller_Retour.mwg](exemples/Aller_Retour.mwg) with **403 · Access denied**. The rule allows the request and then blocks the response. With the URL `https://blocked.example/`, it blocks the request immediately. Clear the checkbox to run the request alone or select `Web.Response` to test only the response. The project saves this choice.

### Simulate an Internet response

1. Click the flask in the left toolbar, then **Internet**. Under **Insert example**, select **200 · JSON API**. Inserting a response keeps automatic round trips or an embedded object already associated with a response. Otherwise it selects `Web.Response`.
2. Open [Internet_Local.mwg](exemples/Internet_Local.mwg) and run the simulation. The rule prints the status, MIME type, `lang` cookie, byte count and the value `alice` from the `user` field.
3. Choose **403 · Access denied** and run again. The same rule blocks the response. Expand **Result → HTTP transaction** to see the headers and body after the rules run.

For a custom scenario, click **Enable Web.Response** if needed. Enter a status from 100 to 599, one header per line and a UTF-8 body. Selecting HTML, JSON or text updates `Content-Type`. You can add multiple `Set-Cookie` lines. Invalid JSON triggers a warning and preserves the raw text. The simulator never contacts a server or executes HTML scripts.

```mowgli
STRING cycleName = Trigger()
IF cycleName == "Web.Response" THEN {
    DEBUG(MWG.StatusCode(MWG.Response()))
    DEBUG(MWG.Get(MWG.Headers(MWG.Response()), "Content-Type"))
    DEBUG(MWG.BodyAsString(0, MWG.BodySize()))
}
```

- `Trigger()` returns `Web.Response` and `MWG.CycleName()` returns `Response`. For embedded objects, check `InitialTrigger()`. The response becomes available at the start of the `Web.Response` cycle.
- The local server calculates `Content-Length` when both that header and `Transfer-Encoding` are absent. HEAD responses and statuses 1xx, 204 and 304 ignore the body. Rule changes last one simulation. Project exports retain your original inputs.
- Explicit media selections override `Content-Type` for `MediaType.Ensured()`. An explicit network measurement overrides the initial body size for `MWG.BytesRecvFromServer()`.
- HTML text extraction and language detection are approximate. The body is immediately available, without decompression or archive extraction. `MWG.BodyWordCount` counts non-overlapping literal occurrences.

### Test execution context, authentication and properties

1. Select `Web.Request` in **Request**. In **Auth**, choose `SAML`, enter `alice` and select **Authenticated**.
2. In **Properties**, click **Insert example** in each of the three empty fields. Run [Contexte_Auth.mwg](exemples/Contexte_Auth.mwg). The console shows `Request`, `SAML`, `25`, `50` and `Reader`. The rule allows the request.
3. In **Auth**, select **Failed**, enter `401` and `Denied`, then run again. The rule prints the code and blocks the request before reading the properties.

**Use fictional data only.** Studio stores these fields in plain text in the browser and in exported projects. It does not contact an identity provider or verify SAML signatures.

- **Context** supplies the simulated duration, last terminating rule, ruleset path and process information. `MWG.CycleName()` follows the trigger. To test an error, call `MWG.SetErrorHandler("Fallback")` followed by `Error.Throw(401, "Auth", "Denied")`. A routine such as `ROUTINE Fallback ON (Error) { DEBUG(Error.Message()) }` can then read the error within the same transaction.
- **Auth** shares the username and method with **Client**. **Based on username** follows changes made by `MWG.SetUserName`. Other states stay fixed. SAML uses the supplied attributes and domains. To accept a response, enable the corresponding option, leave the SAML error empty and pass a method, issuer and response. MCP compares the customer ID with the allowed ID. IP identification uses the first matching network.
- **Properties** accepts three JSON objects. Use `{"demo.limit":25}` for the transaction, `{"MWG.InternalSetting":{"demo.limit":50}}` for a configuration and `{"demo.role":[{"args":["alice","EU"],"value":"Reader"}]}` for a parameterized response. Add `"config":"MWG.InternalSetting"` to the response if the call uses that configuration.
- Build the arguments in order with `MWG.CreateParams` followed by `params = MWG.Add(params, value)`. Studio checks for an exact response first, then a named parameter, then the configuration and finally the transaction. Writes remain visible across `CALL`, `INCLUDE` and subsequent rules in the ruleset.

### Simulate networking and DNS

1. Under **Simulator → Network and DNS → Local DNS database**, add a host or edit the fictional samples. Enter a hostname without a scheme or port and one or more comma-separated IPv4 or IPv6 addresses.
2. Enter `192.0.2.10` in **Test a hostname or IP**. With the default samples, the preview shows `example.org` and `www.example.org`. Reverse lookups use the forward records. Hostnames must be unique regardless of case or a trailing dot.
3. Click **Apply**, set the target URL to `https://example.org/` and run [DNS_Local.mwg](exemples/DNS_Local.mwg). The console shows both addresses, both names associated with the IPv4 address, then `12`, `192.0.2.10` and `FR`.

Project exports include the database and network settings. Studio never contacts a DNS server. A lookup with no matches returns an empty vector. Clearing all entries also removes the samples.

| Call | Local behavior |
|---|---|
| `MWG.DNSLookupHost(name)` and `MWG.DNSLookupHostReverse(ip)` | Return a `VECTOR<Net.IP>` and a `VECTOR<STRING>` respectively. |
| `MWG.DestinationIP()` | First address of the current host or the literal IP in the URL. Use `Valid()` for unknown hosts. |
| `MWG.OriginalDestinationIP()` | Initial address or override from **Connection**. Stays fixed after `MWG.SetHost()`. |
| `MWG.ResolveHostViaDNS()` | Simulated lookup time for the current host in milliseconds in Studio. Returns zero for unknown hosts. |
| `MWG.UrlGeolocation()` | **Region** text for the current or specified URL. |
| `MWG.UrlCategorizedByForwardDNS(...)` and `MWG.UrlCategorizedByReverseDNS(...)` | Read the source selected in **Categorization**. A successful lookup alone does not set these flags. |

Use **Connection** to set egress addresses and ports, client location and tracing. `MWG.OutboundIPFromPool(0)` reads the first outbound proxy address. A missing index yields an invalid value. **Metrics** sets fixed byte counts and durations, including `MWG.GetConnectionRunTime()` in seconds. Empty fields on this tab default to zero.

Proxy procedures have partial support. `MWG.SetNextHopAddresses` records proxies in the HTTP transaction, using port 8081 for `TRUE` and 8080 for `FALSE` by default. `MWG.SetNextHopProxy` and `MWG.ProxyControl` log activation. Studio never connects to these proxies.

### Lists, maps and file transfers

Open [Listes_MAP.mwg](exemples/Listes_MAP.mwg) and run the simulation. Select a step in **Debug** to inspect the last lookup, the matching entry and its mapped value. Expand **Stored results** to inspect the results saved for the rule.

- `MWG.MapInList(keys, values, text)` returns the value at the index of the first exact key. `MWG.MapMatchInList` compares the entire input against each pattern in the first vector in order. Matching is case-sensitive. `*` matches zero or more characters and `?` matches one. A missing key or a short value vector yields `""`.
- `MWG.ListLastMatches()` returns the entry from the last lookup, such as a map key or a matching pattern. Studio returns `""` before the first lookup or after a miss. Routines share the result for the duration of a simulation. Breakpoint conditions leave it unchanged.
- `MWG.CacheListMatchInfo(result, name)` keeps the latest result per list name and returns the input boolean. `MWG.StoreListMatchInfo(RoutineName())` stores the cached results under the rule name and clears the cache. This local store is separate from user variables and resets on each simulation.
- `MWG.IsSmartMatchStringValid("finance* OR payroll*")` checks the subset used locally by `MWG.SmartMatch`. It supports patterns, double quotes, parentheses and the operators `NOT`, `AND`, `OR` in descending precedence. The reference marks validation and storage as partial.

To try a transfer, save your current project and import the [demo project](exemples/transferts.mowgli.json). It allows the PDF response from `files.example.org`. Change its header to `Content-Type: image/png` to see the rule block the response.

To configure an existing project, open **Configuration → New object**, select `UCE.FileTransferControlList`, keep `MWG.FileTransfers` and choose **Insert example → Save**. Each row pairs a domain with a catalog media type. `*.example.org` covers subdomains and excludes the root domain. `*` covers all domains. Project exports include these pairs.

```mowgli
BOOLEAN accepted = Contains(MWG.FileTransfers, MWG.Host(MWG.Url()), MediaType.Ensured())
```

`Contains` also accepts one type from `MediaType.FromHeader()`. The domain and at least one type must match the same row. During Web.Response, an explicit selection of confirmed types takes precedence over the header for `MediaType.Ensured()`. The rule decides what action to take. No files are sent over the network.

### Calendar, calculations and stopwatches

Import [Calendrier.mwg](exemples/Calendrier.mwg). Under **Simulator → Request → Simulation clock**, select 29 February 2024 at 01:00, **UTC+02:00** and a seed such as `demo`. Run the simulation. All four checks return `TRUE`. In GMT it is 23:00 the previous day. The remainder of 17 divided by 5 is 2 and the sorted array is `[2,7,12]`.

- `MWG.DayOfMonthIsInRange("1-7,29")` uses local days 1 to 31. Separate values and ranges with commas and no spaces. Both endpoints are included.
- `MWG.DayOfWeekIsInRange("1-5")` counts Sunday as 0 and Saturday as 6. For `MWG.DayOfYearIsInRange("0,59,365")`, January 1 is day 0. The `DateTime` functions use different conventions.
- `MWG.GMTTimeIsInRange("22:00","06:00")` accepts overnight ranges and optional seconds. You can also supply two full GMT dates such as `1 September 2012 09:06:03 PM` and `Sun, 2 September 2012 06:00:00 GMT`.
- `MWG.ModuloNumber` returns the signed remainder. A zero divisor stops the simulation with a diagnostic. `MWG.RandomNumber` generates an integer within inclusive bounds. An optional seed saved in the project lets you replay the sequence.
- `MWG.SortJSONArray` returns a JSON string. The local sort groups values by type (null, booleans, numbers, strings, arrays, objects), then sorts in ascending order. Objects and arrays are compared by their JSON text. The reference marks this approximation as partial.

Named stopwatches span routines and both cycles of a transaction. `StopWatch.Start("total")` starts or resumes a measurement, `StopWatch.Stop("total")` freezes it and `StopWatch.Reset("total")` stops and clears it. `StopWatch.GetMS` and `StopWatch.GetUS` return whole milliseconds and microseconds. Reading an uninitialized stopwatch produces a diagnostic.

After a run, open **Debug → Timings**. Total time includes calls and deferred children. Self time excludes them. Click a name to revisit the first available snapshot of that invocation. Measurements cover local interpreter execution and trace collection, excluding debugger pauses. A reading of `≈ 0 ms` is below the browser clock resolution. Timings do not predict SSE latency.

### Test a rule at a specific time

1. Import [DateTime_Encoding_Math.mwg](exemples/DateTime_Encoding_Math.mwg).
2. Under **Simulator → Simulation clock**, select 16 March 2026 at 10:15 and **UTC+02:00**.
3. Run the simulation. The console shows `16/Mar/2026:10:15:00 +0200`, `TRUE` for the 08:00–17:00 UTC range, then `1` for Monday. **Use current time** clears the fixed date and keeps the selected offset.

Each run uses one instant throughout the Root Policy, rules, calls and debugging pauses. The default is the browser time at the start of the run. Project exports include the fixed date and offset. A selected offset stays constant. **Browser time zone** follows the machine’s daylight saving rules.

| Functions | Local behavior |
|---|---|
| `DateTime.DayOfWeek()`, `DateTime.DayOfYear()` | Monday is 1, Sunday is 7, January 1 is day 1. |
| `DateTime.TimeIsInRange("22:00-06:00")` | Inclusive UTC range that can cross midnight. |
| `DateTime.IsInRangeISO(start, end)` | Inclusive bounds. A `Z` suffix or explicit offset takes precedence over the selected zone. A date-only end includes the entire day. |
| `DateTime.ToNumber()`, `DateTime.GetLocalTimezoneOffset()` | Unix timestamp and UTC offset in seconds. |
| `DateTime.ToISOStringWithMs()`, `DateTime.TimestampToISOString(n)` | UTC in `yyyy-MM-dd HH:mm:ss` format, with milliseconds for the first function. |
| `DateTime.DateToString`, `DateTime.TimeToString`, `DateTime.ToString` | Common formats including `dd/MM/yyyy`, `HH:mm:ss.fff`, `yyyy-MM-dd HH:mm:ss XXX`. Day and month names are in English. The simulator supports a subset of possible formats. |

### Encode data and verify calculations

Strings use UTF-8. `Encoding.Base64Encode("café")` returns `Y2Fmw6k=` and `Encoding.HexEncode("café")` returns `636166c3a9`. URL-safe Base64 retains `=` padding. Use the `DataRef` decoders for arbitrary bytes. HTTP bodies preserve those bytes even when the text preview is unreadable.

```mowgli
DATAREF payload = Encoding.DataRefHexDecode("fbff0001")
DEBUG(Encoding.Base64URLEncode(payload))
MWG.SetBody(MWG.Request(), payload)
DEBUG(Encoding.HexEncode(MWG.BodyData(MWG.Request())))
```

The console shows `-_8AAQ==` followed by `fbff0001`. Invalid Base64 input produces a warning and an empty DATAREF with the binary decoders. String decoding errors stop the simulation with a diagnostic.

`Math.Div(-17,5)` truncates toward zero and returns `-3`. `Math.Round(-2.5)` returns `-3`. A zero divisor produces `Infinity` with `Math.Div` and `NaN` with `Math.Modulus`. A negative square root produces a warning and `NaN`, which you can detect with `Valid`.

### Work with JSON objects, vectors and maps

Import [JSON_Collections.mwg](exemples/JSON_Collections.mwg), enter `Support, IT` under **User groups** and run the simulation. The console prints `Support | IT` followed by the formatted JSON object. The example reads a group vector, builds a map and retrieves it from a temporary variable with `ToStringToStringMap`.

```mowgli
JSON data = {"users":[{"id":7,"name":"Alice","groups":["Support","IT"]}]}
JSON user = JSON.ElementMatching(data, "users.id", 7)
IF Valid(user) THEN {
    VECTOR<STRING> groups = JSON.GetAsStringVector(user, "groups")
    DEBUG(Join(groups, " | "))
    DEBUG(JSON.SubNode(data, "users[0].name").AsString())
}
```

- Object and array literals use strict JSON syntax. To parse a string, use `JSON.FromString` and check its result with `Valid`. An explicit `null` is valid. A missing key or malformed JSON string produces an invalid value. In the simulator, `JSON.FromStringIgnoreErrors` returns `null` for malformed input.
- Operations such as `JSON.Set`, `JSON.ArrayAppend`, `Insert` and `Set` return a copy. Assign the result to keep the change. Indices start at zero. `GetRange(v, 1, 3)` selects indices 1 and 2, `Remove(v, 1, 3)` removes indices 1 through 3 and `Net.Get(ips, 1, 3)` reads three addresses starting at index 1.
- To simulate GTI IDs, open **Simulated URL categories → GTI mappings (optional)**. With the fictional mapping `{"12345":"Travel"}`, `ToWebUrlCategory(12345)` returns `Travel` and `ToIDString` reverses the lookup. An unmapped numeric ID retains its digits. Looking up an unmapped label produces a diagnostic. Project exports include this table.
- JSON integers are limited to JavaScript’s safe integer precision. The DLP and YouTube conversions preserve the supplied identifier without external lookups. `ToShortString` uses local labels. The MOWGLI reference flags these approximations.

### Test URLs, cookies and redirects

In **Simulator**, choose `Web.Request`, enter `https://example.org/docs` and add a `Cookie: lang=fr` line under **HTTP headers → Request**. Run this rule.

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

Open **Result → HTTP transaction**. The target is `https://example.org/docs?lang=fr`. The simulator models a redirect as a **302** response with a `Location` header. It stops the simulation without contacting the site. Run again with `Cookie: lang=en` to see the unchanged request.

- Routines, child rules and rules in the same ruleset share the transaction. Pause at a breakpoint to inspect it. Each new run starts from the form inputs.
- `MWG.Set`, `MWG.SetRaw` and `MWG.SetHost` update the supplied URL object. The first two procedures require an absolute HTTP or HTTPS URL in the simulator. `MWG.SetRaw` preserves the input text for `MWG.Raw`. `MWG.SetParameter` always targets the active transaction. `MWG.ParameterString` includes the leading `?`.
- With four or six arguments, `MWG.Redirect` uses the first argument as the destination. With five, it reads `MWG.InternalOriginalURL()`. Both `MWG.GenerateResponse` signatures end the simulation with status **200**, even with the legacy numeric argument.
- To test `MWG.GetPOSTFormElement("lang")`, select `POST`, add `Content-Type: application/x-www-form-urlencoded` and enter `lang=fr` under **HTTP bodies and version → Request body**. Simple multipart text fields are also supported.
- **HTTP proxy** includes an editable sample port and two fictional internal URLs. The error field supplies `MWG.ProtocolFailureDescription()`. `MWG.RequestID()` stays the same throughout a run and `MWG.SetClientIP` updates the address for subsequent rules.
- To test a response, select `Web.Response`. Add one `Set-Cookie` line per cookie. Bodies are UTF-8 text up to 100,000 bytes. Positions and lengths are in bytes. `MWG.BodyInsert`, `MWG.BodyRemove` and `MWG.BodyReplace` operate on the response.

Exported projects include HTTP headers and bodies. Use fictional cookies and test data.

### Check simulation support in the reference

Open **Help → MOWGLI reference**. Combine the simulation filter with a search and the **Functions** or **Procedures** filter. Each badge applies to one exact signature. For example, `MWG.Add` is available for HTTP headers and internal parameter lists.

| Badge | Meaning |
|---|---|
| 🟢 Available | The simulator runs this signature locally. |
| 🟠 Partial | The result is approximate, limited to specific cases or only logged as an activation. |
| 🔵 Configurable | The call uses simulator inputs, project lists or configuration objects. |
| 🔴 Unavailable | The editor recognizes the signature, but the simulator does not compute its result. |

### Manipulate strings and extract captures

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

Positions start at zero. `Slice`, `Erase` and `Replace` take a position followed by an optional length. `ReplaceFirst`, `ReplaceAll` and `EraseAll` search for literal text. To reuse captures in a regular expression replacement, write `"$1"` or `"\\1"`. Patterns use RE2 syntax. Lookarounds and backreferences inside the pattern are unsupported.

`ToRegExJSiList` converts a vector of strings into exact-match patterns. Use `RegExJSi.Add` to add a pattern to a list variable in memory. `RegExJSi.Append` returns a copy. Saved SSE lists remain unchanged. `RegExJSi.GlobToRegExJSi("*.pdf", TRUE)` converts wildcards to an anchored pattern. Use `MWG.GetAllMatching`, `MWG.GetAnyMatching`, `MWG.HasMatchingHeader` and `MWG.RemoveAllMatching` to work with simulated header values.

XML pattern and certificate name conversions are local approximations. `TextLanguage` estimates French, English, German, Spanish, Italian and Portuguese using common words. It returns an empty string when uncertain. `ToVolumeString` scales bytes in steps of 1,024 and rounds to the nearest integer.

### Match user groups with a regular expression

Enter `Support, Docs-Editors` in **User groups** and simulate this rule.

```mowgli
STRING role = "Editors"
RegExJSi pattern = ToRegExJSi("^Docs-" + role + "$")
BOOLEAN canEdit = MWG.UserGroups().ContainsMatch(pattern)
DEBUG(canEdit)
```

The result is `TRUE`. Replace `Docs-Editors` with `Docs-Readers` to get `FALSE`. The equivalent function call is `ContainsMatch(MWG.UserGroups(), pattern)`.

`ContainsMatch` searches each group name separately. An empty vector returns `FALSE`. Use `^VPN$` for an exact match or `(?i)^vpn$` to ignore case. The simulator uses RE2 and reports invalid or unsupported patterns on the conversion line. `ToRegExJSi` also accepts a temporary variable containing a string or a regular expression.

### Split and join user groups

```mowgli
STRING groups = "Support|VPN|Web"
VECTOR<STRING> items = groups.Split("|")
MWG.SetUserGroups(items)
STRING separator = ";"
MWG.ConnectionVariablesAdd("demo.UserGroups", MWG.UserGroups.Join(separator))
DEBUG(MWG.ConnectionVariablesGet("demo.UserGroups"))
```

The console shows `Support;VPN;Web`. Both method and function calls work. For example, `groups.Split("|")` and `Split(groups, "|")` return the same vector.

| Call | Return type | Behavior |
| --- | --- | --- |
| `Split(groups, "\|", FALSE)` | `VECTOR<STRING>` | Uses the entire delimiter, just like the two-argument form. |
| `Split(groups, "\|;", TRUE)` | `VECTOR<STRING>` | Splits at each vertical bar or semicolon. |
| `Split(groups, "\|", " ")` | `VECTOR<STRING>` | Trims spaces from both ends of each item. |
| `Join(items, ";")` | `STRING` | Inserts the separator between items. |
| `Join(items, items)` | `VECTOR<STRING>` | Concatenates two vectors of the same type, preserving order and duplicates. |

### Simulate media types

Open **Simulator → Simulated media types** below the URL categories. Under **Ensured**, select `application/pdf` followed by `image/png`. Under **Not ensured**, select `text/html`. Click **Apply**. The panel marks low-confidence types with `(?)`. Project exports include both selections.

Use **Load an SSE list** to copy a nonempty MediaType list containing only catalog entries into the active selection. Loading replaces that selection. Choosing a MIME type in one selection removes it from the other. Each checkbox adds one entry in selection order. An empty selection returns `[]`.

Import [MediaType_Check.mwg](exemples/MediaType_Check.mwg). The rule prints both vectors separately and blocks the request if it detects an image.

```mowgli
VECTOR<MediaType> current_mediatype = MediaType.Ensured()
DEBUG(current_mediatype)
DEBUG(MediaType.NotEnsured())
DEBUG(MediaType.FindMatch(current_mediatype, "image/*"))
```

With the selections above, the console prints `["application/pdf","image/png"]`, then `["text/html"]` and finally `1`. Indices start at zero. `FindMatch` accepts the wildcards `*` and `?` and returns `-1` if no element matches.

Studio simulates the [MediaType functions](https://success.skyhighsecurity.com/docs/clone-function-references-v2) and [FixContentType](https://success.skyhighsecurity.com/docs/procedures-reference) locally without downloading or inspecting any files.

| Call | Behavior in Studio |
| --- | --- |
| `MediaType.IsArchive()`, `IsAudio`, `IsDatabase`, `IsDocument`, `IsExecutable`, `IsImage`, `IsText`, `IsVideo` | True when any ensured MIME type belongs to the corresponding group. A MIME type can belong to several groups. |
| `MediaType.IsCompositeobject()` | Automatic mode recognizes archives, multipart types, RFC 822 messages and some Office and OpenDocument files. You can override the result with TRUE or FALSE. |
| `MediaType.FromHeader()`, `MWG.BodyMediaTypeFromHeader()` | Read Content-Type from the active request or response. EmbeddedObject uses the initial trigger. |
| `MediaType.NormalizedName(s)` | Normalizes casing, removes parameters and recognizes common MIME aliases. |
| `MediaType.FromExtension()` | Uses the filename in Content-Disposition or the URL path. The local table covers 106 common extensions. Unknown extensions return `[]`. |
| `MediaType.IsMagicBytesMismatch()` | Compares Content-Type with the ensured types that stand in for signature detection. Returns FALSE when either input is missing. |
| `MediaType.FixContentType()` | Uses the first ensured type to correct a missing or incompatible Content-Type in the simulated response. The change lasts for this simulation only. |

### Test multiple categories for a URL

Open **Simulator → Simulated URL categories**, select categories or groups from the same catalog used for SSE lists and click **Apply**. The selections belong to the simulation context and are included in project exports. Older projects with one category still work. **Add a test label** lets you keep test scenarios that use labels outside the catalog.

Select `Games` first, then `General News`, and run this code.

```mowgli
VECTOR<MWG.UrlCategory> active = MWG.UrlCategories(MWG.InternalSetting)
DEBUG(active)
DEBUG(MWG.Url().Category())
```

The first `DEBUG` call prints `["Games","General News"]` and the second prints `Games`. The vector preserves selection order and omits duplicates. The no-argument form `MWG.UrlCategories()` is a Studio shortcut. When a call specifies an engine, any JSON test values defined for that object take precedence.

To simulate an uncategorized URL, apply an empty selection. The vector is then `[]`. After a context reset, categorization remains **Undetermined** until you provide a selection.

### Test the first category

The [Skyhigh function reference](https://success.skyhighsecurity.com/docs/clone-function-references-v2) uses `MWG.Url().Category()` in the `Contains` example and `currentUrl.Category()` in the `ToString` example. Studio recognizes this method on an `MWG.URL` object. It returns a single `MWG.UrlCategory`. Use `MWG.UrlCategories(...)` for a vector.

1. Create a **Category** list named `Category Whitelist` with one entry, `General News`.
2. Import [Category_Filtering.mwg](exemples/Category_Filtering.mwg). In **Simulated URL categories**, select only `General News` and click **Apply**.
3. Simulate with `General News` to allow the request. Then select only `Online Shopping` and simulate again to test a category outside the list. The sample has no `ELSE` branch, so a false condition leaves the result at **No decision**.

The simulator uses the first selected label for the target URL without querying GTI. The comparison is case-sensitive. If no category is selected, `MWG.Url().Category()` remains **Undetermined**. For tests without a saved list, the validator also accepts the Skyhigh example’s bracketed vector of multiple labels. A single label in brackets still refers to an external resource.

### Test a domain list

In **SSE lists**, create a **STRING** list named `Sites`. Enter `example.org` and `example.net` on separate lines. Test this rule with `https://example.org/`.

```mowgli
ROUTINE FilterList ON (Web.Request) {
    VECTOR<STRING> sites = MWG.StringListByName("Sites")
    IF Contains(sites, MWG.Url.Host) THEN {
        MWG.Block("Site found in the test list")
    }
}
```

If the simulator reaches a required call that it cannot execute, it stops with an **Undetermined** result.

### Limitations

- Studio has no embedded Skyhigh engine. It does not deploy policies, query GTI, inspect TLS traffic, run antivirus or DLP scans, authenticate users, or download lists or settings from a tenant.
- Studio only partially reproduces the Skyhigh policy structure, external inclusions, error handlers, routine scope and trigger sequencing. Proprietary regular expressions and some types and overloads are unavailable.
- Conversions, default values, comparisons, URL handling, encodings and HTTP states are local approximations. The validator may miss an error or reject a proprietary construct. **No decision** means the simulator observed no terminal decision in the active file.
- The examples are for testing. An explicit allow decision can prevent later triggers from running. **Verify every rule in a Skyhigh test environment before deployment.**

## Development

Studio was tested with Node.js 22.23.5. From the project directory, run `npm ci` to install dependencies. Use `npm run dev` for development, `npm test` to run the test suite and `npm run build` to regenerate the standalone HTML file. The catalog tests check the internal consistency of call resolution. They do not certify compatibility with Skyhigh.

| Source | Purpose |
| --- | --- |
| `src/signatures.js` and `src/catalog.js` | Signatures, overloads, help and generic types |
| `src/language.js` | Tokenization, parsing and type checking |
| `src/runtime.js` | Interpreter and local test context |
| `src/dateSimulation.js` and `src/encodingSimulation.js` | Simulation clock, date formatting, encodings and binary data |
| `src/jsonSimulation.js`, `src/dataSimulation.js` and `src/vectorSimulation.js` | JSON, conversions, maps and vectors |
| `src/lists.js` and `src/ListManager.jsx` | Typed lists, lookup by name and entry management |
| `src/MediaTypes.json` and `src/mediaCatalog.js` | Media type catalog and group selection |
| `src/listCsv.js` and `src/CsvImport.jsx` | CSV parsing, validation, preview and export |
| `src/project.js` and `src/ProjectTransfer.jsx` | Versioned project format, validation and transfer |
| `src/Debugger.jsx` | Step controls, variable history and condition inspection |
| `src/breakpoints.js` | Breakpoint management and line tracking across edits |
| `src/editor.jsx` | CodeMirror integration, syntax highlighting and coding assistance |
| `src/samples.js` | Examples and code generation |
| `src/main.jsx` and `src/panels.jsx` | User interface and local storage |
| `src/i18n.js` and `src/en.json` | Language preference and English translations of French UI labels |

## Skyhigh references

- [Mowgli Language SSE](https://success.skyhighsecurity.com/docs/mowgli-language-sse)
- [Function reference](https://success.skyhighsecurity.com/docs/clone-function-references-v2)
- [Procedure reference](https://success.skyhighsecurity.com/docs/procedures-reference)
- [Skyhigh Policy Code Essentials](https://success.skyhighsecurity.com/docs/skyhigh-policy-code-essentials)
- [Policy Code Triggers](https://success.skyhighsecurity.com/docs/policy-code-triggers-r2)
