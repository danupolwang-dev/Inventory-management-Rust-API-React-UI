use axum::{
    extract::Request,
    http::{HeaderValue, StatusCode},
    middleware::Next,
    response::Response,
};

use std::{
    collections::HashMap,
    sync::{Arc, Mutex},
    time::{Duration, Instant},
};

#[derive(Clone)]
pub struct RateLimitState {
    requests: Arc<Mutex<HashMap<String, (u32, Instant)>>>,
    max_requests: u32,
    window: Duration,
}

impl RateLimitState {
    pub fn new(max_requests: u32, window_seconds: u64) -> Self {
        Self {
            requests: Arc::new(Mutex::new(HashMap::new())),
            max_requests,
            window: Duration::from_secs(window_seconds),
        }
    }
}

pub async fn rate_limit(
    request: Request,
    next: Next,
) -> Result<Response, StatusCode> {

    let state = request
        .extensions()
        .get::<RateLimitState>()
        .cloned()
        .ok_or(StatusCode::INTERNAL_SERVER_ERROR)?;

    let client_ip = request
        .extensions()
        .get::<axum::extract::ConnectInfo<std::net::SocketAddr>>()
        .map(|info| info.0.ip().to_string())
        .unwrap_or_else(|| "unknown".to_string());

    let now = Instant::now();

    let remaining = {
        let mut requests = state.requests
            .lock()
            .map_err(|_| StatusCode::INTERNAL_SERVER_ERROR)?;

        let entry = requests
            .entry(client_ip)
            .or_insert((0, now));

        if now.duration_since(entry.1) >= state.window {
            *entry = (0, now);
        }

        if entry.0 >= state.max_requests {
            return Err(StatusCode::TOO_MANY_REQUESTS);
        }

        entry.0 += 1;

        state.max_requests - entry.0
    };

    let mut response = next.run(request).await;

    response.headers_mut().insert(
        "X-RateLimit-Limit",
        HeaderValue::from(state.max_requests),
    );

    response.headers_mut().insert(
        "X-RateLimit-Remaining",
        HeaderValue::from(remaining),
    );

    Ok(response)
}