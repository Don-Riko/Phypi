import { describe, it, expect } from 'vitest';
import { normalizeNotation, insertImplicitMultiplication } from '../src/math-engine/notation';
import { MathEngine } from '../src/math-engine/MathEngine';

describe('Notation normalization', () => {
  it('should convert ** to ^', () => {
    expect(normalizeNotation('2**n').normalized).toBe('2^n');
    expect(normalizeNotation('x**2').normalized).toBe('x^2');
  });

  it('should convert unicode operators', () => {
    expect(normalizeNotation('2\u00D73').normalized).toBe('2*3'); // ×
    expect(normalizeNotation('6\u00F72').normalized).toBe('6/2'); // ÷
  });

  it('should convert superscript exponents', () => {
    expect(normalizeNotation('x\u00B2').normalized).toBe('x^2');
    expect(normalizeNotation('x\u00B3').normalized).toBe('x^3');
  });

  it('should insert implicit multiplication (number-variable)', () => {
    expect(insertImplicitMultiplication('3x')).toBe('3*x');
    expect(insertImplicitMultiplication('2y')).toBe('2*y');
  });

  it('should insert implicit multiplication (number-paren)', () => {
    expect(insertImplicitMultiplication('2(x+1)')).toBe('2*(x+1)');
  });

  it('should split repeated variables into products', () => {
    expect(insertImplicitMultiplication('xx')).toBe('x*x');
    expect(insertImplicitMultiplication('xxx')).toBe('x*x*x');
  });

  it('should handle full expressions with mixed notation', () => {
    expect(normalizeNotation('2**x+3xx').normalized).toBe('2^x+3*x*x');
  });

  it('should preserve function names', () => {
    expect(normalizeNotation('sin(x)').normalized).toBe('sin(x)');
    expect(normalizeNotation('sqrt(x)').normalized).toBe('sqrt(x)');
    expect(normalizeNotation('cos(2x)').normalized).toBe('cos(2*x)');
  });

  it('should report applied rules', () => {
    const result = normalizeNotation('2**n');
    expect(result.applied).toContain('double_star_power');
  });
});

describe('Notation + Engine integration', () => {
  const engine = new MathEngine();

  it('should evaluate ** as power', () => {
    expect(engine.evaluateAt('2**3', 0)).toBe(8);
    expect(engine.evaluateAt('x**2', 4)).toBe(16);
  });

  it('should evaluate implicit multiplication', () => {
    expect(engine.evaluateAt('3x', 5)).toBe(15);
    expect(engine.evaluateAt('2(x+1)', 4)).toBe(10);
  });

  it('should evaluate repeated variables as product', () => {
    expect(engine.evaluateAt('xx', 3)).toBe(9);
    expect(engine.evaluateAt('xxx', 2)).toBe(8);
  });

  it('should handle superscript', () => {
    expect(engine.evaluateAt('x\u00B2', 5)).toBe(25);
  });
});
