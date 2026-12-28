import React, { useState } from 'react'
import { ChevronRight, ListChecks, Search, X } from 'lucide-react'
import { categoryGroups, filterCategories, toggleCategories, urlCategories } from './urlCategories.js'

function CategoryCheck({ items, selected, toggle, label }) {
  const count = items.filter((item) => selected.has(item)).length
  const partial = count > 0 && count < items.length
  return (
    <input
      type="checkbox"
      aria-label={label}
      checked={count === items.length}
      ref={(input) => {
        if (input) input.indeterminate = partial
      }}
      onChange={(event) => toggle(items, event.target.checked)}
    />
  )
}

export function CategoryPicker({ values, onChange, simulation = false }) {
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState([])
  const selected = new Set(values)
  const legacy = [...selected].filter((value) => !urlCategories.has(value))
  const groups = filterCategories(query)
  const visible = groups.flatMap(([, items]) => items)
  const filtering = !!query.trim()
  function toggle(items, checked) {
    onChange(toggleCategories(values, items, checked))
  }
  function selection(group, items, old = false) {
    const chosen = items.filter((item) => selected.has(item))
    if (!chosen.length) return null
    return (
      <div key={group} className="chosenGroup">
        <b className={old ? 'warn' : ''}>{group}</b>
        {old && !simulation && (
          <small>Ces anciennes valeurs sont conservées tant que vous ne les retirez pas.</small>
        )}
        {chosen.map((item) => (
          <button
            key={item}
            type="button"
            aria-label={'Retirer ' + item}
            onClick={() => toggle([item], false)}
          >
            <span>{item}</span>
            <X size={14} />
          </button>
        ))}
      </div>
    )
  }
  return (
    <section className="categoryPicker" aria-label="Catalogue des catégories URL">
      <div className="categoryToolbar">
        <b>{simulation ? 'Catalogue Skyhigh' : 'Catégories URL'}</b>
        <span className="input">
          <Search size={14} />
          <input
            autoFocus={simulation}
            type="search"
            aria-label="Rechercher un groupe ou une catégorie"
            placeholder="Rechercher un groupe ou une catégorie…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </span>
      </div>
      <div className="categoryColumns">
        <div className="categoryPane">
          <div className="categoryHead">
            {visible.length > 0 && (
              <label>
                <CategoryCheck items={visible} selected={selected} toggle={toggle} />
                {filtering ? 'Tous les résultats' : 'Tout sélectionner'}
              </label>
            )}
            {!visible.length && 'Aucun résultat'}
            <span className="count">{visible.length}</span>
          </div>
          <div className="categoryScroll" key={query}>
            {!visible.length && <p>Essayez un autre mot ou effacez la recherche.</p>}
            {groups.map(([group, items]) => {
              const open = filtering || expanded.includes(group)
              const count = items.filter((item) => selected.has(item)).length
              return (
                <div key={group}>
                  <div className="categoryGroup">
                    <CategoryCheck
                      label={'Groupe ' + group}
                      items={items}
                      selected={selected}
                      toggle={toggle}
                    />
                    <button
                      type="button"
                      aria-expanded={open}
                      disabled={filtering}
                      onClick={() =>
                        setExpanded(open ? expanded.filter((name) => name !== group) : [...expanded, group])
                      }
                    >
                      <ChevronRight size={14} />
                      <span>{group}</span>
                      <small className={count ? 'accent' : ''}>
                        {count}/{items.length}
                      </small>
                    </button>
                  </div>
                  {open &&
                    items.map((item) => (
                      <label className="categoryItem" key={item}>
                        <CategoryCheck items={[item]} selected={selected} toggle={toggle} />
                        {item}
                      </label>
                    ))}
                </div>
              )
            })}
          </div>
        </div>
        <div className="categoryPane">
          <div className="categoryHead">
            <span aria-live="polite">
              Sélection · {selected.size - legacy.length} / {urlCategories.size}
            </span>
            {selected.size > 0 && (
              <button className="textBtn" type="button" onClick={() => onChange([])}>
                Tout retirer
              </button>
            )}
          </div>
          <div className="categoryScroll">
            {!selected.size && (
              <div className="categoryEmpty">
                <ListChecks size={26} />
                <b>Aucune catégorie sélectionnée</b>
                <span>Cochez un groupe entier ou dépliez-le pour choisir ses catégories.</span>
              </div>
            )}
            {selection('Hors catalogue · ' + legacy.length, legacy, true)}
            {categoryGroups.map(([group, items]) => selection(group, items))}
          </div>
        </div>
      </div>
    </section>
  )
}
