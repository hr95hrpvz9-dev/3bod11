use crate::token::{Token, TokenKind};

#[derive(Debug, Clone, PartialEq, Eq)]
pub struct LexerError {
    pub message: String,
    pub position: usize,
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

    pub fn tokenize(&mut self) -> Result<Vec<Token>, LexerError> {
        let mut tokens = Vec::new();

        while let Some(character) = self.peek() {
            if character.is_whitespace() {
                self.advance();
                continue;
            }

            let start = self.position;

            if character.is_ascii_alphabetic() || character == '_' {
                let lexeme = self.read_identifier();

                tokens.push(Token::new(
                    TokenKind::Identifier,
                    lexeme,
                    start,
                    self.position,
                ));

                continue;
            }

            if character.is_ascii_digit() {
                let lexeme = self.read_number()?;

                tokens.push(Token::new(
                    TokenKind::Number,
                    lexeme,
                    start,
                    self.position,
                ));

                continue;
            }

            if character == '"' || character == '\'' {
                let lexeme = self.read_string(character)?;

                tokens.push(Token::new(
                    TokenKind::String,
                    lexeme,
                    start,
                    self.position,
                ));

                continue;
            }

            let lexeme = character.to_string();
            self.advance();

            tokens.push(Token::new(
                TokenKind::Symbol,
                lexeme,
                start,
                self.position,
            ));
        }

        tokens.push(Token::new(
            TokenKind::Eof,
            String::new(),
            self.position,
            self.position,
        ));

        Ok(tokens)
    }

    fn peek(&self) -> Option<char> {
        self.source[self.position..].chars().next()
    }

    fn advance(&mut self) -> Option<char> {
        let character = self.peek()?;
        self.position += character.len_utf8();
        Some(character)
    }

    fn read_identifier(&mut self) -> String {
        let start = self.position;

        while let Some(character) = self.peek() {
            if character.is_ascii_alphanumeric() || character == '_' {
                self.advance();
            } else {
                break;
            }
        }

        self.source[start..self.position].to_string()
    }

    fn read_number(&mut self) -> Result<String, LexerError> {
        let start = self.position;

        while let Some(character) = self.peek() {
            if character.is_ascii_digit() || character == '.' {
                self.advance();
            } else {
                break;
            }
        }

        Ok(self.source[start..self.position].to_string())
    }

    fn read_string(&mut self, quote: char) -> Result<String, LexerError> {
        let start = self.position;
        self.advance();

        while let Some(character) = self.peek() {
            if character == quote {
                self.advance();
                return Ok(self.source[start..self.position].to_string());
            }

            if character == '\\' {
                self.advance();
                self.advance();
                continue;
            }

            self.advance();
        }

        Err(LexerError {
            message: "Unterminated string".to_string(),
            position: start,
        })
    }
}