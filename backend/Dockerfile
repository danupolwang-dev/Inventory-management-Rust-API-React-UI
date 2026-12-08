# ---- Build stage ----
FROM rust:1-slim-bookworm AS builder

WORKDIR /app

# Cache dependencies: copy manifests first, build a dummy target, then the real code.
COPY Cargo.toml Cargo.lock ./
RUN mkdir src && echo "fn main() {}" > src/main.rs && echo "" > src/lib.rs \
    && cargo build --release \
    && rm -rf src

COPY src ./src
COPY tests ./tests

RUN touch src/main.rs src/lib.rs && cargo build --release --bin backend -j 2

# ---- Runtime stage ----
FROM debian:bookworm-slim

RUN apt-get update \
    && apt-get install -y --no-install-recommends ca-certificates \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY --from=builder /app/target/release/backend /usr/local/bin/backend

ENV RUST_LOG=info

EXPOSE 3000

CMD ["backend"]
