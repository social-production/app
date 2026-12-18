//! The short signed tokens Google (RS256) and Apple (ES256) want before they take a push.
use anyhow::anyhow;
use ring::rand::SystemRandom;
use ring::signature::{
    EcdsaKeyPair, RsaKeyPair, ECDSA_P256_SHA256_FIXED_SIGNING, RSA_PKCS1_SHA256,
};

use crate::b64;

fn signing_input(header: &serde_json::Value, claims: &serde_json::Value) -> String {
    format!(
        "{}.{}",
        b64(header.to_string().as_bytes()),
        b64(claims.to_string().as_bytes())
    )
}

/// An RS256 JWT, for Google's OAuth token exchange.
pub(super) fn rs256(key: &RsaKeyPair, claims: &serde_json::Value) -> anyhow::Result<String> {
    let input = signing_input(&serde_json::json!({"alg": "RS256", "typ": "JWT"}), claims);
    let mut sig = vec![0; key.public().modulus_len()];
    key.sign(
        &RSA_PKCS1_SHA256,
        &SystemRandom::new(),
        input.as_bytes(),
        &mut sig,
    )
    .map_err(|_| anyhow!("sign the Google token"))?;
    Ok(format!("{input}.{}", b64(&sig)))
}

/// An ES256 JWT with a key id, for APNs.
pub(super) fn es256(
    key: &EcdsaKeyPair,
    kid: &str,
    claims: &serde_json::Value,
) -> anyhow::Result<String> {
    let header = serde_json::json!({"alg": "ES256", "kid": kid});
    let input = signing_input(&header, claims);
    let sig = key
        .sign(&SystemRandom::new(), input.as_bytes())
        .map_err(|_| anyhow!("sign the Apple token"))?;
    Ok(format!("{input}.{}", b64(sig.as_ref())))
}

/// The DER inside a PEM block ("-----BEGIN PRIVATE KEY-----"), as service-account files and
/// Apple's `.p8` keys hold it.
pub(super) fn pem_der(pem: &str) -> anyhow::Result<Vec<u8>> {
    use base64::Engine;
    let body: String = pem
        .lines()
        .filter(|l| !l.starts_with("-----"))
        .map(str::trim)
        .collect();
    base64::engine::general_purpose::STANDARD
        .decode(body)
        .map_err(|e| anyhow!("read the key: {e}"))
}

pub(super) fn es256_key(pem: &str) -> anyhow::Result<EcdsaKeyPair> {
    EcdsaKeyPair::from_pkcs8(
        &ECDSA_P256_SHA256_FIXED_SIGNING,
        &pem_der(pem)?,
        &SystemRandom::new(),
    )
    .map_err(|_| anyhow!("the APNs key isn't a P-256 PKCS#8 key"))
}

pub(super) fn rs256_key(pem: &str) -> anyhow::Result<RsaKeyPair> {
    RsaKeyPair::from_pkcs8(&pem_der(pem)?)
        .map_err(|_| anyhow!("the service account key isn't an RSA PKCS#8 key"))
}
