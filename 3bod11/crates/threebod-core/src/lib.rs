pub mod lexer;
pub mod token;

pub use lexer::{Lexer, LexerError};
pub use token::{Span, Token, TokenKind};

pub const VERSION: &str = "2.2.0";
pub const PROJECT_NAME: &str = "2.2 3bod Obfuscation";