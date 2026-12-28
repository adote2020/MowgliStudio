import React, { useState } from 'react'
import {
  X,
  Plus,
  ChevronRight,
  ChevronDown,
  RotateCcw,
  Globe,
  Tag,
  UserRound,
  Network,
  ShieldCheck,
  ShieldX,
  ShieldQuestion,
  ShieldMinus,
  FlaskConical,
  ExternalLink,
  Search,
  FilePlus2,
  CornerDownLeft,
  BookOpen,
  Clock3,
  ArrowUpRight,
  Trash2,
  Play,
} from 'lucide-react'
import { triggers, references, signatures, help } from './catalog.js'
import { defaults, fields, operations, generate, template, httpMethods } from './samples.js'
import { analyze } from './language.js'
import { simulatedCategories, urlCategories, withCategories } from './urlCategories.js'
import { CategoryPicker } from './CategoryPicker.jsx'

export const decisions = {
  allowed: ['Autorisé', ShieldCheck],
  blocked: ['Bloqué', ShieldX],
  neutral: ['Sans décision', ShieldMinus],
  unknown: ['Indéterminé', ShieldQuestion],
}
export function Icon({ title, icon: I, onClick, active = false, children, ...rest }) {
  return (
    <button
      type="button"
      className={'icon ' + (active ? 'active' : '')}
      aria-label={title}
      title={title}
      onClick={onClick}
      {...rest}
    >
      {I ? <I /> : children}
    </button>
  )
}
export function Select({ value, onChange, options, ...props }) {
  return (
    <span className="select">
      <select {...props} value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((x) => (
          <option key={x}>{x}</option>
        ))}
      </select>
      <ChevronDown size={14} />
    </span>
  )
}
export function Modal({ title, close, children, wide = false }) {
  return (
    <div
      className="backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close()
      }}
    >
      <div className={'dialog ' + (wide ? 'wide' : '')} role="dialog" aria-modal="true" aria-label={title}>
        <div className="dialogTitle">
          <h2>{title}</h2>
          <Icon icon={X} title="Fermer" onClick={close} />
        </div>
        {children}
      </div>
    </div>
  )
}
export const categoryDialog = 'Catégories URL simulées'

