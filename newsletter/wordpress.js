import { copy, language, site, version } from './content.js'

function mountNewsletter() {
  const locale = document.documentElement.lang || ''
  const t = copy[language(locale)]
  const endpoint = NEWSLETTER_ENDPOINT
  function formFor(source) {
    const form = document.createElement('form')
    form.className = 'cc-news-form'
    form.innerHTML = `<label>${t.email}<input type="email" name="email" required maxlength="254" autocomplete="email"></label>
      <input name="hp" type="text" hidden tabindex="-1" autocomplete="off" aria-hidden="true">
      <details><summary>${t.interests}</summary><label><input type="checkbox" name="interest" value="retail"> ${t.retail}</label><label><input type="checkbox" name="interest" value="trade"> ${t.trade}</label></details>
      <p>${t.consent} <a href="${site + t.privacyPath}">${t.privacy}</a></p>
      <button type="submit">${t.subscribe}</button><p role="status" aria-live="polite"></p>`
    const submit = form.querySelector('button'), status = form.querySelector('[role=status]')
    form.addEventListener('submit', async event => {
      event.preventDefault()
      if (submit.disabled || !form.reportValidity()) return
      const data = new FormData(form)
      submit.disabled = true
      status.textContent = ''
      try {
        const response = await fetch(endpoint, {
          method: 'POST', credentials: 'omit', headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: data.get('email'), hp: data.get('hp'), source,
            page: location.origin + location.pathname, locale, version, consent: t.consent, interests: data.getAll('interest') }),
          signal: AbortSignal.timeout(18000),
        })
        if (!response.ok || (await response.json()).ok !== true) throw Error()
        status.textContent = t.received
        form.reset()
      } catch {
        status.textContent = t.error
      } finally {
        submit.disabled = false
      }
    })
    return form
  }
  for (const slot of document.querySelectorAll('[data-cc-newsletter-footer]')) {
    if (!slot.querySelector('form')) slot.append(formFor('footer'))
  }
  // Only the language homepages get a launcher. It never opens automatically.
  if (!/^\/(?:zh-hant\/|fr\/|es\/|ja\/)?$/.test(location.pathname) ||
      document.querySelector('#cc-news-dialog, .woocommerce-checkout, .woocommerce-cart')) return
  const launcher = document.createElement('button')
  launcher.type = 'button'
  launcher.className = 'cc-news-launch'
  launcher.textContent = t.title
  launcher.setAttribute('aria-haspopup', 'dialog')
  const dialog = document.createElement('dialog')
  dialog.id = 'cc-news-dialog'
  dialog.setAttribute('aria-labelledby', 'cc-news-heading')
  dialog.innerHTML = `<button type="button" class="cc-news-close" aria-label="${t.close}">×</button><h2 id="cc-news-heading">${t.title}</h2>`
  dialog.append(formFor('popup'))
  launcher.onclick = () => dialog.showModal()
  dialog.querySelector('button').onclick = () => dialog.close()
  dialog.addEventListener('close', () => launcher.focus())
  document.body.append(launcher, dialog)
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mountNewsletter, { once: true })
else mountNewsletter()
