//! Validates actual Java IPC snapshots with the product journal and Windows DPAPI.
use fbforge_connect_native_contracts::profile_workspace_store::Workspace;
use serde_json::Value;
use std::io::Read;

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let path = std::env::args()
        .nth(1)
        .ok_or("journal_contract_path_missing")?;
    let mut bytes = Vec::new();
    std::fs::File::open(path)?
        .take(65537)
        .read_to_end(&mut bytes)?;
    assert!(bytes.len() <= 65536, "journal_contract_too_large");
    let snapshots: Vec<Value> = serde_json::from_slice(&bytes)?;
    assert_eq!(snapshots.len(), 6);
    let mut workspace = Workspace::default();
    for snapshot in &snapshots {
        workspace.journal(snapshot.clone())?;
        workspace.validate()?;
        assert_eq!(workspace.history[0]["snapshot"], *snapshot);
        workspace = serde_json::from_slice(&serde_json::to_vec(&workspace)?)?;
    }
    assert_eq!(workspace.history.len(), 3);
    #[cfg(windows)]
    protected_roundtrip(&snapshots)?;
    println!("Actual Java destination snapshots satisfy the Rust journal contract.");
    Ok(())
}

#[cfg(windows)]
fn protected_roundtrip(snapshots: &[Value]) -> Result<(), Box<dyn std::error::Error>> {
    use fbforge_connect_native_contracts::{
        environments::Environment, profile_workspace_store::WorkspaceStore, protocol::ApiVersion,
    };
    use std::time::{SystemTime, UNIX_EPOCH};
    let root = std::env::temp_dir().join(format!(
        "fbforge-journal-contract-{}-{}",
        std::process::id(),
        SystemTime::now().duration_since(UNIX_EPOCH)?.as_nanos()
    ));
    std::fs::create_dir(&root)?;
    let result = (|| -> Result<(), Box<dyn std::error::Error>> {
        let store = WorkspaceStore::new(
            &root,
            "11111111-1111-4111-8111-111111111111",
            Environment::TEST,
            ApiVersion::V3,
        )?;
        let mut workspace = Workspace::default();
        for snapshot in snapshots {
            workspace.journal(snapshot.clone())?;
            store.save(&workspace)?;
            workspace = store.read()?;
            assert_eq!(workspace.history[0]["snapshot"], *snapshot);
        }
        Ok(())
    })();
    let cleanup = std::fs::remove_dir_all(&root);
    result?;
    cleanup?;
    Ok(())
}
