import { tr } from './i18n.js'
import React, { useEffect, useState } from 'react'
import { Download, Upload, FolderOpen, TriangleAlert } from 'lucide-react'
import { Modal } from './panels.jsx'
import { ROOT_POLICY } from './language.js'
import { exportProject, importProject, projectExtension } from './project.js'

const defaultName = () => 'Mowgli-' + new Date().toISOString().slice(0, 10)
function download(project, name) {
  const blob = new Blob([exportProject(project)], { type: 'application/json;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.download = name + projectExtension
  link.href = url
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

function Overview({ project }) {
  const { files, file, ctx, lists, configs } = project
  const rules = Object.keys(files).filter((name) => name !== ROOT_POLICY)
  return (
    <>
      <dl className="projectSummary">
        <div>
          <dt>{tr('Fichiers de règles')}</dt>
          <dd>{rules.length}</dd>
        </div>
        <div>
          <dt>Rulesets</dt>
          <dd>{project.rulesets?.length ?? 0}</dd>
        </div>
        <div>
          <dt>Root Policy</dt>
          <dd>{files[ROOT_POLICY].trim() ? tr('Incluse') : tr('Vide')}</dd>
        </div>
        <div>
          <dt>{tr('Listes SSE')}</dt>
          <dd>{lists.length}</dd>
        </div>
        <div>
          <dt>{tr('Objets de configuration')}</dt>
          <dd>{configs.length}</dd>
        </div>
        <div>
          <dt>Simulation</dt>
          <dd>
            {ctx.trigger} · {ctx.method}
          </dd>
        </div>
        <div>
          <dt>{tr('Fichier actif')}</dt>
          <dd title={file}>{file}</dd>
        </div>
      </dl>
      <details className="projectFiles">
        <summary>{tr('Voir les fichiers, les Rulesets et les listes')}</summary>
        <ul>
          {rules.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
        {!!project.rulesets?.length && (
          <ul>
            {project.rulesets.map((group) => (
              <li key={group.name}>
                {group.name} · {group.members.join(' → ')}
              </li>
            ))}
          </ul>
        )}
        {!!lists.length && (
          <ul>
            {lists.map((l) => (
              <li key={l.id}>
                {l.name} · {l.kind} ({l.values.length})
              </li>
            ))}
          </ul>
        )}
      </details>
    </>
  )
}

export function ProjectTransfer({ current, source, replace, close }) {
  const [name, setName] = useState(defaultName)
  const [project, setProject] = useState(null)
  const [error, setError] = useState('')
  const [backup, setBackup] = useState(false)
  useEffect(() => {
    if (!source) return
    let cancelled = false
    async function read() {
      try {
        const bytes = await source.arrayBuffer()
        if (cancelled) return
        const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
        setProject(importProject(text))
      } catch (e) {
        if (!cancelled) setError(e.message || tr('Impossible de lire ce projet.'))
      }
    }
    read()
    return () => {
      cancelled = true
    }
  }, [source])
  function submit(e) {
    e.preventDefault()
    try {
      if (source) {
        if (project) replace(project, source.name)
      } else {
        const base = name.trim().replace(/(?:\.mowgli)?\.json$/i, '')
        if (!base || /[\\/:*?"<>|]/.test(base)) throw Error(tr('Choisissez un nom de fichier valide.'))
        download(current, base)
        close()
      }
    } catch (e) {
      setError(e.message)
    }
  }
  return (
    <Modal title={source ? tr('Importer un projet') : tr('Exporter le projet')} close={close}>
      <form className="modalBody projectTransfer" onSubmit={submit}>
        {source ? (
          <div className="projectName">
            <FolderOpen size={16} />
            {source.name}
          </div>
        ) : (
          <label>
            {tr('Nom du fichier')}
            <span className="projectName">
              <input autoFocus required value={name} onChange={(e) => setName(e.target.value)} />
              <code>{projectExtension}</code>
            </span>
          </label>
        )}
        {source && !project && !error && <p>{tr('Vérification du projet…')}</p>}
        {(!source || project) && <Overview project={project || current} />}
        {source && project && (
          <>
            <p>
              <strong>{tr('Le projet actuel sera remplacé')}</strong>{tr(', y compris les fichiers fermés, les listes, les objets, les paramètres de simulation et les préférences de l’éditeur.')}
            </p>
            <button
              type="button"
              className="textBtn"
              onClick={() => {
                try {
                  download(current, defaultName() + tr('-sauvegarde'))
                  setBackup(true)
                  setError('')
                } catch (e) {
                  setError(e.message)
                }
              }}
            >
              <Download />
              {backup
                ? tr('Télécharger à nouveau la sauvegarde')
                : tr('Exporter le projet actuel avant de continuer')}
            </button>
          </>
        )}
        {!source && (
          <p className="projectWarning">
            <TriangleAlert size={16} />
            {tr('Le fichier est en clair. Vérifiez les données sensibles avant de le partager, notamment les en-têtes HTTP et les valeurs de test JSON.')}
          </p>
        )}
        {error && (
          <p className="error" role="alert">
            {error} {source && tr('Le projet actuel est intact.')}
          </p>
        )}
        <div className="actions">
          <button type="button" className="secondary" onClick={close}>
            {source && error && !project ? tr('Fermer') : tr('Annuler')}
          </button>
          {(!source || project) && (
            <button className="primary" type="submit">
              {source ? (
                <>
                  <Upload />
                  {tr('Remplacer le projet')}
                </>
              ) : (
                <>
                  <Download />
                  {tr('Exporter')}
                </>
              )}
            </button>
          )}
        </div>
      </form>
    </Modal>
  )
}
