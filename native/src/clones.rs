//! The chats and private projects an app takes to the next network (ADR 0131).

use std::collections::BTreeSet;

use anyhow::anyhow;
use archive::rejoins_with;
use holochain::conductor::api::{AppInfo, AppRequest, AppResponse, CellInfo};
use holochain::prelude::*;
use holochain_types::app::CreateCloneCellPayload;

use crate::archivist::OnDevice;

/// Every cell of `app` with its role, chats and private projects first (a public project's booking
/// names a message in one), without the chats that are `gone`: their person deleted them.
pub fn private_first<'a>(
    app: &'a AppInfo,
    gone: &BTreeSet<String>,
) -> Vec<(&'a String, &'a CellInfo)> {
    let mut cells: Vec<(&String, &CellInfo)> = Vec::new();
    for (role, of_role) in &app.cell_info {
        cells.extend(of_role.iter().map(|cell| (role, cell)));
    }
    cells.retain(|(_, cell)| {
        !matches!(cell, CellInfo::Cloned(c) if gone.contains(&c.dna_modifiers.network_seed))
    });
    cells.sort_by_key(|(_, cell)| !matches!(cell, CellInfo::Cloned(_)));
    cells
}

/// The new app's clone with the old clone's seed and properties, joined with the same proof;
/// created when missing.
pub async fn same_clone(
    from: &OnDevice,
    new: &mut AppInfo,
    role: &str,
    old: &ClonedCell,
) -> anyhow::Result<CellId> {
    let same = |c: &CellInfo| match c {
        CellInfo::Cloned(c)
            if c.dna_modifiers.network_seed == old.dna_modifiers.network_seed
                && c.dna_modifiers.properties == old.dna_modifiers.properties =>
        {
            Some(c.cell_id.clone())
        }
        _ => None,
    };
    if let Some(id) = new.cell_info.get(role).into_iter().flatten().find_map(same) {
        return Ok(id);
    }
    let proof = rejoins_with(from, role, &old.cell_id).await?;
    // The conductor stored the clone's properties as msgpack of the YAML value.
    let properties = YamlProperties::try_from(old.dna_modifiers.properties.clone())
        .map_err(|e| anyhow!("clone properties: {e:?}"))?;
    let payload = CreateCloneCellPayload {
        role_name: role.to_string(),
        modifiers: DnaModifiersOpt::none()
            .with_network_seed(old.dna_modifiers.network_seed.clone())
            .with_properties(properties),
        membrane_proof: proof,
        name: Some(old.name.clone()),
    };
    let request = AppRequest::CreateCloneCell(Box::new(payload));
    let answer = from
        .runtime
        .handle_app_request(new.installed_app_id.clone(), request);
    let answer = Box::pin(answer);
    let AppResponse::CloneCellCreated(clone) = answer.await? else {
        return Err(anyhow!("clone {role}: unexpected answer"));
    };
    new.cell_info
        .entry(role.to_string())
        .or_default()
        .push(CellInfo::Cloned(clone.clone()));
    Ok(clone.cell_id)
}
