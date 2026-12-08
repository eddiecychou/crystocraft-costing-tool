import { useRef } from 'react'
import { firstNameToken, salutationToken } from '../../newsletter/greeting.js'

export const newsletterEditorOptions = {
  mergeTags: {
    first_name: { name: 'First name', value: firstNameToken, sample: 'Viviana' },
    salutation: { name: 'Salutation', value: salutationToken, sample: 'Dear Viviana' },
  },
}

export function newsletterBody(html) {
  if (typeof html !== 'string' || html.length > 150_000 || !/<\/body>/i.test(html))
    throw Error('The newsletter is too large or incomplete. Check the design in the editor.')
  const plain = new DOMParser().parseFromString(html, 'text/html')
  plain.querySelectorAll('script,style').forEach(node => node.remove())
  return { bodyHtml: html, bodyText: plain.body.textContent.trim().slice(0, 10_000) }
}

export default function NewsletterHtmlField({ value, onChange, disabled }) {
  const input = useRef(null)

  function insert(token) {
    const field = input.current
    const start = field.selectionStart
    onChange(value.slice(0, start) + token + value.slice(field.selectionEnd))
    requestAnimationFrame(() => {
      field.focus()
      field.setSelectionRange(start + token.length, start + token.length)
    })
  }

  return <div className="space-y-1">
    <div className="flex flex-wrap gap-2">
      <button type="button" className="btn-secondary text-sm" onClick={() => insert(salutationToken)} disabled={disabled}>
        Insert salutation
      </button>
      <button type="button" className="btn-secondary text-sm" onClick={() => insert(firstNameToken)} disabled={disabled}>
        Insert first name
      </button>
    </div>
    <label className="block"><span className="label">Email HTML</span>
      <textarea ref={input} value={value} onChange={event => onChange(event.target.value)} rows={14} spellCheck={false}
        className="input w-full font-mono text-sm" disabled={disabled} required />
    </label>
  </div>
}
