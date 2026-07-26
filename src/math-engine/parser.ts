import { Lexer } from './lexer';
import {
  Token,
  TokenType,
  ASTNode,
  NodeType,
} from './types';

/**
 * Parser - Converts a token stream into an Abstract Syntax Tree (AST).
 *
 * Grammar (precedence low to high):
 *   expression   = assignment | additive
 *   assignment   = variable '=' additive
 *   additive     = multiplicative (('+' | '-') multiplicative)*
 *   multiplicative = power (('*' | '/') power)*
 *   power        = unary ('^' unary)*
 *   unary        = ('+' | '-') unary | primary
 *   primary      = NUMBER | VARIABLE | function_call | '(' expression ')'
 *   function_call = FUNCTION '(' expression (',' expression)* ')'
 *
 * Security: The parser only produces mathematical AST nodes.
 * No code execution, no side effects.
 */
export class Parser {
  private tokens: Token[] = [];
  private position: number = 0;

  /**
   * Parse an expression string into an AST.
   * @throws Error on syntax errors.
   */
  parse(input: string): ASTNode {
    const lexer = new Lexer(input);
    this.tokens = lexer.tokenize();
    this.position = 0;

    const ast = this.parseExpression();

    // Ensure all tokens were consumed
    if (this.current().type !== TokenType.EOF) {
      throw new Error(`Unexpected token '${this.current().value}' at position ${this.current().position}`);
    }

    return ast;
  }

  private parseExpression(): ASTNode {
    return this.parseAssignment();
  }

  private parseAssignment(): ASTNode {
    // Look ahead: if pattern is VARIABLE = expression, treat as assignment
    if (
      this.current().type === TokenType.Variable &&
      this.peek().type === TokenType.Equals
    ) {
      const variable = this.current().value;
      this.advance(); // consume variable
      this.advance(); // consume '='
      const expression = this.parseAdditive();
      return { type: NodeType.Assignment, variable, expression };
    }

    return this.parseAdditive();
  }

  private parseAdditive(): ASTNode {
    let left = this.parseMultiplicative();

    while (
      this.current().type === TokenType.Plus ||
      this.current().type === TokenType.Minus
    ) {
      const op = this.current().value as '+' | '-';
      this.advance();
      const right = this.parseMultiplicative();
      left = { type: NodeType.BinaryOp, operator: op, left, right };
    }

    return left;
  }

  private parseMultiplicative(): ASTNode {
    let left = this.parsePower();

    while (
      this.current().type === TokenType.Multiply ||
      this.current().type === TokenType.Divide
    ) {
      const op = this.current().value as '*' | '/';
      this.advance();
      const right = this.parsePower();
      left = { type: NodeType.BinaryOp, operator: op, left, right };
    }

    return left;
  }

  private parsePower(): ASTNode {
    let base = this.parseUnary();

    // Right-associative: x^y^z = x^(y^z)
    if (this.current().type === TokenType.Power) {
      this.advance();
      const exponent = this.parsePower(); // Recurse for right-associativity
      base = { type: NodeType.BinaryOp, operator: '^', left: base, right: exponent };
    }

    return base;
  }

  private parseUnary(): ASTNode {
    if (
      this.current().type === TokenType.Minus ||
      this.current().type === TokenType.Plus
    ) {
      const op = this.current().value as '+' | '-';
      this.advance();
      const operand = this.parseUnary();
      return { type: NodeType.UnaryOp, operator: op, operand };
    }

    return this.parsePrimary();
  }

  private parsePrimary(): ASTNode {
    const token = this.current();

    // Number literal
    if (token.type === TokenType.Number) {
      this.advance();
      return { type: NodeType.Number, value: parseFloat(token.value) };
    }

    // Function call
    if (token.type === TokenType.Function) {
      return this.parseFunctionCall();
    }

    // Variable
    if (token.type === TokenType.Variable) {
      this.advance();
      return { type: NodeType.Variable, name: token.value };
    }

    // Parenthesized expression
    if (token.type === TokenType.LeftParen) {
      this.advance(); // consume '('
      const expr = this.parseExpression();
      this.expect(TokenType.RightParen, "Expected closing ')'");
      return expr;
    }

    throw new Error(`Unexpected token '${token.value}' at position ${token.position}`);
  }

  private parseFunctionCall(): ASTNode {
    const name = this.current().value;
    this.advance(); // consume function name
    this.expect(TokenType.LeftParen, "Expected '(' after function name");

    const args: ASTNode[] = [];

    // Parse arguments
    if (this.current().type !== TokenType.RightParen) {
      args.push(this.parseExpression());
      while (this.current().type === TokenType.Comma) {
        this.advance(); // consume ','
        args.push(this.parseExpression());
      }
    }

    this.expect(TokenType.RightParen, "Expected ')' after function arguments");
    return { type: NodeType.FunctionCall, name, args };
  }

  private current(): Token {
    return this.tokens[this.position] ?? { type: TokenType.EOF, value: '', position: -1 };
  }

  private peek(): Token {
    return this.tokens[this.position + 1] ?? { type: TokenType.EOF, value: '', position: -1 };
  }

  private advance(): void {
    this.position++;
  }

  private expect(type: TokenType, message: string): void {
    if (this.current().type !== type) {
      throw new Error(`${message} at position ${this.current().position}`);
    }
    this.advance();
  }
}
