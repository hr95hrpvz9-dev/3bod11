# 2.2 3bod Obfuscation

## Architecture

The project is divided into independent modules.

### threebod-core

The core library contains:

- Lexer
- Token definitions
- AST parser (planned)
- Semantic analysis (planned)
- Luau compiler (planned)
- Bytecode generator (planned)
- Virtual machine (planned)
- Protection pipeline (planned)

### threebod-cli

The command-line interface provides:

- Source file loading
- Lexical analysis
- Token inspection
- Future compilation commands

## Processing Pipeline

Luau Source
    |
    v
Lexer
    |
    v
Parser
    |
    v
AST
    |
    v
Semantic Analysis
    |
    v
Bytecode Compiler
    |
    v
Custom Virtual Machine

## Development Principle

Each module must have independent tests.

No component is considered complete until its implementation
and corresponding tests are verified.