export function SimulationCategories({ ctx, lists, apply, close }) {
  const [values, setValues] = useState(() => simulatedCategories(ctx))
  const [custom, setCustom] = useState('')
  const label = custom.trim()
  const historical = new Set(lists.filter((l) => l.kind === 'Category').flatMap((l) => l.values))
  return (
    <div className="modalBody simCategories">
      <CategoryPicker simulation values={values} onChange={setValues} />
      <div className="simCategoryInfo">
        <p>
          <code>MWG.UrlCategories()</code> renvoie les catégories dans l’ordre de sélection.
        </p>
        <p>
          <code>MWG.Url().Category()</code>{' '}
          {values.length ? (
            <>
              renvoie <strong>{values[0]}</strong>.
            </>
          ) : (
            'reste indéterminée si le vecteur est vide.'
          )}
        </p>
      </div>
      <details>
        <summary>
          <ChevronRight />
          Ajouter un libellé de test
        </summary>
        <form
          className="row"
          onSubmit={(event) => {
            event.preventDefault()
            if (!label || values.includes(label)) return
            setValues([...values, label])
            setCustom('')
          }}
        >
          <input
            aria-label="Libellé de test"
            list="historicalCategories"
            value={custom}
            placeholder="Ex. Social Media"
            onChange={(event) => setCustom(event.target.value)}
          />
          <datalist id="historicalCategories">
            {[...historical]
              .filter((value) => !urlCategories.has(value))
              .map((value) => (
                <option key={value} value={value} />
              ))}
          </datalist>
          <button className="secondary" disabled={!label || values.includes(label)}>
            <Plus />
            Ajouter
          </button>
        </form>
      </details>
      <div className="actions">
        <button className="secondary" onClick={close}>
          Annuler
        </button>
        <button className="primary" onClick={() => apply(withCategories(ctx, values))}>
          Appliquer · {values.length}
        </button>
      </div>
    </div>
  )
}
export function Simulator({ ctx, setCtx, result, go, close, run, chooseCategories }) {
  const categories = simulatedCategories(ctx)
  const set = (key) => (value) => setCtx({ ...ctx, [key]: value })
  const select = (key, opts) => <Select value={ctx[key]} options={opts} onChange={set(key)} />
  const input = (key, I) => (
    <span className="input">
      {I && <I size={15} />}
      <input spellCheck="false" value={ctx[key]} onChange={(e) => set(key)(e.target.value)} />
    </span>
  )
  const [label, Mark] = decisions[result?.decision] || []
  const response =
    ctx.trigger === 'Web.Response' || (ctx.trigger === 'EmbeddedObject' && ctx.initial === 'Web.Response')
  return (
    <aside className="simPanel">
      <div className="panelTitle">
        <FlaskConical size={17} className="accent" />
        Simulateur
        <div className="spacer" />
        <Icon icon={RotateCcw} title="Réinitialiser le contexte" onClick={() => setCtx({ ...defaults })} />
        <Icon icon={X} title="Masquer le simulateur" onClick={close} />
      </div>
      <div className="simScroll">
        <div className="fields">
          <label>Déclencheur{select('trigger', triggers)}</label>
          {ctx.trigger === 'EmbeddedObject' && (
            <label>Déclencheur initial{select('initial', triggers.slice(0, 2))}</label>
          )}
          <label>URL cible{input('url', Globe)}</label>
          <div className="simCategoryField">
            {categoryDialog}
            <button
              type="button"
              className="simCategoryButton"
              aria-haspopup="dialog"
              aria-label={categoryDialog + ' · ' + categories.length}
              title={categories.join('\n') || 'Choisir dans le catalogue Skyhigh'}
              onClick={chooseCategories}
            >
              <Tag size={15} />
              <span>
                {categories.join(', ') ||
                  (ctx.urlCategories ? 'Aucune catégorie' : 'Choisir des catégories…')}
              </span>
              {categories.length > 0 && <b className="count">{categories.length}</b>}
              <ChevronRight size={15} />
            </button>
          </div>
          <label>
            Méthode HTTP
            {select('method', httpMethods)}
          </label>
          <label>Adresse IP client{input('ip', Network)}</label>
          <label>Utilisateur{input('user', UserRound)}</label>
          <label>
            Groupe Utilisateurs
            <textarea
              rows={2}
              spellCheck="false"
              placeholder={'ENTREPRISE\\Support\nAccès Web'}
              aria-describedby="userGroupsHint"
              value={ctx.groups ?? ''}
              onChange={(e) => set('groups')(e.target.value)}
            />
          </label>
          <small id="userGroupsHint">Groupes AD séparés par des virgules ou des retours à la ligne.</small>
          {response && <label>Statut HTTP{input('status')}</label>}
          <details>
            <summary>
              <ChevronRight />
              En-têtes HTTP <span className="count">{ctx.headers.split('\n').filter(Boolean).length}</span>
            </summary>
            <label>
              Requête
              <textarea rows={3} value={ctx.headers} onChange={(e) => set('headers')(e.target.value)} />
            </label>
            {response && (
              <label>
                Réponse
                <textarea
                  rows={3}
                  value={ctx.responseHeaders}
                  onChange={(e) => set('responseHeaders')(e.target.value)}
                />
              </label>
            )}
          </details>
        </div>
        <div className="resultSection">
          <div className="sectionTitle">
            Résultat{' '}
            {result && (
              <small>
                <Clock3 size={12} />
                {result.ms} ms
              </small>
            )}
          </div>
          {result ? (
            <div className={'verdict ' + result.decision}>
              <Mark size={24} />
              <div>
                <strong>{label}</strong>
                <p>{result.reason}</p>
                {!!result.line && (
                  <button className="lineLink" onClick={() => go(result.line)}>
                    {result.file !== result.entry && result.file + ' · '}Ligne {result.line}{' '}
                    <ArrowUpRight size={13} />
                  </button>
                )}
              </div>
            </div>
          ) : (
            <button className="secondary full" onClick={run}>
              <Play size={15} />
              Lancer la simulation
            </button>
          )}
        </div>
      </div>
    </aside>
  )
}
export function Generator({ insert, create }) {
  const [rule, set] = useState(template)
  const code = generate(rule),
    ok = /^[a-zA-Z]\w*$/.test(rule.name) && analyze(code).valid
  const change = (o) => set({ ...rule, ...o })
  return (
    <div className="modalBody generator">
      <div className="pair">
        <label>
          Nom de la routine
          <input autoFocus value={rule.name} onChange={(e) => change({ name: e.target.value })} />
        </label>
        <label>
          Déclencheur
          <Select
            options={[...triggers, 'ANY']}
            value={rule.trigger}
            onChange={(trigger) => change({ trigger })}
          />
        </label>
      </div>
      <div className="row">
        <b>Conditions</b>
        <div className="spacer" />
        {rule.conditions.length > 1 && (
          <Select
            aria-label="Combiner"
            options={['AND', 'OR']}
            value={rule.join}
            onChange={(join) => change({ join })}
          />
        )}
        <button
          className="textBtn"
          onClick={() => change({ conditions: [...rule.conditions, { ...template.conditions[0] }] })}
        >
          <Plus />
          Ajouter
        </button>
      </div>
      {rule.conditions.map((c, i) => {
        const update = (o) =>
          change({ conditions: rule.conditions.map((a, j) => (i === j ? { ...a, ...o } : a)) })
        return (
          <div className="condition" key={i}>
            <Select
              aria-label="Champ"
              options={Object.keys(fields)}
              value={c.field}
              onChange={(field) => update({ field })}
            />
            <Select
              aria-label="Opérateur"
              options={Object.keys(operations)}
              value={c.op}
              onChange={(op) => update({ op })}
            />
            {c.field === 'En-tête' && (
              <input
                aria-label="Nom de l’en-tête"
                value={c.header}
                onChange={(e) => update({ header: e.target.value })}
              />
            )}
            <input aria-label="Valeur" value={c.value} onChange={(e) => update({ value: e.target.value })} />
            {rule.conditions.length > 1 && (
              <Icon
                icon={Trash2}
                title="Supprimer la condition"
                onClick={() => change({ conditions: rule.conditions.filter((_, k) => k !== i) })}
              />
            )}
          </div>
        )
      })}
      <div className="pair">
        <label>
          Action
          <Select
            options={['Bloquer', 'Autoriser']}
            value={rule.action === 'Block' ? 'Bloquer' : 'Autoriser'}
            onChange={(a) =>
              change({
                action: a === 'Bloquer' ? 'Block' : 'Allow',
                reason: a === 'Bloquer' ? 'Domaine interdit' : 'Accès autorisé',
              })
            }
          />
        </label>
        <label>
          Motif
          <input value={rule.reason} onChange={(e) => change({ reason: e.target.value })} />
        </label>
      </div>
      <pre>{code}</pre>
      {!ok && <p className="error">Vérifiez le nom de la routine et les valeurs saisies.</p>}
      {rule.action === 'Allow' && <small>MWG.Allow interrompt aussi les déclencheurs suivants.</small>}
      <div className="actions">
        {insert && (
          <button className="secondary" disabled={!ok} onClick={() => insert('\n\n' + code, true)}>
            <CornerDownLeft />
            Ajouter au fichier
          </button>
        )}
        <button className="primary" disabled={!ok} onClick={() => create(rule.name + '.mwg', code)}>
          <FilePlus2 />
          Créer un fichier
        </button>
      </div>
    </div>
  )
}
export function Library({ insert }) {
  const [q, setQ] = useState(''),
    [mode, setMode] = useState('Tout')
  const matches = signatures.filter(
    (s) =>
      (mode === 'Tout' || (mode === 'Procédures') === (s.result === 'VOID')) &&
      s.label.toLowerCase().includes(q.toLowerCase()),
  )
  return (
    <div className="modalBody library">
      <div className="row">
        <span className="input">
          <Search size={16} />
          <input
            autoFocus
            placeholder="Rechercher une signature, un type…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </span>
        <Select
          aria-label="Type de référence"
          options={['Tout', 'Fonctions', 'Procédures']}
          value={mode}
          onChange={setMode}
        />
      </div>
      <small>{matches.length} signatures · Cliquez pour insérer au curseur</small>
      <div className="matches">
        {matches.map((s) => (
          <button
            key={s.label}
            onClick={() =>
              insert(s.memberExample || s.name + '(' + s.args.map((a, i) => 'arg' + (i + 1)).join(', ') + ')')
            }
          >
            <div>
              <code>{s.label}</code>
              {help[s.name] && <p>{help[s.name]}</p>}
            </div>
            <Plus size={15} />
          </button>
        ))}
      </div>
      <b>
        <BookOpen size={16} /> Documentation Skyhigh
      </b>
      <div className="links">
        {Object.entries(references).map(([k, v]) => (
          <a target="_blank" rel="noreferrer" key={k} href={'https://success.skyhighsecurity.com/docs/' + v}>
            {k} <ExternalLink size={12} />
          </a>
        ))}
      </div>
    </div>
  )
}
