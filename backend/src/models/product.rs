use serde::{Deserialize, Serialize};
use validator::{Validate, ValidationError};

#[derive(Debug, Serialize, sqlx::FromRow)]
pub struct Product {
    pub id: i64,
    pub name: String,
    pub description: Option<String>,
    pub price: String,
    pub stock: i32,
    pub category_id: Option<i64>,
}

fn validate_name(value: &str) -> Result<(), ValidationError> {
    if value.trim().is_empty() {
        return Err(ValidationError::new("name_required"));
    }
    Ok(())
}

fn validate_price(value: &str) -> Result<(), ValidationError> {
    match value.parse::<f64>() {
        Ok(price) if price.is_finite() && price >= 0.0 => Ok(()),
        _ => Err(ValidationError::new("invalid_price")),
    }
}

#[derive(Debug, Deserialize, Validate)]
pub struct CreateProduct {
    #[validate(length(min = 1, max = 255), custom(function = "validate_name"))]
    pub name: String,

    pub description: Option<String>,

    #[validate(custom(function = "validate_price"))]
    pub price: String,

    #[validate(range(min = 0))]
    pub stock: i32,

    pub category_id: Option<i64>,
}

#[derive(Debug, Deserialize, Validate)]
pub struct UpdateProduct {
    #[validate(length(min = 1, max = 255), custom(function = "validate_name"))]
    pub name: String,

    pub description: Option<String>,

    #[validate(custom(function = "validate_price"))]
    pub price: String,

    pub category_id: Option<i64>,
}