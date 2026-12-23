//! A person's route (ADR 0150): the relays that wake their devices, and each device's notice
//! key. It rides in a link's tag, so a sender reads it with one `get_links`.

use hdi::prelude::*;

use crate::{invalid, valid};

/// Most relays one person uses (a few, so one being down doesn't matter).
pub const RELAYS_MAX: usize = 3;
/// Most devices one person's route lists.
pub const DEVICES_MAX: usize = 6;
/// Longest device id (a short random name the device picks).
pub const DEVICE_ID_MAX: usize = 16;

/// One device: its id at the relays, and the ed25519 public key a sender seals notices to.
/// The device keeps the secret half; relays never see it.
#[derive(Serialize, Deserialize, Debug, Clone, PartialEq, Eq)]
pub struct DeviceKey {
    pub id: String,
    pub key: AgentPubKey,
}

#[derive(Serialize, Deserialize, Debug, Clone, PartialEq, Eq, SerializedBytes)]
pub struct Route {
    pub relays: Vec<AgentPubKey>,
    pub devices: Vec<DeviceKey>,
}

impl Route {
    /// Why a route is refused, if it is.
    #[must_use]
    pub fn problem(&self) -> Option<&'static str> {
        if self.relays.len() > RELAYS_MAX || self.devices.len() > DEVICES_MAX {
            return Some("a route lists at most 3 relays and 6 devices");
        }
        let id_ok = |id: &str| {
            !id.is_empty()
                && id.len() <= DEVICE_ID_MAX
                && id.chars().all(|c| c.is_ascii_alphanumeric() || c == '-')
        };
        if !self.devices.iter().all(|d| id_ok(&d.id)) {
            return Some("a device id is up to 16 letters, digits or dashes");
        }
        None
    }

    /// The route in a link's tag.
    #[must_use]
    pub fn from_tag(tag: &[u8]) -> Option<Route> {
        Route::try_from(SerializedBytes::from(UnsafeBytes::from(tag.to_vec()))).ok()
    }
}

pub(crate) fn validate(
    action: &TypedAction<CreateLinkData>,
    author: &AgentPubKey,
) -> ExternResult<ValidateCallbackResult> {
    let mine = |h: &AnyLinkableHash| h.clone().into_agent_pub_key().as_ref() == Some(author);
    if !mine(&action.base_address) || !mine(&action.target_address) {
        return invalid("a route is from yourself to yourself");
    }
    match Route::from_tag(pass_proof::own_tag(&action.tag)) {
        Some(route) => match route.problem() {
            Some(reason) => invalid(reason),
            None => valid(),
        },
        None => invalid("a route's tag is its relays and devices"),
    }
}

#[cfg(test)]
#[allow(clippy::unwrap_used)]
mod tests {
    use super::*;

    fn key(n: u8) -> AgentPubKey {
        AgentPubKey::from_raw_36(vec![n; 36])
    }

    fn route(relays: u8, ids: &[&str]) -> Route {
        Route {
            relays: (0..relays).map(key).collect(),
            devices: ids
                .iter()
                .map(|id| DeviceKey {
                    id: (*id).to_string(),
                    key: key(9),
                })
                .collect(),
        }
    }

    #[test]
    fn a_small_route_is_fine_and_survives_its_tag() {
        let r = route(2, &["phone-1", "laptop"]);
        assert_eq!(r.problem(), None);
        let bytes = SerializedBytes::try_from(r.clone())
            .unwrap()
            .bytes()
            .clone();
        assert_eq!(Route::from_tag(&bytes), Some(r));
    }

    #[test]
    fn too_many_relays_or_devices_is_refused() {
        assert!(route(4, &[]).problem().is_some());
        assert!(route(1, &["a", "b", "c", "d", "e", "f", "g"])
            .problem()
            .is_some());
    }

    #[test]
    fn device_ids_are_short_plain_names() {
        assert!(route(1, &[""]).problem().is_some());
        assert!(route(1, &["has space"]).problem().is_some());
        assert!(route(1, &["seventeen-chars-x"]).problem().is_some());
        assert_eq!(route(1, &["ABC-123"]).problem(), None);
    }

    #[test]
    fn garbage_is_not_a_route() {
        assert_eq!(Route::from_tag(&[1, 2, 3]), None);
    }
}
