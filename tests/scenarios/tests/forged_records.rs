//! What validators refuse counts for nobody, whatever it is about (ADR 0194). A node with a changed
//! app writes records its own check would have stopped; every other node refuses them, and must read
//! as if they weren't there. `forged_votes` does the same for decisions (ADR 0191).

mod common;

#[path = "forged/chat.rs"]
mod chat;
#[path = "forged/directory.rs"]
mod directory;
#[path = "forged/honest.rs"]
mod honest;
#[path = "forged/phone.rs"]
mod phone;
#[path = "forged/project.rs"]
mod project;
