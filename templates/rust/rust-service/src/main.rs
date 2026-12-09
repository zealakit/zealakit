mod error;
mod repositories;
mod routes;
mod services;

use repositories::MemoryHealthRepository;
use routes::handle_health;

fn main() {
    let repo = MemoryHealthRepository;
    match handle_health(&repo) {
        Ok(body) => println!("{body}"),
        Err(err) => {
            eprintln!("service error: {err:?}");
            std::process::exit(1);
        }
    }
}

#[cfg(test)]
mod tests {
    use crate::repositories::MemoryHealthRepository;
    use crate::routes::handle_health;

    #[test]
    fn health_route_returns_ok_json() {
        let repo = MemoryHealthRepository;
        assert_eq!(handle_health(&repo).unwrap(), "{\"status\":\"ok\"}");
    }
}
