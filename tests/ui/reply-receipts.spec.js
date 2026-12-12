import { test, expect } from './fixtures.js';
import assert from 'node:assert/strict';

test('reply-receipts with synthetic native fixtures', async ({ createPage }) => {
  for (const action of ['accept', 'reject', 'uncertain', 'stale']) {
    const page = await createPage({ viewport: { width: 1180, height: 900 } });
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('http://127.0.0.1:1420/test-fixtures/reply-receipt.html');
    // Navigation can finish before the fixture module publishes its asynchronous state.
    await page.waitForFunction(() => window.__receiptFixture !== undefined);
    if (action === 'reject') {
      await page.locator('#reply-receipt-action').selectOption('reject');
      await page.locator('#reply-receipt-description').fill('Synthetischer Ablehnungsgrund');
    }
    if (action === 'uncertain') await page.evaluate(() => (window.__receiptFixture.uncertain = true));
    if (action === 'stale') {
      await page.evaluate(() => (window.__receiptFixture.delay = true));
      await page.getByRole('button', { name: 'Aktion vorbereiten', exact: true }).click();
      await page.waitForFunction(() => window.__receiptFixture.release);
      await page.evaluate(() => {
        window.__receiptFixture.invalidate();
        window.__receiptFixture.release();
      });
      await page.waitForFunction(() => window.__receiptFixture.cancels === 1);
      assert.equal(await page.getByRole('dialog').count(), 0);
      assert.equal(await page.evaluate(() => window.__receiptFixture.writes), 0);

      continue;
    }
    await page.getByRole('button', { name: 'Aktion vorbereiten', exact: true }).click();
    await page.getByRole('dialog').waitFor();
    assert.equal(await page.evaluate(() => window.__receiptFixture.writes), 0);
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({ state: 'hidden' });
    assert.equal(await page.evaluate(() => window.__receiptFixture.writes), 0);
    await page.getByRole('button', { name: 'Aktion vorbereiten', exact: true }).click();
    await page.getByRole('dialog').waitFor();
    await page
      .getByRole('button', { name: action === 'reject' ? 'Jetzt ablehnen' : 'Jetzt annehmen', exact: true })
      .click();
    await page.getByRole('heading', { name: 'Ergebnis der Antwortquittierung' }).waitFor();
    assert.equal(await page.evaluate(() => window.__receiptFixture.writes), 1);
    assert.equal(await page.getByRole('button', { name: 'Aktion vorbereiten', exact: true }).count(), 0);
    await page.getByRole('button', { name: 'Event Log der Antwort prüfen', exact: true }).click();
    await page.getByText('Event Log verifiziert', { exact: true }).waitFor();
    assert.equal(await page.locator('#event-kind').inputValue(), 'reply');
    await page.locator('#event-kind').selectOption('case');
    await page.getByRole('button', { name: 'Event Log prüfen', exact: true }).click();
    await page.getByText('Event Log verifiziert', { exact: true }).waitFor();
    assert.equal(await page.locator('.event-log-entry').count(), 1);
    assert.equal(await page.evaluate(() => window.__receiptFixture.writes), 1);
    assert.deepEqual(errors, []);
  }
  console.log(
    'Reply receipt UI passed: explicit prepare/cancel/confirm, accept/reject, uncertain lock, stale-proof cleanup, reply/case log navigation.',
  );
});

for (const api of ['v2', 'v3'])
  test(`reply attachment problems require an explicit whole-answer decision (${api})`, async ({ page }) => {
    await page.goto(`http://127.0.0.1:1420/test-fixtures/reply-receipt.html?blocked=1&api=${api}`);
    await page.getByRole('button', { name: 'Aktion vorbereiten', exact: true }).click();
    const dialog = page.getByRole('dialog', { name: 'Antwort annehmen?', exact: true });
    await expect(dialog).toContainText('Die Annahme bestätigt die gesamte Nachricht');
    await expect(
      dialog.getByRole('button', { name: 'Mit Anlagenproblemen annehmen', exact: true }),
    ).toBeVisible();
    await dialog.getByRole('button', { name: 'Abbrechen', exact: true }).click();
    expect(await page.evaluate(() => window.__receiptFixture.writes)).toBe(0);
    await page.getByRole('button', { name: 'Aktion vorbereiten', exact: true }).click();
    await dialog.getByRole('button', { name: 'Mit Anlagenproblemen annehmen', exact: true }).click();
    await expect(dialog).toBeHidden();
    const state = await page.evaluate(() => window.__receiptFixture);
    expect(state.writes).toBe(1);
    expect(state.lastDraft).not.toHaveProperty('blockedAttachments');
  });
