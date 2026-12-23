//! JSON in a body that isn't labelled as JSON (ADR 0172). A page on another origin may post plain
//! text without asking first; `application/json` makes the browser send a permission request
//! ahead of it, one more round trip on the two calls every page opens with. Nothing here relies
//! on the label: these routes use no cookies, and every caller is allowed anyway.

use axum::body::Bytes;
use axum::extract::{FromRequest, Request};
use axum::http::StatusCode;
use serde::de::DeserializeOwned;

use super::ApiError;

/// Like `axum::Json`, whatever the request's content type.
#[derive(Debug)]
pub struct PlainJson<T>(pub T);

impl<S: Send + Sync, T: DeserializeOwned> FromRequest<S> for PlainJson<T> {
    type Rejection = ApiError;

    async fn from_request(req: Request, state: &S) -> Result<Self, ApiError> {
        let bytes = Bytes::from_request(req, state)
            .await
            .map_err(|e| ApiError(e.status(), e.body_text()))?;
        serde_json::from_slice(&bytes).map(Self).map_err(|e| {
            ApiError(
                StatusCode::BAD_REQUEST,
                format!("The request isn't JSON: {e}"),
            )
        })
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use axum::body::Body;

    async fn read(content_type: &str, body: &'static str) -> Result<Vec<u8>, StatusCode> {
        let req = Request::builder()
            .header("content-type", content_type)
            .body(Body::from(body))
            .expect("request");
        PlainJson::<Vec<u8>>::from_request(req, &())
            .await
            .map(|p| p.0)
            .map_err(|e| e.0)
    }

    #[tokio::test]
    async fn the_label_makes_no_difference() {
        assert_eq!(
            read("text/plain;charset=UTF-8", "[1,2]").await,
            Ok(vec![1, 2])
        );
        assert_eq!(read("application/json", "[1,2]").await, Ok(vec![1, 2]));
        assert_eq!(read("text/plain", "no").await, Err(StatusCode::BAD_REQUEST));
    }
}
