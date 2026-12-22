import assert from 'node:assert/strict'
export async function checkMyDay(page, out) {
  page.setDefaultTimeout(4500)
  const tab = (v) => page.getByRole('navigation', { name: 'Dashboard views' }).getByText(v).click()
  const button = (name) => page.getByRole('button', { name, exact: true })
  const dialog = page.getByRole('dialog')
  await page.getByText('Send the updated quotation').waitFor()
  await page.evaluate(() => {
    const { records: r, watchers } = globalThis.__dashboardFixture
    const date = (n) => new Date(Date.now() + 8 * 3600000 + n * 86400000).toISOString().slice(0, 10)
    for (const [c, k, text, stage, id, n] of [
      ['c1', 'tracker', 'Leather tracker holder', 'Sampling', 'past', 2],
      ['c2', 'gift', 'Crystal awards', 'Quotation', 'today', 4],
      ['c2', 'box', 'Presentation boxes', 'Approval', 'future', 10],
    ]) {
      const path = 'customers/' + c + '/work_items/'
      r[path + k] = {
        kind: 'project',
        project_key: k,
        text,
        stage,
        expected_on: date(n),
        state: 'todo',
        revision: 1,
      }
      r[path + id].project_key = k
    }
    Object.assign(r['customers/c1/work_items/waiting'], { waiting_on: 'customer', due_on: date(3) })
    r['customers/c1/work_items/chase'] = {
      kind: 'task',
      project_key: 'tracker',
      text: 'Check sample dispatch on WeChat',
      state: 'waiting',
      waiting_on: 'supplier',
      due_on: date(0),
      expected_on: date(2),
      revision: 1,
    }
    for (const cb of watchers) cb()
  })
  await page.getByText('Waiting for supplier').waitFor()
  assert.equal(await page.getByText(/EXCLUDED/).count(), 0)
  const shot = async (name) => {
    await page.evaluate(() => document.fonts.ready)
    assert.ok(
      await page.evaluate(() =>
        [document.documentElement, document.querySelector('main'), document.querySelector('dialog')].every(
          (el) => !el || el.scrollWidth <= el.clientWidth + 1,
        ),
      ),
    )
    await page.screenshot({ path: out + '/' + name + '.png' })
  }
  for (const [device, width, height] of [
    ['desktop', 1366, 940],
    ['mobile', 390, 844],
    ['small', 320, 760],
  ]) {
    await page.setViewportSize({ width, height })
    await tab('My Day')
    await shot(device + '-day')
    await tab('Projects')
    await shot(device + '-projects')
    await button('Quick Add').click()
    await dialog.locator('select').first().selectOption('c1')
    await dialog.locator('select').nth(1).selectOption('tracker')
    await dialog.locator('textarea').first().fill('Send sample to buyer')
    await dialog.getByText('Tomorrow').click()
    await shot(device + '-quick')
    page.once('dialog', (d) => d.accept())
    await button('Cancel').click()
  }
  await button('New project').click()
  await dialog.locator('select').first().selectOption('c1')
  await dialog.getByLabel('Project name').fill('Fictional keychain')
  await dialog.locator('select').nth(1).selectOption('Sampling')
  await dialog.getByText('Add a next action').click()
  await dialog.getByLabel('Next action', { exact: true }).fill('Ask for proof')
  await page.evaluate(() => (globalThis.__dashboardFixture.rejectWrites = true))
  await button('Save both').click()
  await dialog.getByText(/Fictional save conflict/).waitFor()
  await page.evaluate(() => (globalThis.__dashboardFixture.rejectWrites = false))
  await button('Save both').click()
  await page.getByText('Ask for proof').waitFor()
  await tab('My Day')
  await page.getByText('Ask for proof').click()
  await dialog.getByText('Complete and schedule next action').click()
  await dialog.getByLabel('Next action', { exact: true }).fill('Approve proof')
  await button('Save both').click()
  await page.getByText('Approve proof').waitFor()
  assert.equal(await page.getByText('Ask for proof').count(), 0)
  await button('Finish Approve proof').click()
  await page.getByText('Approve proof').waitFor({ state: 'hidden' })
  await page
    .getByRole('button', { name: /Waiting for reply/ })
    .first()
    .click()
  await page.getByText('Await the buyer’s artwork approval').waitFor()
  await page.locator('nav a[href="/products"]:visible').first().click()
  await page.getByRole('button', { name: '+ Quick Add' }).first().click()
  await dialog.locator('select').first().selectOption('c1')
  await dialog.locator('select').nth(1).selectOption('tracker')
  await dialog.locator('textarea').first().fill('Check tooling')
  await button('Save task').click()
  await dialog.waitFor({ state: 'hidden' })
  assert.equal(
    await page.evaluate(
      () =>
        Object.values(globalThis.__dashboardFixture.records).find((r) => r.text === 'Check tooling')
          .project_key,
    ),
    'tracker',
  )
  console.log('Passed My Day / Projects / Quick Add and retry checks')
}
