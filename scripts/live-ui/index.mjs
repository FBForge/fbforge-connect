import { acceptanceProxy, configureAcceptanceProxy, verifyAcceptanceProxy } from './proxy.mjs';
// Optional real UI acceptance, always coupled to the isolated live TEST fixture.
import { createDesktop, check } from './desktop.mjs';
import {
  loginSender,
  senderProfileId,
  sendSubmission,
  connectProfile,
  openSubmission,
  replyAndAccept,
  otherAreas,
  switchApi,
} from './exchange.mjs';
import {
  receiveReply,
  rejectInvalid,
  acceptInvalid,
  caseWorkspace,
  bulkReceive,
  previewPdf,
} from './readback.mjs';
import {
  localTools,
  ownDestination,
  keySetup,
  auditScreen,
  localScannerReady,
  onlineScannerSetup,
  scannerDiagnostics,
} from './local-tools.mjs';
import { downloadMessage } from './downloads.mjs';
import { scannerProblemAcceptance } from './scanner.mjs';
import { reviewRuntime, reviewProcessAndInbox } from './review-runtime.mjs';
import { review030 } from './review-030.mjs';
import { reviewAuthoring, reviewProfile } from './review-authoring.mjs';
import { reviewIntegrationAuthoring } from './review-integration-040.mjs';
import { reviewDestinationBackups } from './review-destination-backups.mjs';
import { reviewDestinationCreation } from './review-destination-creation.mjs';
import { failureDiagnostics } from './failure-diagnostics.mjs';
import { independentReviews } from './reviews.mjs';

