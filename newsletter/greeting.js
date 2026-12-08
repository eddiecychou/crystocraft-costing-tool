import { escapeHtml } from './content.js'

export const firstNameToken = '{{first_name}}'
const token = /\{\{\s*first_name\s*\}\}/g
const shared = /^(?:admin|accounts?|billing|care|contact|customer(?:[_.-]?service)?|enquir(?:y|ies)|finance|hello|help|hr|info|mail|marketing|no[_.-]?reply|office|orders?|reception|sales|service|shop|support|team|webmaster|wholesale)(?:[.+_-]|\d|$)/i
const ordinaryName = /^\p{L}[\p{L}\p{M}]*(?:['’\-]\p{L}[\p{L}\p{M}]*)*$/u

export function newsletterFirstName(contact) {
  const name = typeof contact?.first_name === 'string' ? contact.first_name.trim() : ''
  const company = typeof contact?.company === 'string' ? contact.company.trim().toLowerCase() : ''
  if (!name || name.length > 60 || !ordinaryName.test(name) || shared.test(name) ||
      /^(?:unknown|none|guest|name|friend|subscriber|mr|mrs|ms|miss|dr|prof)$/i.test(name) ||
      name.toLowerCase() === company || contact.role_address ||
      shared.test((contact.email || '').split('@')[0])) return 'Hi'
  return name
}

export function renderNewsletterGreeting(value, firstName, html = false) {
  return value.replace(token, () => html ? escapeHtml(firstName || 'Hi') : firstName || 'Hi')
}
