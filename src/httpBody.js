import { tr } from './i18n.js'
import { checkLength } from './textSimulation.js'
import { bytesOf as bytes, DataRef } from './encodingSimulation.js'

const decoder = new TextDecoder()
const text = data => decoder.decode(data)
// Un caractère par octet pour garder les positions exactes, même en milieu de caractère UTF-8.
function byteString(data) {
  let result = ''
  for (let i = 0; i < data.length; i += 8192)
    result += String.fromCharCode(...data.subarray(i, i + 8192))
  return result
}

export function httpBody(value) {
  const data = bytes(value ?? '')
  checkLength(data.length)
  return { data, modified: false, toJSON() { return text(this.data) } }
}

function update(message, data) {
  checkLength(data.length)
  message.body.data = data
  message.body.modified = true
  if (message.headers.has('content-length')) message.headers.set('content-length', [String(data.length)])
}

function part(data, offset, length) {
  if (!Number.isSafeInteger(offset) || offset < 0 || !Number.isSafeInteger(length))
    throw Error(tr('Position ou longueur HTTP invalide.'))
  return data.subarray(offset, length < 0 ? undefined : offset + length)
}

function parameter(header, name) {
  for (const token of header.split(';').slice(1)) {
    const at = token.indexOf('=')
    if (at > 0 && token.slice(0, at).trim().toLowerCase() === name.toLowerCase())
      return token.slice(at + 1).trim().replace(/^"(.*)"$/, '$1')
  }
}

function formValue(request, name) {
  const type = request.headers.get('content-type')?.[0] ?? ''
  const body = text(request.body.data)
  if (/^multipart\/form-data\b/i.test(type)) {
    const boundary = parameter(type, 'boundary')
    if (!boundary) return ''
    for (const field of body.split('--' + boundary).slice(1)) {
      const match = /(?:^|\n)Content-Disposition:\s*([^\r\n]+)/i.exec(field)
      if (!match || parameter(match[1], 'name') !== name || parameter(match[1], 'filename') !== undefined) continue
      const start = /\r?\n\r?\n/.exec(field)
      if (start) return field.slice(start.index + start[0].length).replace(/\r?\n$/, '')
    }
    return ''
  }
  if (type && !/^application\/x-www-form-urlencoded\b/i.test(type)) return ''
  return new URLSearchParams(body).get(name) ?? ''
}

export function bodyAPI(request, current, getResponse) {
  const data = () => current.body.data
  const mime = key => current.headers.get(key.toLowerCase())?.[0] ?? ''
  const filename = () => parameter(mime('content-disposition'), 'filename') ?? parameter(mime('content-type'), 'name') ?? ''
  function edit(offset, length, value) {
    const message = getResponse()
    const old = message.body.data
    if (offset > old.length || offset < 0 || !Number.isSafeInteger(offset) ||
        length < 0 || !Number.isSafeInteger(length))
      throw Error(tr('Position ou longueur HTTP invalide.'))
    const insert = bytes(value), tail = old.subarray(offset + length)
    const size = offset + insert.length + tail.length
    checkLength(size)
    const next = new Uint8Array(size)
    next.set(old.subarray(0, offset))
    next.set(insert, offset)
    next.set(tail, offset + insert.length)
    update(message, next)
  }
  return {
    'MWG.GetPOSTFormElement': name => request.method === 'POST' ? formValue(request, name) : '',
    'MWG.Body': message => message.body,
    'MWG.BodyData': message => new DataRef(message.body.data),
    'MWG.BodySize': () => data().length,
    'MWG.BodyAsString': (offset, length) => text(part(data(), offset, length)),
    'MWG.BodyAsNumber': (offset, length, littleEndian) => {
      const chunk = part(data(), offset, length)
      if (length < 1 || length > 8 || chunk.length !== length)
        throw Error(tr('Position ou longueur HTTP invalide.'))
      let n = 0
      for (let i = 0; i < length; i++) n = n * 256 + chunk[littleEndian ? length - 1 - i : i]
      if (!Number.isSafeInteger(n)) throw Error(tr('Nombre hors plage.'))
      return n
    },
    'MWG.BodyEqualsPattern': (offset, pattern) => {
      const expected = bytes(pattern)
      return offset >= 0 && offset + expected.length <= data().length &&
        expected.every((b, i) => data()[offset + i] === b)
    },
    'MWG.BodyPositionOfPattern': (pattern, offset, length) => {
      const chunk = part(data(), offset, length)
      const index = byteString(chunk).indexOf(byteString(bytes(pattern)))
      return index < 0 ? -1 : offset + index
    },
    'MWG.BodyHasMimeHeader': key => current.headers.has(key.toLowerCase()),
    'MWG.BodyMimeHeaderValue': mime,
    'MWG.BodyHasMimeHeaderParameter': (key, name) => parameter(mime(key), name) !== undefined,
    'MWG.BodyMimeHeaderParameterValue': (key, name) => parameter(mime(key), name) ?? '',
    'MWG.BodyIsMultipartObject': () => /^multipart\//i.test(mime('content-type')),
    'MWG.BodyFileName': filename,
    'MWG.BodyIsModified': () => current.body.modified,
    'MWG.SetBody': (message, value) => update(message, bytes(value)),
    'MWG.BodyInsert': (at, value) => edit(at, 0, value),
    'MWG.BodyRemove': (at, length) => edit(at, length, ''),
    'MWG.BodyReplace': edit,
    'MWG.RemoveBody': () => update(current, bytes('')),
  }
}
