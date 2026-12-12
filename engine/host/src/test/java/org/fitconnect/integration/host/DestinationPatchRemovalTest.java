package org.fitconnect.integration.host;

import static org.junit.jupiter.api.Assertions.*;

import com.google.gson.*;
import java.util.List;
import org.fitconnect.integration.contract.*;
import org.junit.jupiter.api.Test;

class DestinationPatchRemovalTest {
    private static final String A = DestinationManagementTest.A;
    private static final String B = DestinationManagementTest.B;
    private static final String DISABLED_EMPTY =
            "{\"enabled\":false,\"allowedSenders\":[],\"allowedSenderDestinations\":[]}";

    @Test
    void combinedRemovalAcceptsAbsentDisabledRestrictionsThroughTheRealSdk() throws Exception {
        for (String acknowledgement : List.of("omitted", "null", "object")) {
            for (String readback : List.of("omitted", "null")) {
                var remote = restrictedRemote(acknowledgement, readback);
                var manager = new DestinationManagement(ApiVersion.V3, remote);
                try (var registry = DestinationManagementTest.registry();
                        var session =
                                DestinationManagementTest.session(
                                        registry, ApiVersion.V3, remote)) {
                    var preview = manager.prepare(session, removalRequest(DISABLED_EMPTY));
                    var result = manager.execute(session, preview.attemptId());
                    assertEquals(
                            "completed",
                            result.status(),
                            acknowledgement + "/" + readback + ": " + result);
                    assertEquals("updated", result.changes().getFirst().status());
                    assertEquals(1, remote.patches.size());
                    assertEquals(
                            List.of("GET " + A, "GET " + A, "PATCH " + A, "GET " + A),
                            remote.calls);
                    var dispatched =
                            JsonParser.parseString(remote.patches.getFirst()).getAsJsonObject();
                    assertEquals(
                            JsonParser.parseString(DISABLED_EMPTY),
                            dispatched.get("senderAccessRestricted"));
                    assertTrue(dispatched.getAsJsonObject("callback").isEmpty());
                    assertFalse(remote.documents.get(A).has("callback"));
                    assertFalse(
                            remote.documents
                                    .get(A)
                                    .getAsJsonObject("contactInformation")
                                    .has("cc"));
                }
            }
        }
    }

    @Test
    void absentRestrictionsCannotConfirmEnabledOrRetainedSenderEntries() throws Exception {
        for (String expected :
                List.of(
                        "{\"enabled\":true,\"allowedSenders\":[],\"allowedSenderDestinations\":[]}",
                        "{\"enabled\":false,\"allowedSenders\":[],\"allowedSenderDestinations\":[\""
                                + B
                                + "\"]}",
                        "{\"enabled\":false,\"allowedSenders\":[\""
                                + B
                                + "\"],\"allowedSenderDestinations\":[]}")) {
            for (String acknowledgement : List.of("omitted", "null", "object")) {
                var remote = restrictedRemote(acknowledgement, "omitted");
                var manager = new DestinationManagement(ApiVersion.V3, remote);
                try (var registry = DestinationManagementTest.registry();
                        var session =
                                DestinationManagementTest.session(
                                        registry, ApiVersion.V3, remote)) {
                    var preview = manager.prepare(session, removalRequest(expected));
                    var result = manager.execute(session, preview.attemptId());
                    assertEquals("uncertain", result.status(), expected + "/" + acknowledgement);
                    assertEquals("invalid_resource", result.changes().getFirst().error());
                    assertEquals(1, remote.patches.size());
                    assertThrows(
                            SessionException.class,
                            () -> manager.execute(session, preview.attemptId()));
                    assertEquals(1, remote.patches.size());
                }
            }
        }
    }

    @Test
    void unknownRestrictionFieldsCannotEnterTheRemovalRequest() throws Exception {
        var remote = restrictedRemote("omitted", "omitted");
        var manager = new DestinationManagement(ApiVersion.V3, remote);
        try (var registry = DestinationManagementTest.registry();
                var session = DestinationManagementTest.session(registry, ApiVersion.V3, remote)) {
            var failure =
                    assertThrows(
                            SessionException.class,
                            () ->
                                    manager.prepare(
                                            session,
                                            removalRequest(
                                                    "{\"enabled\":false,\"unexpected\":[]}")));
            assertEquals("invalid_input", failure.code());
            assertTrue(remote.patches.isEmpty());
        }
    }

    private static String removalRequest(String access) {
        return DestinationManagementTest.request(
                "{\"callback\":null,\"contactInformation\":{\"cc\":[]},\"publicForRouting\":false,"
                        + "\"senderAccessRestricted\":"
                        + access
                        + "}",
                A);
    }

    private static DestinationManagementTest.Remote restrictedRemote(
            String acknowledgement, String readback) {
        var remote = new DestinationManagementTest.Remote();
        remote.documents
                .get(A)
                .add(
                        "senderAccessRestricted",
                        JsonParser.parseString(
                                "{\"enabled\":true,\"allowedSenders\":[\""
                                        + B
                                        + "\"],\"allowedSenderDestinations\":[\""
                                        + B
                                        + "\"]}"));
        remote.normalizeResponse =
                value -> {
                    // The Destination API omits a disabled restriction with both lists empty.
                    // Keep ACK and GET independent so readback cannot hide a contradictory ACK.
                    representRestriction(value, acknowledgement);
                    representRestriction(remote.documents.get(A), readback);
                    value.getAsJsonObject("contactInformation").remove("cc");
                    remote.documents.get(A).getAsJsonObject("contactInformation").remove("cc");
                };
        return remote;
    }

    private static void representRestriction(JsonObject document, String representation) {
        if ("omitted".equals(representation)) document.remove("senderAccessRestricted");
        if ("null".equals(representation))
            document.add("senderAccessRestricted", JsonNull.INSTANCE);
    }
}
