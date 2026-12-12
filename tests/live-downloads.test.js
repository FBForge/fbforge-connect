import assert from 'node:assert/strict';
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { verifyDownload } from '../scripts/live-ui/downloads.mjs';

const message = {
  submissionId: '00000000-0000-4000-8000-000000000001',
  text: '{"anliegen":"Fiktiver Test"}',
  senderReference: 'CI-Referenz-Ä/123',
};

async function createExport(t, metadata) {
  const folder = await mkdtemp(join(tmpdir(), 'fbforge-live-download-'));
  t.after(() => rm(folder, { recursive: true, force: true }));
  const directory = join(folder, `Einreichung-${message.submissionId}`);
  await mkdir(directory);
  await Promise.all([
    writeFile(join(directory, 'data.json'), message.text),
    writeFile(join(directory, 'metadata.json'), JSON.stringify(metadata)),
    writeFile(
      join(directory, '001-ui-test-attachment.txt'),
      'Fiktive TEST-Anlage aus der installierten Oberfläche.',
    ),
    copyFile(
      new URL('../frontend/test-fixtures/assets/fictional-attachment.pdf', import.meta.url),
      join(directory, '002-ui-fictional-attachment.pdf'),
    ),
  ]);
  return folder;
}

test('installed v2 download retains the sender reference in original metadata', async (t) => {
  const folder = await createExport(t, {
    additionalReferenceInfo: { senderReference: message.senderReference },
  });
  await verifyDownload(folder, message);
});

for (const [label, metadata] of [
  ['changed', { additionalReferenceInfo: { senderReference: 'changed' } }],
  ['missing', {}],
]) {
  test(`installed v2 download rejects a ${label} sender reference`, async (t) => {
    const folder = await createExport(t, metadata);
    await assert.rejects(verifyDownload(folder, message), /live_ui_export_sender_reference_changed/);
  });
}

test('installed download without a requested sender reference remains supported', async (t) => {
  const folder = await createExport(t, {});
  await verifyDownload(folder, { ...message, senderReference: null });
});
