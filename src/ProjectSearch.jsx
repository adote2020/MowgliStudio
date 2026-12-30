import React, { useEffect, useMemo, useRef, useState } from 'react'
import { CaseSensitive, WholeWord, X, Search, FileCode2 } from 'lucide-react'
import { Icon } from './panels.jsx'
import { tr } from './i18n.js'
import { searchProject } from './navigation.js'
import './navigation.css'

export function ProjectSearch({ files, mode, options, change, open, close, search }) {
  const { item } = mode
  const { query, matchCase, wholeWord } = options
  const input = useRef(null)
  const [selected, select] = useState(null)
  const [limit, setLimit] = useState(200)
  const results = useMemo(() => item || searchProject(files, query, { matchCase, wholeWord, limit }),
    [files, item, query, matchCase, wholeWord, limit])
  const grouped = useMemo(() => {
    const groups = new Map()
    for (const row of results.rows) {
      if (!groups.has(row.file)) groups.set(row.file, [])
      groups.get(row.file).push(row)
    }
    return [...groups]
  }, [results])
  useEffect(() => {
    input.current?.focus()
    input.current?.select()
    select(null)
  }, [mode])
  function edit(update) {
    setLimit(200)
    change({ ...options, ...update })
  }
  function visit(row) {
    select(row)
    open(row)
  }
  return (
    <>
      <div className="explorerHead">
        {item ? tr('Références') : tr('Recherche globale')}
        <div className="spacer" />
        {item && <Icon icon={Search} title={tr('Rechercher dans le projet')} onClick={search} />}
        <Icon icon={X} title={tr('Fermer')} onClick={close} />
      </div>
      {item ? <strong className="referenceName">{item.name}</strong> :
        <div className="projectQuery">
          <input ref={input} value={query} placeholder={tr('Rechercher')} aria-label={tr('Rechercher dans le projet')}
            onChange={e => edit({ query: e.target.value })}
            onKeyDown={e => {
              if (e.key === 'Enter' && results.rows.length) visit(results.rows[0])
              if (e.key === 'Escape') close()
            }} />
          <Icon icon={CaseSensitive} title={tr('Respecter la casse')} active={matchCase}
            aria-pressed={matchCase} onClick={() => edit({ matchCase: !matchCase })} />
          <Icon icon={WholeWord} title={tr('Mot entier')} active={wholeWord}
            aria-pressed={wholeWord} onClick={() => edit({ wholeWord: !wholeWord })} />
        </div>}
      <div className="hitSummary" role="status">
        {!query && !item ? tr('Toutes les règles et la Root Policy') : grouped.length
          ? results.rows.length + (results.more ? '+' : '') +
            tr(results.rows.length > 1 ? ' occurrences · ' : ' occurrence · ') +
            grouped.length + tr(grouped.length > 1 ? ' fichiers' : ' fichier')
          : tr('Aucun résultat')}
      </div>
      <div className="projectHits" key={JSON.stringify([query, matchCase, wholeWord, item?.name])}>
        {grouped.map(([file, hits]) => (
          <details open key={file}>
            <summary title={file}><FileCode2 size={14} /><span>{file}</span><small>{hits.length}</small></summary>
            {hits.map(row => (
              <button key={row.from} className={row === selected ? 'currentHit' : ''}
                title={file + ' · ' + row.line + ':' + row.column + '\n' + row.before + row.match + row.after}
                onClick={() => visit(row)}>
                <small>{row.line}</small>
                <span>{row.definition && <b>{tr('Déclaration')} </b>}
                  {row.before}<mark>{row.match || file}</mark>{row.after}</span>
              </button>
            ))}
          </details>
        ))}
        {results.more && <button className="moreHits" onClick={() => setLimit(limit + 200)}>{tr('Afficher la suite')}</button>}
      </div>
    </>
  )
}
