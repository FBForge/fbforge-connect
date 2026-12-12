import { test, expect } from './fixtures.js';

const button = (page, name) => page.getByRole('button', { name, exact: true });
const reference = 'Vorgang-Ä/123';

test('only v2 offers SenderReference and binds it to confirmation and reusable tests', async ({ page }) => {
  await page.goto('http://127.0.0.1:1420/test-fixtures/sending.html');
  await expect(page.locator('#send-sender-reference')).toHaveCount(0);
  await button(page, 'API wechseln').click();
  await page.getByText('Weitere Adressierungsoptionen', { exact: true }).click();
  const field = page.getByLabel('Absenderreferenz (optional)', { exact: true });
  await expect(field).toBeVisible();
  await expect(field).toHaveAttribute('maxlength', '1024');
  await field.fill(reference);
  await page.locator('#send-target').fill('22222222-2222-4222-8222-222222222222');
  await button(page, 'Leistungen laden').click();
  await button(page, 'Weiter: Fachdaten').click();
  await button(page, 'Weiter: Anlagen & Antwortkanal').click();
  await page.getByText('Entwurf als Testfall wiederverwenden', { exact: true }).click();
  await page.locator('#send-test-name').fill('Referenztest');
  await button(page, 'Testfall speichern').click();
  await expect(page.locator('#send-library-choice')).toContainText('Referenztest');
  await button(page, 'Versand vorbereiten').click();
  const confirmation = page.getByRole('dialog', { name: 'Einreichung an FIT-Connect senden?', exact: true });
  await expect(confirmation).toContainText(reference);
  expect(await page.evaluate(() => window.__sendFixture.preparedDocument.senderReference)).toBe(reference);
  await confirmation.getByRole('button', { name: 'Abbrechen', exact: true }).click();
  await button(page, 'Adressierung').click();
  await field.fill('edited');
  await page.getByText('Gespeicherten Test verwenden', { exact: true }).click();
  await button(page, 'Testfall laden').click();
  await page
    .getByRole('dialog', { name: 'Testfall als neuen Entwurf übernehmen?', exact: true })
    .getByRole('button', { name: 'Entwurf ersetzen', exact: true })
    .click();
  await expect(field).toHaveValue(reference);
  await field.fill('');
  await button(page, 'Weiter: Fachdaten').click();
  await button(page, 'Weiter: Anlagen & Antwortkanal').click();
  await button(page, 'Versand vorbereiten').click();
  await expect(confirmation).toBeVisible();
  await expect(confirmation).not.toContainText(reference);
  expect(await page.evaluate(() => window.__sendFixture.preparedDocument.senderReference)).toBeNull();
  await confirmation.getByRole('button', { name: 'Abbrechen', exact: true }).click();
  await button(page, 'Adressierung').click();
  await field.fill('must-clear-on-api-switch');
  await button(page, 'API wechseln').click();
  await expect(page.locator('#send-sender-reference')).toHaveCount(0);
  await button(page, 'Testfall laden').click();
  await page
    .getByRole('dialog', { name: 'Testfall als neuen Entwurf übernehmen?', exact: true })
    .getByRole('button', { name: 'Entwurf ersetzen', exact: true })
    .click();
  const importDialog = page.getByRole('dialog', {
    name: 'Testfall als neuen Entwurf übernehmen?',
    exact: true,
  });
  await expect(importDialog.getByRole('alert')).toContainText('benötigt API v2 mit SDK 3.x');
  await importDialog.getByRole('button', { name: 'Abbrechen', exact: true }).click();
  await button(page, 'API wechseln').click();
  await expect(field).toHaveValue('');
});
