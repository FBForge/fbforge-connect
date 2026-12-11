package org.fitconnect.integration.host;

import static org.junit.jupiter.api.Assertions.*;

import com.google.gson.*;
import java.nio.file.*;
import org.fitconnect.integration.contract.*;
import org.junit.jupiter.api.Test;

/** Supplies actual engine IPC snapshots to the product Rust journal validator in CI. */
class DestinationJournalContractTest {
    @Test
    void exportsPreparedCompletedCancelledAndUncertainEngineSnapshots() throws Exception {
        var remote = new DestinationManagementTest.Remote();
        var snapshots = new JsonArray();
        try (var registry = DestinationManagementTest.registry();
                var sessions =
                        new SessionManager(
                                registry,
                                (u, b) ->
                                        "{\"access_token\":\"synthetic-token\",\"expires_in\":3600}",
                                api -> remote);
                var engine = new Engine(registry, sessions)) {
            var session = sessions.open(ApiVersion.V3, SessionRole.ONLINE_SERVICE, "id", "secret");
            var request = new JsonObject();
            request.addProperty("protocolVersion", 1);
            request.addProperty("id", "journal-contract");
            request.addProperty("apiVersion", "v3");
            request.addProperty("sessionId", session.sessionId());
            prepare(request, "first");
            var prepared = snapshot(engine, request, "prepared");
            assertTrue(
                    prepared.getAsJsonArray("changes")
                            .get(0)
                            .getAsJsonObject()
                            .get("verification")
                            .isJsonNull());
            snapshots.add(prepared);
            execute(request, prepared, "execute_destination_update");
            snapshots.add(snapshot(engine, request, "completed"));
            request.remove("attemptId");
            request.addProperty("command", "destination_update_state");
            snapshots.add(snapshot(engine, request, "completed"));
            prepare(request, "cancelled");
            prepared = snapshot(engine, request, "prepared");
            execute(request, prepared, "cancel_destination_update");
            snapshots.add(snapshot(engine, request, "cancelled"));
            remote.normalizeResponse = value -> value.addProperty("name", "contradictory");
            prepare(request, "uncertain");
            prepared = snapshot(engine, request, "prepared");
            snapshots.add(prepared);
            execute(request, prepared, "execute_destination_update");
            var uncertain = snapshot(engine, request, "uncertain");
            assertEquals(
                    "sdk_ack:name",
                    uncertain
                            .getAsJsonArray("changes")
                            .get(0)
                            .getAsJsonObject()
                            .get("verification")
                            .getAsString());
            snapshots.add(uncertain);
        }
        var path = Path.of("target/destination-journal-contract.json");
        Files.createDirectories(path.getParent());
        Files.writeString(path, snapshots.toString());
    }

    private static void prepare(JsonObject request, String name) {
        request.remove("attemptId");
        request.addProperty("command", "prepare_destination_update");
        request.addProperty(
                "destinationDocument",
                DestinationManagementTest.request(
                        "{\"name\":\"" + name + "\"}", DestinationManagementTest.A));
    }

    private static void execute(JsonObject request, JsonObject prepared, String command) {
        request.remove("destinationDocument");
        request.addProperty("command", command);
        request.addProperty("attemptId", prepared.get("attemptId").getAsString());
    }

    private static JsonObject snapshot(Engine engine, JsonObject request, String status) {
        var response = JsonParser.parseString(engine.handle(request.toString())).getAsJsonObject();
        assertTrue(response.get("ok").getAsBoolean(), response.toString());
        var data = response.getAsJsonObject("result").getAsJsonObject("data");
        assertEquals(status, data.get("status").getAsString());
        return data;
    }
}
