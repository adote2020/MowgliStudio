import { tr } from './i18n.js'
import { checkLength } from './textSimulation.js'

const encoder = new TextEncoder()
const decoder = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true })
export const bytesOf = value => value instanceof DataRef ? value.bytes : encoder.encode(value ?? '')

const hexTable = Array.from({ length: 256 }, (_, b) => b.toString(16).padStart(2, '0'))
function hex(bytes) {
  checkLength(bytes.length * 2)
  return Array.from(bytes, b => hexTable[b]).join('')
}
function unhex(text) {
  if (text.length % 2 || /[^0-9a-f]/i.test(text)) throw Error(tr('Encodage hexadécimal invalide.'))
  const bytes = new Uint8Array(text.length / 2)
  for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(text.slice(2*i, 2*i+2),16)
  return bytes
}

// DATAREF conserve les octets, même si les données ne constituent pas du texte UTF-8.
export class DataRef {
  constructor(bytes) {
    checkLength(bytes.length)
    this.bytes = bytes
  }
  toString() {
    try { return decoder.decode(this.bytes) }
    catch {
      const prefix = this.bytes.subarray(0, 64)
      return '0x' + hex(prefix) + (this.bytes.length > prefix.length ? '…' : '')
    }
  }
  toJSON() { return this.toString() }
}

function base64(value, url = false) {
  const bytes = bytesOf(value)
  checkLength(4 * Math.ceil(bytes.length / 3))
  let binary = ''
  for (let i = 0; i < bytes.length; i += 8192)
    binary += String.fromCharCode(...bytes.subarray(i, i + 8192))
  const encoded = btoa(binary)
  return url ? encoded.replaceAll('+','-').replaceAll('/','_') : encoded
}
function unbase64(value, url = false) {
  let text = value.replace(/[ \t\r\n]/g,'')
  if (url) text = text.replaceAll('-','+').replaceAll('_','/')
  try { return Uint8Array.from(atob(text), c => c.charCodeAt(0)) }
  catch { throw Error(tr('Encodage Base64 invalide.')) }
}
function utf8(bytes) {
  try { return decoder.decode(bytes) }
  catch { throw Error(tr('Texte UTF-8 invalide. Utilisez un décodeur DATAREF pour les données binaires.')) }
}

export function encodingAPI(trace) {
  function binary64(value, url) {
    try { return new DataRef(unbase64(value,url)) }
    catch (error) {
      trace(error.message, undefined, 'warn')
      return new DataRef(new Uint8Array())
    }
  }
  return {
    ToDataRef: value => new DataRef(bytesOf(value)),
    'Encoding.Base64Encode': value => base64(value),
    'Encoding.Base64Decode': value => utf8(unbase64(value)),
    'Encoding.Base64URLEncode': value => base64(value,true),
    'Encoding.Base64URLDecode': value => utf8(unbase64(value,true)),
    'Encoding.DataRefBase64Decode': value => binary64(value,false),
    'Encoding.DataRefBase64URLDecode': value => binary64(value,true),
    'Encoding.DataRefHexDecode': value => value.length ? new DataRef(unhex(value)) : undefined,
    'Encoding.HexEncode': value => hex(bytesOf(value)),
    'Encoding.HexDecode': value => utf8(unhex(value)),
    'Encoding.URLEncode': value => encodeURIComponent(value),
    'Encoding.URLDecode': value => {
      try { return decodeURIComponent(value) }
      catch { throw Error(tr('Encodage URL invalide.')) }
    },
  }
}
