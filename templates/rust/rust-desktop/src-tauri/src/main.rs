fn main() {
    if let Ok(msg) = rust_desktop::commands::greet_workspace_command("Zealakit") {
        println!("{msg}");
    }
}