export async function exerciseDesktopUI(fixture) {
  let desktop,
    proxy,
    stage = 'installation';
  try {
    desktop = await createDesktop(fixture.directory, fixture.receiverProfiles);
    const page = desktop.page;
    // Network changes deliberately reject active scanner setup. Finish the optional
    // offline first-start adoption before asking the installed client to reconnect.
    if (process.env.FBFORGE_UI_SCANNER_ONLINE !== 'true') {
      stage = 'optional_local_scanner';
      await localScannerReady(page, false);
    }
    stage = 'proxy_configuration';
    proxy = await acceptanceProxy();
    await configureAcceptanceProxy(page, proxy);
    stage = 'sender_login';
    await loginSender(page);
    const senders = { v3: await senderProfileId(page) };
    stage = 'optional_local_scanner';
    await onlineScannerSetup(desktop, fixture);
    await localScannerReady(page);
    stage = 'sender_api_switch';
    await switchApi(page, 'v2');
    senders.v2 = await senderProfileId(page, 'v2');
    await switchApi(page, 'v3');
    check(
      (await page.locator('.connection-button').innerText()).includes('Verbunden'),
      'live_ui_api_switch_failed',
    );
    console.log('Real desktop UI: v2/v3 switch with actual credentials and no re-entry passed');
    const reviews = [];
    const addReview = (label, operation) =>
      reviews.push({
        label,
        run: async () => {
          stage = label;
          await operation();
        },
      });
    const focused = process.env.FBFORGE_UI_REVIEW_ONLY === 'true';
    const baseOnly = process.env.FBFORGE_UI_BASE_ONLY === 'true';
    // Exercise editing during signature updates before any uncertain send can
    // legitimately lock the shared send form. Never clear that lock for a test.
    if (!baseOnly) addReview('runtime_030', () => reviewRuntime(desktop, fixture));
    if (!focused) {
      for (const api of ['v3', 'v2']) {
        addReview(`${api}_roundtrip`, async () => {
          const page = desktop.page;
          stage = `${api}_sender_profile`;
          await connectProfile(page, senders[api]);
          stage = `${api}_json_send`;
          const message = await sendSubmission(page, fixture, api);
          stage = `${api}_receiver_profile`;
          await connectProfile(page, fixture.receiverProfiles.find((p) => p.api === api).id);
          stage = `${api}_private_key_import`;
          await keySetup(page, fixture, api);
          stage = `${api}_json_receive`;
          await openSubmission(page, fixture, message);
          if (api === 'v3') {
            stage = 'received_screen_accessibility';
            await auditScreen(page);
            stage = 'transferred_pdf_preview';
            await previewPdf(page);
          }
          stage = `${api}_submission_download`;
          await downloadMessage(desktop, fixture, message);
          stage = `${api}_reply_accept_event_log`;
          await replyAndAccept(desktop, fixture, message, api === 'v2');
          stage = `${api}_sender_restore_reply_receive`;
          await connectProfile(page, senders[api]);
          await receiveReply(desktop, fixture, message, api === 'v3');
          stage = `${api}_local_case`;
          await caseWorkspace(page, message);
        });
      }
      addReview('bulk_and_manual_receipts', async () => {
        const page = desktop.page;
        stage = 'bulk_valid_fixture_send';
        await connectProfile(page, senders.v3);
        const valid = await sendSubmission(page, fixture);
        stage = 'bulk_invalid_fixture_send';
        const invalid = await sendSubmission(page, fixture, 'v3', false, true);
        stage = 'bulk_manual_fixture_send';
        const manual = await sendSubmission(page, fixture, 'v3', false, true);
        const override = await sendSubmission(page, fixture, 'v3', false, true);
        await connectProfile(page, fixture.receiverProfiles.find((p) => p.api === 'v3').id);
        stage = 'bulk_schema_safety';
        await bulkReceive(desktop, fixture, valid, invalid, override);
        stage = 'schema_failure_manual_acceptance';
        await acceptInvalid(desktop, fixture, manual);
        stage = 'schema_failure_manual_rejection';
        await rejectInvalid(page, fixture, invalid);
      });
      addReview('destination_management', async () => {
        await connectProfile(desktop.page, fixture.receiverProfiles.find((p) => p.api === 'v3').id);
        await ownDestination(desktop.page, fixture);
      });
      addReview('local_tools', async () => {
        await localTools(desktop.page);
        await auditScreen(desktop.page);
      });
    }
    if (!baseOnly) {
      addReview('profile_management', async () => {
        await connectProfile(desktop.page, senders.v3);
        await reviewProfile(desktop, fixture);
      });
      addReview('process_and_inbox', () => reviewProcessAndInbox(desktop, fixture, senders));
      addReview('stored_test_roundtrip', () => review030(desktop, fixture, senders));
      addReview('workspaces', () => otherAreas(desktop.page));
      addReview('scanner_problem_acceptance', () => scannerProblemAcceptance(desktop, fixture));
      addReview('custom_schema_reply', () => reviewAuthoring(desktop, fixture, senders));
      addReview('integration_040', () => reviewIntegrationAuthoring(desktop, fixture, senders));
      addReview('public_destination_backups', () => reviewDestinationBackups(desktop, fixture));
      addReview('manual_destination_creation', () => reviewDestinationCreation(desktop, fixture));
    }
    addReview('proxy_transport', () => verifyAcceptanceProxy(proxy));
    const result = await independentReviews(reviews, async (_, error) => {
      await failureDiagnostics(desktop, stage, error);
    });
    console.log(`Real installed feature groups: ${JSON.stringify(result)}`);
    stage = 'acceptance_summary';
    check(result.failed.length === 0, 'live_ui_incomplete_acceptance');
    console.log(
      `Real installed desktop UI ${baseOnly ? 'base exchange review' : focused ? 'focused review' : 'full acceptance'} completed; candidate source ${process.env.FBFORGE_UI_SOURCE_SHA}`,
    );
  } catch (error) {
    if (desktop) {
      if (stage === 'optional_local_scanner') await scannerDiagnostics(desktop.page);
      await failureDiagnostics(desktop, stage, error).catch(() => {});
    }
    throw new Error(`live_ui_${stage}_failed`);
  } finally {
    try {
      await desktop?.close();
    } finally {
      await proxy?.close();
    }
  }
}
