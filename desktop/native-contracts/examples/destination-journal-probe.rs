//! Isolated Windows CI probe. Never uses the live app profile or the FIT-Connect API.
#[cfg_attr(not(windows), allow(dead_code))]
fn probe() -> Result<(), Box<dyn std::error::Error>> {
    use fbforge_connect_native_contracts::{
        environments::Environment,
        profile_workspace_store::{Workspace, WorkspaceStore},
        protocol::ApiVersion,
    };
    use serde_json::{json, Value};
    use std::time::{SystemTime, UNIX_EPOCH};

    let id = "11111111-1111-4111-8111-111111111111";
    let root = std::env::temp_dir().join(format!(
        "fbforge-destination-journal-probe-{}-{}",
        std::process::id(),
        SystemTime::now().duration_since(UNIX_EPOCH)?.as_nanos()
    ));
    std::fs::create_dir(&root)?;
    let result = (|| -> Result<(), Box<dyn std::error::Error>> {
        let store = WorkspaceStore::new(&root, id, Environment::TEST, ApiVersion::V3)?;
        let mut workspace = Workspace::default();
        let mut prepared = json!({
            "attemptId": id,
            "status": "prepared",
            "changes": [{
                "destinationId": id,
                "name": "Synthetic probe",
                "beforeJson": "{}",
                "afterJson": r#"{"contactInformation":{"unit":"Synthetic"}}"#,
                "status": "prepared",
                "error": null,
                "httpStatus": null,
                "problemType": null,
                "verification": null
            }]
        });
        workspace.journal(prepared.clone())?;
        store.save(&workspace)?;
        assert_eq!(store.read()?.history[0]["snapshot"], prepared);

        prepared["status"] = json!("uncertain");
        let row = &mut prepared["changes"][0];
        row["status"] = json!("uncertain");
        row["error"] = json!("invalid_resource");
        row["verification"] = json!("readback:callback");
        let mut reloaded = store.read()?;
        reloaded.journal(prepared.clone())?;
        store.save(&reloaded)?;
        let mut persisted = store.read()?;
        assert_eq!(persisted.history[0]["snapshot"], prepared);
        let mut invalid = prepared;
        invalid["changes"][0]["verification"] = Value::String("readback:secret".into());
        assert_eq!(persisted.journal(invalid), Err("vault_invalid"));
        assert_eq!(store.read()?.history, persisted.history);
        Ok(())
    })();
    let cleanup = std::fs::remove_dir_all(&root);
    result?;
    cleanup?;
    println!("Protected destination journal round-trip passed.");
    Ok(())
}

#[cfg(windows)]
fn main() -> Result<(), Box<dyn std::error::Error>> {
    probe()
}

#[cfg(not(windows))]
fn main() {
    panic!("This probe requires Windows DPAPI");
}
