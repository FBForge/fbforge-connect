//! Allowlisted metadata for destination mutation verification in the protected journal.
use serde_json::Value;

// Accept the engine's fixed verification label, never a response value or payload.
pub(super) fn valid_destination_verification(row: &Value) -> bool {
    if row["verification"].is_null() {
        return true;
    }
    row["status"] == "uncertain"
        && row["error"].is_string()
        && row["verification"]
            .as_str()
            .and_then(|label| label.split_once(':'))
            .is_some_and(|(phase, field)| {
                matches!(phase, "wire_ack" | "sdk_ack" | "readback")
                    && matches!(
                        field,
                        "response"
                            | "destinationId"
                            | "name"
                            | "status"
                            | "contactInformation"
                            | "metadataVersions"
                            | "publicServices"
                            | "processMessages"
                            | "callback"
                            | "senderAccessRestricted"
                            | "publicForRouting"
                    )
            })
}
#[cfg(test)]
mod tests {
    use super::super::Workspace;
    use super::Value;

    #[test]
    fn journal_accepts_engine_verification_contract_without_admitting_raw_data() {
        let id = "11111111-1111-4111-8111-111111111111";
        let mut prepared = serde_json::json!({
            "attemptId": id,
            "status": "prepared",
            "changes": [{
                "destinationId": id, "name": "Synthetic",
                "beforeJson": r#"{"name":"Before"}"#,
                "afterJson": r#"{"name":"After"}"#,
                "status": "prepared", "error": null
            }]
        });
        // Production Gson includes null-valued record members in the engine response.
        prepared["changes"][0]["httpStatus"] = Value::Null;
        prepared["changes"][0]["problemType"] = Value::Null;
        prepared["changes"][0]["verification"] = Value::Null;
        let mut data = Workspace::default();
        data.journal(prepared.clone()).unwrap();

        let mut uncertain = prepared.clone();
        uncertain["status"] = serde_json::json!("uncertain");
        uncertain["changes"][0]["status"] = serde_json::json!("uncertain");
        uncertain["changes"][0]["error"] = serde_json::json!("invalid_resource");
        for label in [
            "wire_ack:destinationId",
            "sdk_ack:response",
            "readback:callback",
        ] {
            uncertain["changes"][0]["verification"] = serde_json::json!(label);
            data.journal(uncertain.clone()).unwrap();
            assert_eq!(data.history[0]["snapshot"], uncertain);
        }
        let previous = data.history.clone();
        for bad in [
            serde_json::json!("readback:secret"),
            serde_json::json!("readback:callback:raw"),
            serde_json::json!("unexpected:callback"),
            serde_json::json!({"phase":"readback","field":"callback"}),
        ] {
            let mut invalid = uncertain.clone();
            invalid["changes"][0]["verification"] = bad;
            assert_eq!(data.journal(invalid), Err("vault_invalid"));
        }
        prepared["changes"][0]["verification"] = serde_json::json!("readback:callback");
        assert_eq!(data.journal(prepared), Err("vault_invalid"));
        assert_eq!(data.history, previous);
        data.validate().unwrap();
    }
}
