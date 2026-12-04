pub mod lexer;
pub mod token;

pub use lexer::{Lexer, LexerError};
pub use token::{Span, Token, TokenKind};

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn lexes_identifier() {
        let mut lexer = Lexer::new("hello");
        let tokens = lexer.tokenize().unwrap();

        assert_eq!(tokens[0].kind, TokenKind::Identifier);
        assert_eq!(tokens[0].lexeme, "hello");
    }

    #[test]
    fn lexes_number() {
        let mut lexer = Lexer::new("123");
        let tokens = lexer.tokenize().unwrap();

        assert_eq!(tokens[0].kind, TokenKind::Number);
        assert_eq!(tokens[0].lexeme, "123");
    }

    #[test]
    fn lexes_string() {
        let mut lexer = Lexer::new("\"hello\"");
        let tokens = lexer.tokenize().unwrap();

        assert_eq!(tokens[0].kind, TokenKind::String);
        assert_eq!(tokens[0].lexeme, "\"hello\"");
    }

    #[test]
    fn adds_eof_token() {
        let mut lexer = Lexer::new("hello");
        let tokens = lexer.tokenize().unwrap();

        assert_eq!(tokens.last().unwrap().kind, TokenKind::Eof);
    }

    #[test]
    fn rejects_unterminated_string() {
        let mut lexer = Lexer::new("\"hello");

        assert!(lexer.tokenize().is_err());
    }
}