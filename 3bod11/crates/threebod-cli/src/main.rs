use std::env;
use std::fs;
use std::process;

use threebod_core::Lexer;

fn main() {
    let args: Vec<String> = env::args().collect();

    if args.len() != 2 {
        eprintln!("Usage: 3bod1 <source.luau>");
        process::exit(1);
    }

    let path = &args[1];

    let source = match fs::read_to_string(path) {
        Ok(source) => source,
        Err(error) => {
            eprintln!("Failed to read '{}': {}", path, error);
            process::exit(1);
        }
    };

    match Lexer::new(&source).tokenize() {
        Ok(tokens) => {
            println!("2.2 3bod Obfuscation");
            println!("File: {}", path);
            println!("Tokens:");

            for token in tokens {
                println!(
                    "{:<12} {:<20} {}..{}",
                    token.kind,
                    format!("{:?}", token.lexeme),
                    token.span.start,
                    token.span.end
                );
            }
        }

        Err(error) => {
            eprintln!("Lexer error: {}", error);
            process::exit(1);
        }
    }
}