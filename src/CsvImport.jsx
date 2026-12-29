import { tr } from './i18n.js'
import React, { useEffect, useMemo, useState } from 'react'
import { FileSpreadsheet, ArrowLeft, Upload } from 'lucide-react'
import { Select } from './panels.jsx'
import { detectSeparator, inspectCsv, prepareImport, separators } from './listCsv.js'
import { listTypes } from './lists.js'

export function CsvImport({ file, draft, canChooseType, apply, cancel }) {
  const [text, setText] = useState(null)
  const [error, setError] = useState('')
  const [separator, setSeparator] = useState(';')
  const [header, setHeader] = useState(null)
  const [kind, setKind] = useState(draft.kind)
  const [append, setAppend] = useState(true)
  const hasData = kind === 'MAP' ? draft.pairs.some(([k, v]) => k || v) : !!draft.content.trim()
  const fileStem = file.name.replace(/\.csv$/i, '')
  const name = draft.name || fileStem
  useEffect(() => {
    let active = true
    file
      .arrayBuffer()
      .then((buffer) => {
        if (!active) return
        const value = new TextDecoder('utf-8', { fatal: true }).decode(buffer)
        const sep = detectSeparator(value)
        setText(value)
        setSeparator(sep)
        if (canChooseType && draft.kind === 'STRING') {
          try {
            if (inspectCsv(value, sep).header === 'MAP') setKind('MAP')
          } catch {
            /* L’aperçu indique les erreurs et autorise un autre séparateur. */
          }
        }
      })
      .catch(() => {
        if (active) setError(tr('Lecture impossible. Utilisez un fichier CSV encodé en UTF-8.'))
      })
    return () => {
      active = false
    }
  }, [file, canChooseType, draft.kind])
  const parsed = useMemo(() => {
    if (text === null) return {}
    try {
      return inspectCsv(text, separator)
    } catch (e) {
      return { error: e.message }
    }
  }, [text, separator])
  const skip = header ?? !!parsed.header
  const prepared = useMemo(() => {
    if (!parsed.rows) return {}
    try {
      return prepareImport(parsed, { ...draft, kind }, { header: skip, append: hasData && append })
    } catch (e) {
      return { error: e.message }
    }
  }, [parsed, draft, kind, skip, hasData, append])
  const problem = error || parsed.error || prepared.error
  return (
    <div className="listForm importView">
      <div className="row">
        <FileSpreadsheet className="accent" size={18} />
        <b>{tr('Importer un CSV')}</b>
        <div className="spacer" />
        <button className="textBtn" onClick={cancel}>
          <ArrowLeft />
          {tr('Retour')}
        </button>
      </div>
      <div className="csvFile">
        <b>{file.name}</b>
        <small>
          Destination · {name} · {kind}
        </small>
      </div>
      <div className="csvOptions">
        <label>
          {tr('Séparateur')}
          <Select
            value={Object.keys(separators).find((k) => separators[k] === separator)}
            options={Object.keys(separators)}
            labelFor={tr}
            onChange={(label) => {
              setSeparator(separators[label])
              setHeader(null)
            }}
          />
        </label>
        {canChooseType && (
          <label>
            {tr('Type de liste')}
            <Select options={[...listTypes.keys()]} value={kind} onChange={setKind} />
          </label>
        )}
        {hasData && (
          <label>
            {tr('Contenu existant')}
            <Select
              options={['Ajouter les lignes', 'Remplacer le contenu']}
              labelFor={tr}
              value={append ? 'Ajouter les lignes' : 'Remplacer le contenu'}
              onChange={(v) => setAppend(v === 'Ajouter les lignes')}
            />
          </label>
        )}
      </div>
      <label className="csvCheck">
        <input type="checkbox" checked={skip} onChange={(e) => setHeader(e.target.checked)} />
        {tr('La première ligne contient les en-têtes')}
      </label>
      {problem ? (
        <div className="csvProblem error" role="alert">
          {problem}
        </div>
      ) : !prepared.preview ? (
        <p>{tr('Lecture du fichier…')}</p>
      ) : (
        <>
          <div className="row">
            <b>{tr('Aperçu')}</b>
            <div className="spacer" />
            <small>
              {prepared.count} {prepared.count === 1 ? tr('entrée') : tr('entrées')} {tr('à importer')}
            </small>
          </div>
          <div className="csvPreview">
            <table>
              <thead>
                <tr>
                  {prepared.columns.map((c) => (
                    <th key={c}>{tr(c)}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {prepared.preview.map((row) => (
                  <tr key={row.line}>
                    {row.fields.map((v, i) => (
                      <td key={i}>{v || <small>{tr('Vide')}</small>}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {prepared.count > 5 && <small>{tr('Seules les cinq premières entrées sont affichées.')}</small>}
          <small>
            {hasData && !append ? tr('Les entrées actuelles seront remplacées dans le brouillon. ') : ''}{tr('Cliquez ensuite sur « Enregistrer » pour sauvegarder la liste.')}
          </small>
        </>
      )}
      <div className="actions">
        <button className="secondary" onClick={cancel}>
          {tr('Annuler')}
        </button>
        <button
          className="primary"
          disabled={!prepared.changes}
          onClick={() => apply({ ...prepared.changes, name, kind }, prepared.count)}
        >
          <Upload />
          {tr('Appliquer au brouillon')}
        </button>
      </div>
    </div>
  )
}
