import { tr } from './i18n.js'
import React, { useState } from 'react'
import {
  ArrowDown,
  ArrowUp,
  ChevronDown,
  ChevronRight,
  Layers,
  Pencil,
  Play,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { Icon, Select } from './panels.jsx'
import { parentRoutines } from './childRule.js'
import { isEnabled, ruleEvents, toggleEvent, eventText, prepareMember } from './ruleSettings.js'

export const rulesetTitle = 'Créer un Ruleset'
export const editRulesetTitle = 'Modifier le Ruleset'
export const memberTitle = 'Créer une règle dans le Ruleset'
export const standaloneRuleTitle = 'Créer une règle autonome'
export const standaloneTitle = 'Standalone Rule'

export function RuleCheck({ row, label, change }) {
  const nodes = parentRoutines(row.target.program, row)
  const some = nodes.some(isEnabled)
  const all = nodes.every(isEnabled)
  return (
    <input
      className="ruleCheck"
      type="checkbox"
      checked={all}
      ref={(el) => {
        if (el) el.indeterminate = some && !all
      }}
      title={all ? tr('Désactiver ') + label : tr('Activer ') + label}
      aria-label={tr('Activer ') + label}
      onChange={(e) => change(row, { enabled: e.target.checked })}
    />
  )
}

function Events({ events, change }) {
  return (
    <>
      {ruleEvents.map((event) => (
        <label key={event}>
          <input
            type="checkbox"
            checked={events.includes('ANY') || events.includes(event)}
            onChange={(e) => change(toggleEvent(events, event, e.target.checked))}
          />
          {event}
        </label>
      ))}
    </>
  )
}

export function RuleCriteria({ program, row, change }) {
  const nodes = parentRoutines(program, row)
  const [name, choose] = useState(row.routine)
  const node = nodes.find((n) => n.name === name) ?? nodes[0]
  const events = node?.events ?? ['ANY']
  const update = (next) => change({ ...row, routine: node?.name }, { events: next })
  return (
    <div className="ruleCriteria">
      {nodes.length > 1 && (
        <Select aria-label="Routine" value={node.name} options={nodes.map((n) => n.name)} onChange={choose} />
      )}
      <div className="row">
        <b>{tr('Déclencheurs')}</b>
        <button
          className="textBtn"
          title={tr('Tous les déclencheurs, y compris Error')}
          onClick={() => update(['ANY'])}
        >
          ON ANY
        </button>
      </div>
      <Events events={events} change={update} />
      {!events.length && <small>{tr('ON () · Appel par CALL uniquement')}</small>}
      {events.includes('Error') && <small>{tr('Le déclencheur Error est conservé.')}</small>}
      {!node && <small>{tr('Modifier un critère crée l’en-tête de la routine.')}</small>}
    </div>
  )
}

function Criteria({ enabled, enable, events, change }) {
  return (
    <div className="rulesetCriteria">
      <label>
        <input type="checkbox" checked={enabled} onChange={(e) => enable(e.target.checked)} />
        Enabled
      </label>
      <Events events={events} change={change} />
    </div>
  )
}

export function MemberForm({ group, programs, save, close }) {
  const [name, setName] = useState('')
  const [enabled, enable] = useState(true)
  const [events, change] = useState(group?.events ?? ruleEvents)
  const [error, report] = useState('')
  const plan = prepareMember(programs, group, name, events, enabled)
  function submit(e) {
    e.preventDefault()
    if (!plan.file) return
    try {
      save(plan)
    } catch (error) {
      report(error.message)
    }
  }
  return (
    <form className="modalBody childRule" onSubmit={submit}>
      <p>
        {tr('La règle sera ajoutée à la fin de')} <strong>{group?.name ?? standaloneTitle}</strong>.
      </p>
      <label>
        {tr('Nom de la règle')}
        <input
          autoFocus
          required
          value={name}
          placeholder={tr('Ex. Contrôle des téléchargements')}
          onChange={(e) => {
            setName(e.target.value)
            report('')
          }}
        />
      </label>
      <Criteria enabled={enabled} enable={enable} events={events} change={change} />
      {group && (!group.enabled ? (
        <small className="warn">{tr('Ce Ruleset est désactivé.')}</small>
      ) : (
        !events.some((event) => group.events.includes(event)) && (
          <small className="warn">{tr('Aucun déclencheur commun avec le Ruleset.')}</small>
        )
      ))}
      {plan.file && (
        <div className="includePreview">
          <p>
            {tr('Fichier')} <strong>{plan.file}</strong>
          </p>
          <pre>{plan.code}</pre>
        </div>
      )}
      {(plan.error || error) && (
        <span className="error" role="alert">
          {plan.error || error}
        </span>
      )}
      <div className="actions">
        <button type="button" className="secondary" onClick={close}>
          {tr('Annuler')}
        </button>
        <button type="submit" className="primary" disabled={!plan.file}>
          {tr('Créer la règle')}
        </button>
      </div>
    </form>
  )
}

export function RulesetForm({ initial, groups, roots, save, close }) {
  const [name, setName] = useState(initial?.name ?? '')
  const [enabled, enable] = useState(initial?.enabled ?? true)
  const [events, change] = useState(initial?.events ?? ruleEvents)
  const [members, setMembers] = useState(initial?.members ?? [])
  const [deleting, confirmDelete] = useState(false)
  const options = new Set(roots.map((row) => row.file))
  const duplicate = groups.some((g) => g !== initial && g.name.toLowerCase() === name.trim().toLowerCase())
  const valid = name.trim() && !duplicate
  function remove(file) {
    setMembers(members.filter((f) => f !== file))
  }
  function move(i, step) {
    const next = [...members]
    next.splice(i + step, 0, ...next.splice(i, 1))
    setMembers(next)
  }
  return (
    <form
      className="modalBody rulesetForm"
      onSubmit={(event) => {
        event.preventDefault()
        if (valid && !deleting) save({ name: name.trim(), enabled, events, members })
      }}
    >
      <label>
        {tr('Nom du Ruleset')}
        <input
          autoFocus
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={tr('Ex. Contrôles de navigation')}
        />
      </label>
      {duplicate && (
        <span className="error" role="alert">
          {tr('Ce nom de Ruleset existe déjà.')}
        </span>
      )}
      <Criteria enabled={enabled} enable={enable} events={events} change={change} />
      {!events.length && (
        <small className="warn">{tr('Aucun déclencheur sélectionné. Ce Ruleset ne s’exécutera pas.')}</small>
      )}
      <div className="memberColumns">
        <section>
          <b>{tr('Règles du projet')}</b>
          <div>
            {[...options].map((file) => (
              <label key={file}>
                <input
                  type="checkbox"
                  checked={members.includes(file)}
                  onChange={(e) => (e.target.checked ? setMembers([...members, file]) : remove(file))}
                />
                {file}
              </label>
            ))}
          </div>
        </section>
        <section>
          <b>
            {tr('Ordre d’exécution')} <span className="count">{members.length}</span>
          </b>
          <div>
            {!members.length && (
              <p>{tr('Vous pouvez enregistrer ce Ruleset vide et créer sa première règle ensuite.')}</p>
            )}
            {members.map((file, i) => (
              <div key={file} className="memberRow">
                <small>{i + 1}</small>
                <span>
                  {file}
                  {!options.has(file) && <small className="warn"> {tr('· via INCLUDE uniquement')}</small>}
                </span>
                <Icon icon={ArrowUp} title={tr('Monter ') + file} disabled={!i} onClick={() => move(i, -1)} />
                <Icon
                  icon={ArrowDown}
                  title={tr('Descendre ') + file}
                  disabled={i === members.length - 1}
                  onClick={() => move(i, 1)}
                />
                <Icon icon={X} title={tr('Retirer ') + file} onClick={() => remove(file)} />
              </div>
            ))}
          </div>
        </section>
      </div>
      <small>
        {tr('Les enfants suivent leur parent via INCLUDE. Seules les règles sans Ruleset apparaissent dans')} {standaloneTitle}.
      </small>
      {deleting ? (
        <div className="removeList">
          <p>{tr('Supprimer le Ruleset «')} {initial.name} {tr('» en conservant tous les fichiers ?')}</p>
          <button type="button" className="secondary" onClick={() => confirmDelete(false)}>
            {tr('Annuler')}
          </button>
          <button type="button" className="secondary error" onClick={() => save(null)}>
            {tr('Supprimer le Ruleset')}
          </button>
        </div>
      ) : (
        <div className="actions">
          {initial && <Icon icon={Trash2} title={tr('Supprimer le Ruleset')} onClick={() => confirmDelete(true)} />}
          <div className="spacer" />
          <button type="button" className="secondary" onClick={close}>
            {tr('Annuler')}
          </button>
          <button type="submit" className="primary" disabled={!valid}>
            {tr(initial ? 'Enregistrer' : rulesetTitle)}
          </button>
        </div>
      )}
    </form>
  )
}

function Group({ group, roots, edit, create, context, toggle, run, render, active, dropZone }) {
  const [open, expand] = useState(true)
  const rows = group.members.flatMap((file) => roots.filter((row) => row.file === file))
  return (
    <div className="rulesetGroup">
      <div className="groupHeading" {...dropZone(null, expand, group)}>
        <button
          className="icon"
          aria-expanded={open}
          aria-label={(open ? tr('Réduire ') : tr('Développer ')) + group.name}
          onClick={() => expand(!open)}
        >
          {open ? <ChevronDown /> : <ChevronRight />}
        </button>
        <input
          className="ruleCheck"
          type="checkbox"
          aria-label={tr('Activer le Ruleset ') + group.name}
          checked={group.enabled}
          onChange={() => toggle(group)}
        />
        <button
          className={'groupName' + (active === group.name ? ' chosen' : '')}
          title={group.name + ' · ON ' + eventText(group.events) + tr('\nDéposer ici pour ajouter une règle à la fin du Ruleset')}
          onClick={() => expand(!open)}
          aria-haspopup="menu"
          onContextMenu={(e) => context(e, group, expand)}
        >
          <span>{group.name}</span>
        </button>
        <Icon icon={Pencil} title={tr('Modifier le Ruleset ') + group.name} onClick={() => edit(group)} />
        <Icon
          icon={Play}
          title={tr('Simuler le Ruleset ') + group.name}
          disabled={!rows.length}
          onClick={() => run(group)}
        />
      </div>
      {open && (
        <div className="groupMembers">
          {rows.map((row) => render(row, group))}
          {!rows.length && (
            <button className="textBtn" {...dropZone(null, expand, group)} onClick={() => create(group, expand)}>
              <Plus size={14} /> {tr('Créer une règle…')}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

export function Rulesets({ groups, ...props }) {
  const [open, expand] = useState(true)
  return (
    <section className="rulesets">
      <div className="row ruleFolder">
        <button className="folder" aria-expanded={open} onClick={() => expand(!open)}>
          {open ? <ChevronDown /> : <ChevronRight />}
          <Layers />
          Rulesets
        </button>
        <Icon
          icon={Plus}
          title={tr(rulesetTitle)}
          onClick={() => {
            expand(true)
            props.edit(null)
          }}
        />
      </div>
      {open && groups.map((group) => <Group key={group.name} group={group} {...props} />)}
    </section>
  )
}
