use crate::token::{Span, Token, TokenKind};
use thiserror::Error;

#[derive(Debug, Error, PartialEq, Eq)]
pub enum LexerError {
    #[error("Unterminated string at byte {0}")]
    UnterminatedString(usize),

    #[error("Unexpected character at byte {0}")]
    UnexpectedCharacter(usize),
}

pub struct Lexer<'a> {
    source: &'a str,
    position: usize,
}

impl<'a> Lexer<'a> {
    pub fn new(source: &'a str) -> Self {
        Self {
            source,
            position: 0,
        }
    }

    fn peek(&self) -> Option<char> {
        self.source[self.position..].chars().next()
    }

    fn peek_next(&self) -> Option<char> {
        let mut chars = self.source[self.position..].chars();
        chars.next()?;
        chars.next()
    }

    fn advance(&mut self) -> Option<char> {
        let ch = self.peek()?;
        self.position += ch.len_utf8();
        Some(ch)
    }

    fn make_token(
        &self,
        kind: TokenKind,
        start: usize,
    ) -> Token {
        Token::new(
            kind,
            &self.source[start..self.position],
            Span::new(start, self.position),
        )
    }

    fn skip_whitespace(&mut self) {
        while matches!(self.peek(), Some(c) if c.is_whitespace()) {
            self.advance();
        }
    }

    fn is_identifier_start(ch: char) -> bool {
        ch == '_' || ch.is_ascii_alphabetic()
    }

    fn is_identifier_continue(ch: char) -> bool {
        ch == '_' || ch.is_ascii_alphanumeric()
    }

    fn is_keyword(text: &str) -> bool {
        matches!(
            text,
            "and" | "break" | "do" | "else" | "elseif"
                | "end" | "false" | "for" | "function"
                | "if" | "in" | "local" | "nil" | "not"
                | "or" | "repeat" | "return" | "then"
                | "true" | "until" | "while"
                | "continue" | "export" | "type"
        )
    }

    fn scan_identifier(&mut self) -> Token {
        let start = self.position;

        self.advance();

        while matches!(self.peek(), Some(c) if Self::is_identifier_continue(c)) {
            self.advance();
        }

        let text = &self.source[start..self.position];

        let kind = if Self::is_keyword(text) {
            TokenKind::Keyword
        } else {
            TokenKind::Identifier
        };

        self.make_token(kind, start)
    }

    fn scan_number(&mut self) -> Token {
        let start = self.position;

        while matches!(
            self.peek(),
            Some(c) if c.is_ascii_alphanumeric() || c == '_' || c == '.'
        ) {
            self.advance();
        }

        self.make_token(TokenKind::Number, start)
    }

    fn scan_string(&mut self) -> Result<Token, LexerError> {
        let start = self.position;
        let quote = self.advance().unwrap();

        while let Some(ch) = self.peek() {
            if ch == '\\' {
                self.advance();
                self.advance();
                continue;
            }

            if ch == quote {
                self.advance();
                return Ok(self.make_token(TokenKind::String, start));
            }

            self.advance();
        }

        Err(LexerError::UnterminatedString(start))
    }

    fn scan_comment(&mut self) -> Token {
        let start = self.position;

        self.advance();
        self.advance();

        while let Some(ch) = self.peek() {
            if ch == '\n' {
                break;
            }
            self.advance();
        }

        self.make_token(TokenKind::Comment, start)
    }

    fn scan_symbol(&mut self) -> Token {
        const SYMBOLS: &[&str] = &[
            "...", "..=", "//=", "==", "~=", "<=", ">=",
            "+=", "-=", "*=", "/=", "%=", "^=", "..",
            "//", "::", "->",
        ];

        let start = self.position;
        let remaining = &self.source[self.position..];

        if let Some(symbol) = SYMBOLS
            .iter()
            .find(|symbol| remaining.starts_with(**symbol))
        {
            self.position += symbol.len();
            return self.make_token(TokenKind::Symbol, start);
        }

        self.advance();
        self.make_token(TokenKind::Symbol, start)
    }

    pub fn tokenize(mut self) -> Result<Vec<Token>, LexerError> {
        let mut tokens = Vec::new();

        loop {
            self.skip_whitespace();

            let start = self.position;

            let token = match self.peek() {
                None => {
                    tokens.push(Token::new(
                        TokenKind::Eof,
                        "",
                        Span::new(self.position, self.position),
                    ));
                    break;
                }

                Some(c) if Self::is_identifier_start(c) => {
                    self.scan_identifier()
                }

                Some(c) if c.is_ascii_digit() => {
                    self.scan_number()
                }

                Some('"') | Some('\'') => self.scan_string()?,

                Some('-') if self.peek_next() == Some('-') => {
                    self.scan_comment()
                }

                Some(c) if "+-*/%^#=<>~(){}[];:,.".contains(c) => {
                    self.scan_symbol()
                }

                Some(_) => {
                    return Err(LexerError::UnexpectedCharacter(start));
                }
            };

            tokens.push(token);
        }

        Ok(tokens)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn tokenizes_basic_luau() {
        let source = "local answer = 42";
        let tokens = Lexer::new(source).tokenize().unwrap();

        assert_eq!(tokens[0].kind, TokenKind::Keyword);
        assert_eq!(tokens[0].lexeme, "local");

        assert_eq!(tokens[1].kind, TokenKind::Identifier);
        assert_eq!(tokens[1].lexeme, "answer");

        assert_eq!(tokens[2].lexeme, "=");
        assert_eq!(tokens[3].lexeme, "42");
        assert_eq!(tokens[4].kind, TokenKind::Eof);
    }

    #[test]
    fn tracks_utf8_byte_spans() {
        let source = "local x = 1";
        let tokens = Lexer::new(source).tokenize().unwrap();

        assert_eq!(tokens[0].span, Span::new(0, 5));
        assert_eq!(tokens[1].span, Span::new(6, 7));
    }

    #[test]
    fn tokenizes_comments() {
        let source = "-- hello\nlocal x = 1";
        let tokens = Lexer::new(source).tokenize().unwrap();

        assert_eq!(tokens[0].kind, TokenKind::Comment);
        assert_eq!(tokens[0].lexeme, "-- hello");
    }

    #[test]
    fn detects_unterminated_strings() {
        let result = Lexer::new("\"unfinished").tokenize();

        assert_eq!(
            result,
            Err(LexerError::UnterminatedString(0))
        );
    }
}