//! This desktop's archivist (ADR 0123): a second agent, apart from the person's, that holds
//! the commons and the directory and reads them for the feed index (`archive`), as the
//! gateway's archivist does (`services/gateway/src/node/archivist.rs`). It never writes, and
//! no window is bound to it, so the UI cannot call it.

use std::fmt::Write;
use std::sync::OnceLock;

use anyhow::{anyhow, Context};
use archive::{Calls, Cells};
use holochain::conductor::api::{AppInfo, AppRequest, AppResponse, CellInfo};
use holochain::prelude::*;
use holochain_types::app::{AppBundle, AppBundleSource, InstallAppPayload};
use sha2::Digest;
use tauri_plugin_hc::Runtime;

use crate::HAPP;

pub const PREFIX: &str = "archivist-d-";

/// Zome calls as the archivist, through the plugin's in-process App API: signed with its
/// key, then handled as `CallZome` (no websocket, no port). Also used as the person's own
/// agent, to ask desktops from a light device (`ask.rs`).
#[derive(Clone)]
pub struct OnDevice {
    pub runtime: Runtime,
    pub app_id: String,
    pub agent: AgentPubKey,
}

impl Calls for OnDevice {
    async fn call<I, O>(
        &self,
        cell: &CellId,
        zome: &str,
        func: &str,
        payload: I,
    ) -> anyhow::Result<O>
    where
        I: serde::Serialize + std::fmt::Debug + Send,
        O: serde::de::DeserializeOwned + std::fmt::Debug + Send,
    {
        let now = Timestamp::now();
        let params = ZomeCallParams {
            provenance: self.agent.clone(),
            cell_id: cell.clone(),
            zome_name: zome.into(),
            fn_name: func.into(),
            cap_secret: None,
            payload: ExternIO::encode(payload)?,
            nonce: Nonce256Bits::from(rand::random::<[u8; 32]>()),
            expires_at: Timestamp(now.as_micros() + 300_000_000),
        };
        let signed = self.runtime.sign_zome_call(params).await?;
        let request = AppRequest::CallZome(Box::new(signed));
        let answer = Box::pin(
            self.runtime
                .handle_app_request(self.app_id.clone(), request),
        );
        match answer.await? {
            AppResponse::ZomeCalled(io) => io.decode().map_err(|e| anyhow!("{zome}/{func}: {e}")),
            other => Err(anyhow!("{zome}/{func}: {other:?}")),
        }
    }
}

/// The archivist's app for the bundled hApp, installed if needed, with its two cells. The
/// previous version's app carries its public records across first (`migrating::carry_public`).
pub async fn open(runtime: &Runtime) -> anyhow::Result<(OnDevice, Cells)> {
    let id = format!("{PREFIX}{}", integrity_version().await?);
    let apps = runtime.list_apps().await?;
    let app = match apps.iter().find(|a| a.installed_app_id == id) {
        Some(app) => app.clone(),
        None => Box::pin(install(runtime, &id, &apps)).await?,
    };
    Box::pin(crate::coordinators::refresh(runtime, &app)).await?;
    // A previous version's archivist stays 30 days to carry public records across (ADR 0146).
    tauri::async_runtime::spawn(crate::migrating::carry_public(runtime.clone(), app.clone()));
    handles(runtime, &app)
}

/// The archivist if this desktop already has one: for looking something up, with none of
/// `open`'s installing and updating.
pub async fn existing(runtime: &Runtime) -> anyhow::Result<Option<(OnDevice, Cells)>> {
    let id = format!("{PREFIX}{}", integrity_version().await?);
    let apps = runtime.list_apps().await?;
    let app = apps.iter().find(|a| a.installed_app_id == id);
    app.map(|a| handles(runtime, a)).transpose()
}

fn handles(runtime: &Runtime, app: &AppInfo) -> anyhow::Result<(OnDevice, Cells)> {
    let cells = Cells {
        directory: provisioned(app, "directory")?,
        commons: provisioned(app, "project")?,
    };
    let calls = OnDevice {
        runtime: runtime.clone(),
        app_id: app.installed_app_id.clone(),
        agent: app.agent_pub_key.clone(),
    };
    Ok((calls, cells))
}

/// One archivist key for the life of this device, across hApp versions (ADR 0034).
async fn install(runtime: &Runtime, id: &str, apps: &[AppInfo]) -> anyhow::Result<AppInfo> {
    let older: Vec<&AppInfo> = apps
        .iter()
        .filter(|a| a.installed_app_id.starts_with(PREFIX))
        .collect();
    let agent = match older.first() {
        Some(app) => app.agent_pub_key.clone(),
        None => runtime.generate_agent_pub_key().await?,
    };
    let payload = InstallAppPayload {
        source: AppBundleSource::Bytes(HAPP.to_vec().into()),
        agent_key: Some(agent),
        installed_app_id: Some(id.into()),
        network_seed: None,
        roles_settings: None,
        ignore_genesis_failure: false,
        restore_from_dht: false,
    };
    Box::pin(runtime.install_app(payload)).await?;
    let app = runtime.enable_app(id.into()).await?;
    log::info!("archivist installed as {id}");
    Ok(app)
}

/// The gateway's integrity version (`services/gateway/src/node/bundle.rs`): first 8 hex of
/// sha256 over the sorted DNA hashes, so the archivist changes only with integrity.
pub(crate) async fn integrity_version() -> anyhow::Result<String> {
    static VERSION: OnceLock<String> = OnceLock::new();
    if let Some(v) = VERSION.get() {
        return Ok(v.clone());
    }
    let app = AppBundle::unpack(HAPP).context("unpack hApp")?;
    let mut hashes = Vec::new();
    for role in app.manifest().app_roles() {
        let path = role
            .dna
            .path
            .clone()
            .ok_or_else(|| anyhow!("role {} has no DNA", role.name))?;
        let bytes = app
            .get_resource(&path)
            .ok_or_else(|| anyhow!("missing DNA {path}"))?;
        let dna: DnaBundle = mr_bundle::Bundle::unpack(bytes.as_ref())?.into();
        let (_, hash) = dna.into_dna_file(DnaModifiersOpt::none()).await?;
        hashes.push(hash.to_string());
    }
    hashes.sort();
    let digest = sha2::Sha256::digest(hashes.join(",").as_bytes());
    let version = digest[..4].iter().fold(String::new(), |mut hex, b| {
        let _ = write!(hex, "{b:02x}");
        hex
    });
    Ok(VERSION.get_or_init(|| version).clone())
}

pub fn provisioned(app: &AppInfo, role: &str) -> anyhow::Result<CellId> {
    app.cell_info
        .get(role)
        .into_iter()
        .flatten()
        .find_map(|c| match c {
            CellInfo::Provisioned(c) => Some(c.cell_id.clone()),
            _ => None,
        })
        .ok_or_else(|| anyhow!("{} has no {role} cell", app.installed_app_id))
}
