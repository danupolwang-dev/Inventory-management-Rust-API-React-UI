use std::net::SocketAddr;

use backend::{app, db};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    // โหลด Environment Variables
    dotenvy::dotenv().ok();

    // อ่าน Database URL
    let database_url = std::env::var("DATABASE_URL")?;

    // เชื่อมต่อ PostgreSQL
    let pool = db::create_pool(&database_url).await?;

    println!("Connected to Neon PostgreSQL!");

    // สร้าง Router หลัก (ดู src/app.rs)
    let app = app::build_app(pool);

    // กำหนด Port
    let address = SocketAddr::from(([127, 0, 0, 1], 3000));

    let listener = tokio::net::TcpListener::bind(address).await?;

    println!("Server running at http://127.0.0.1:3000");

    // เริ่ม Server
    axum::serve(listener, app).await?;

    Ok(())
}
