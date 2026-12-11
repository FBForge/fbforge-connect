package org.fitconnect.integration.host;

import com.google.gson.*;
import java.util.*;
import java.util.function.Consumer;
import org.fitconnect.integration.contract.AuthenticatedSession;
import org.fitconnect.integration.contract.SessionException;

/** Verifies PATCH acknowledgements and readback without retaining sensitive response values. */
final class DestinationPatchVerification {
    private DestinationPatchVerification() {}

    static Set<String> responseMembers(
            String id, JsonObject patch, String body, Consumer<String> diagnostic) {
        // The SDK can serialize a default value for an absent wire field.
        diagnostic.accept("response");
        var wire = StrictJson.object(body, 64 * 1024);
        diagnostic.accept("destinationId");
        requireIdentity(id, wire);
        for (String field : patch.keySet()) {
            diagnostic.accept(field);
            var actual = wire.get(field);
            if (actual != null
                    && actual.isJsonNull()
                    && !patch.get(field).isJsonNull()
                    && !clearsCallback(field, patch.get(field))
                    && !clearsSenderAccess(field, patch.get(field)))
                throw error("invalid_resource");
        }
        return Set.copyOf(wire.keySet());
    }

    private static void requireIdentity(String id, JsonObject result) {
        if (!new JsonPrimitive(id).equals(result.get("destinationId")))
            throw error("invalid_resource");
    }

    static boolean matches(
            AuthenticatedSession session,
            String id,
            JsonObject patch,
            JsonObject result,
            Set<String> responseMembers,
            Consumer<String> diagnostic) {
        diagnostic.accept("destinationId");
        requireIdentity(id, result);
        boolean complete = true;
        for (String field : patch.keySet()) {
            if (responseMembers != null && !responseMembers.contains(field)) {
                complete = false;
                continue;
            }
            diagnostic.accept(field);
            if (Set.of("publicServices", "processMessages", "metadataVersions").contains(field)) {
                var projected = new JsonObject();
                projected.add(field, result.get(field));
                var returned =
                        StrictJson.object(
                                session.canonicalDestinationMutation("patch", projected.toString()),
                                65536);
                var intended =
                        StrictJson.object(
                                session.canonicalDestinationMutation(
                                        "patch", "{\"" + field + "\":" + patch.get(field) + "}"),
                                65536);
                if (!normalizedReplyStandards(returned).equals(normalizedReplyStandards(intended)))
                    throw error("invalid_resource");
            } else if (!matchesField(field, patch.get(field), result.get(field)))
                throw error("invalid_resource");
        }
        return complete;
    }

    private static boolean matchesField(String field, JsonElement intended, JsonElement returned) {
        if ("callback".equals(field)) {
            if (clearsCallback(field, intended)) {
                if (returned == null || returned.isJsonNull()) return true;
                return returned instanceof JsonObject actual
                        && actual.keySet().stream().allMatch(Set.of("url", "secret")::contains)
                        && actual.entrySet().stream()
                                .allMatch(entry -> entry.getValue().isJsonNull());
            }
            return intended instanceof JsonObject expected
                    && returned instanceof JsonObject actual
                    && Objects.equals(expected.get("url"), actual.get("url"));
        }
        if ("senderAccessRestricted".equals(field) && intended instanceof JsonObject expected) {
            if (returned == null || returned.isJsonNull())
                return clearsSenderAccess(field, intended);
            return returned instanceof JsonObject actual
                    && normalizedSenderAccess(expected).equals(normalizedSenderAccess(actual));
        }
        if ("contactInformation".equals(field)
                && intended instanceof JsonObject expected
                && returned instanceof JsonObject actual
                && expected.get("cc") instanceof JsonArray intendedCc
                && intendedCc.isEmpty()) {
            var actualCc = actual.get("cc");
            if (actualCc == null
                    || actualCc.isJsonNull()
                    || actualCc instanceof JsonArray entries && entries.isEmpty()) {
                // A cleared optional CC list may be omitted on readback. The remaining
                // contact information must still match, as must any non-empty list.
                var expectedContact = expected.deepCopy();
                var actualContact = actual.deepCopy();
                expectedContact.remove("cc");
                actualContact.remove("cc");
                return expectedContact.equals(actualContact);
            }
        }
        return Objects.equals(intended, returned);
    }

    static boolean removesCallback(JsonObject patch) {
        return clearsCallback("callback", patch.get("callback"));
    }

    private static boolean clearsCallback(String field, JsonElement value) {
        return "callback".equals(field)
                && value != null
                && (value.isJsonNull() || value instanceof JsonObject object && object.isEmpty());
    }

    private static boolean clearsSenderAccess(String field, JsonElement value) {
        if (!"senderAccessRestricted".equals(field) || !(value instanceof JsonObject expected))
            return false;
        // The API omits a disabled restriction only when both allowlists are empty.
        // Disabling alone must not confirm that retained entries were also removed.
        var disabled = new JsonObject();
        disabled.addProperty("enabled", false);
        return normalizedSenderAccess(expected).equals(disabled);
    }

    private static JsonObject normalizedSenderAccess(JsonObject value) {
        var copy = value.deepCopy();
        for (String key : List.of("allowedSenders", "allowedSenderDestinations")) {
            var entries = copy.get(key);
            if (entries != null
                    && (entries.isJsonNull()
                            || entries instanceof JsonArray array && array.isEmpty()))
                copy.remove(key);
        }
        return copy;
    }

    // Supported reply schemas are membership, not preference. Keep the dispatched request exact,
    // but accept a server ordering change in this advertised list. Sorting preserves duplicates:
    // missing, added or changed standards still fail verification and never cause an automatic
    // retry.
    private static JsonObject normalizedReplyStandards(JsonObject value) {
        var copy = value.deepCopy();
        if (!(copy.get("publicServices") instanceof JsonArray services)) return copy;
        for (var service : services) {
            if (!(service instanceof JsonObject object)
                    || !(object.get("replyChannels") instanceof JsonObject channels)
                    || !(channels.get("fitConnect") instanceof JsonObject fit)
                    || !(fit.get("processStandards") instanceof JsonArray standards)) continue;
            var sorted = new JsonArray();
            standards.asList().stream()
                    .sorted(Comparator.comparing(JsonElement::toString))
                    .forEach(sorted::add);
            fit.add("processStandards", sorted);
        }
        // Normalized reply lists also change a Service record's hash and thus SDK Set iteration.
        var sortedServices = new JsonArray();
        services.asList().stream()
                .sorted(Comparator.comparing(JsonElement::toString))
                .forEach(sortedServices::add);
        copy.add("publicServices", sortedServices);
        return copy;
    }

    static Consumer<String> reporter(String[] target, String phase) {
        return field -> target[0] = label(phase, field);
    }

    static String label(String phase, String field) {
        return phase
                + ":"
                + (Set.of(
                                        "response",
                                        "destinationId",
                                        "name",
                                        "status",
                                        "contactInformation",
                                        "metadataVersions",
                                        "publicServices",
                                        "processMessages",
                                        "callback",
                                        "senderAccessRestricted",
                                        "publicForRouting")
                                .contains(field)
                        ? field
                        : "response");
    }

    private static SessionException error(String code) {
        return new SessionException(code);
    }
}
