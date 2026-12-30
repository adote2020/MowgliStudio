import React, { useMemo, useState } from 'react'
import { FileCode2, X, ChevronsDownUp, ChevronsUpDown } from 'lucide-react'
import { Icon } from './panels.jsx'
import { tr } from './i18n.js'
import { fileTodos, todoTags } from './todos.js'
import './todos.css'

// Les arbres syntaxiques sont réutilisés tant que le fichier est inchangé.
const cached = new WeakMap()
export function TodoTree({ files, programs, open, close }) {
  const [query, search] = useState('')
  const [tag, filter] = useState('')
  const [active, select] = useState(null)
  const [collapsed, collapse] = useState(new Set())
  const rows = useMemo(() => Object.keys(files).flatMap(file => {
    const program = programs.get(file)
    if (!program) return fileTodos(file, files[file])
    if (!cached.has(program)) cached.set(program, fileTodos(file, program.source))
    return cached.get(program)
  }), [files, programs])
  const needle = query.trim().toLowerCase()
  const counts = new Map()
  const groups = new Map()
  let count = 0
  for (const row of rows) {
    if (needle && !(row.file + ' ' + row.tag + ' ' + row.text).toLowerCase().includes(needle)) continue
    counts.set(row.tag, (counts.get(row.tag) ?? 0) + 1)
    if (tag && row.tag !== tag) continue
    if (!groups.has(row.file)) groups.set(row.file, [])
    groups.get(row.file).push(row)
    count++
  }
  const expanded = [...groups.keys()].some(file => !collapsed.has(file))
  function toggle(file) {
    const next = new Set(collapsed)
    if (!next.delete(file)) next.add(file)
    collapse(next)
  }
  return (
    <>
      <div className="explorerHead todoHeader">
        TODO Tree <span className="count">{count}</span>
        <div className="spacer" />
        <Icon icon={expanded ? ChevronsDownUp : ChevronsUpDown} disabled={!groups.size}
          title={tr(expanded ? 'Tout replier' : 'Tout déplier')}
          onClick={() => collapse(new Set(expanded ? groups.keys() : []))} />
        <Icon icon={X} title={tr('Fermer')} onClick={close} />
      </div>
      <div className="projectQuery">
        <input type="search" value={query} placeholder={tr('Filtrer les tâches')} aria-label={tr('Filtrer les tâches')}
          onChange={e => { search(e.target.value); collapse(new Set()) }}
          onKeyDown={e => { if (e.key === 'Escape') close() }} />
      </div>
      <div className="todoFilters">
        {todoTags.map(key => (
          <button key={key} data-tag={key} aria-pressed={key === tag}
            onClick={() => { filter(key === tag ? '' : key); collapse(new Set()) }}>
            {key} <small>{counts.get(key) ?? 0}</small>
          </button>
        ))}
      </div>
      {!count && <p className="todoEmpty">{tr(rows.length ? 'Aucun résultat' :
        'Ajoutez un commentaire comme // TODO ou # FIXME dans une règle ou la Root Policy.')}</p>}
      <div className="projectHits todoHits">
        {[...groups].map(([file, items]) => (
          <details key={file} open={!collapsed.has(file)}>
            <summary title={file} onClick={e => { e.preventDefault(); toggle(file) }}>
              <FileCode2 size={14} /><span>{file}</span><small>{items.length}</small>
            </summary>
            {!collapsed.has(file) && items.map(row => (
              <button key={row.from} className={active === row ? 'currentHit' : ''}
                title={file + ' · ' + row.line + ':' + row.column}
                onClick={() => { select(row); open(row) }}>
                <small>{row.line}</small>
                <span><b data-tag={row.tag}>{row.tag}</b> {row.text}</span>
              </button>
            ))}
          </details>
        ))}
      </div>
    </>
  )
}
