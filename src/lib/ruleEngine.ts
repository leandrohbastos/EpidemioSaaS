/**
 * Safe Clinical Rule Evaluator
 * Avaliador seguro de regras clínicas sem uso de eval() ou new Function()
 * Elimina 100% o risco de Remote Code Execution (RCE) na engine de triagem.
 */

type ResponsesMap = Record<string, string | string[]>;

/**
 * Avaliador de expressões booleanas puras (true, false, &&, ||, !, parênteses)
 */
function evaluatePureBoolean(expr: string): boolean {
  // Tokeniza a expressão sanitizada
  const tokens = expr.match(/(true|false|&&|\|\||!|\(|\))/g) || [];
  let index = 0;

  function peek(): string | null {
    return index < tokens.length ? tokens[index] : null;
  }

  function consume(expected?: string): string {
    const token = tokens[index++];
    if (expected && token !== expected) {
      throw new Error(`Esperado '${expected}' mas recebido '${token}'`);
    }
    return token;
  }

  // Grammar:
  // Expr   := OrExpr
  // OrExpr := AndExpr ('||' AndExpr)*
  // AndExpr:= NotExpr ('&&' NotExpr)*
  // NotExpr:= '!' NotExpr | Primary
  // Primary:= 'true' | 'false' | '(' Expr ')'

  function parseExpr(): boolean {
    return parseOr();
  }

  function parseOr(): boolean {
    let result = parseAnd();
    while (peek() === '||') {
      consume('||');
      const right = parseAnd();
      result = result || right;
    }
    return result;
  }

  function parseAnd(): boolean {
    let result = parseNot();
    while (peek() === '&&') {
      consume('&&');
      const right = parseNot();
      result = result && right;
    }
    return result;
  }

  function parseNot(): boolean {
    if (peek() === '!') {
      consume('!');
      return !parseNot();
    }
    return parsePrimary();
  }

  function parsePrimary(): boolean {
    const token = peek();
    if (token === 'true') {
      consume('true');
      return true;
    }
    if (token === 'false') {
      consume('false');
      return false;
    }
    if (token === '(') {
      consume('(');
      const result = parseExpr();
      consume(')');
      return result;
    }
    throw new Error(`Token inesperado: ${token}`);
  }

  const result = parseExpr();
  if (index < tokens.length) {
    throw new Error(`Tokens residuais não processados: ${tokens.slice(index).join(' ')}`);
  }
  return result;
}

/**
 * Avalia com total segurança a condição de uma regra de triagem clínica
 */
export function evaluateSafeCondition(condition: string, responses: ResponsesMap): boolean {
  if (!condition || typeof condition !== 'string') return false;

  const hasVal = (fid: string, checkVal: string): boolean => {
    const v = responses[fid];
    if (Array.isArray(v)) return v.includes(checkVal);
    return v === checkVal;
  };

  const hasAnyVal = (fid: string, checkVals: string[]): boolean => {
    const v = responses[fid];
    if (Array.isArray(v)) return v.some(x => checkVals.includes(x));
    return checkVals.includes(v || '');
  };

  try {
    let processed = condition;

    // 1. Substitui chamadas hasVal("FIELD", "VAL") pelo valor booleano
    processed = processed.replace(
      /hasVal\(\s*["']([^"']+)["']\s*,\s*["']([^"']+)["']\s*\)/g,
      (_, field, val) => (hasVal(field, val) ? 'true' : 'false')
    );

    // 2. Substitui chamadas hasAnyVal("FIELD", ["A", "B"]) pelo valor booleano
    processed = processed.replace(
      /hasAnyVal\(\s*["']([^"']+)["']\s*,\s*\[([^\]]*)\]\s*\)/g,
      (_, field, arrayContent) => {
        const items = arrayContent
          .split(',')
          .map((s: string) => s.trim().replace(/^["']|["']$/g, ''))
          .filter(Boolean);
        return hasAnyVal(field, items) ? 'true' : 'false';
      }
    );

    // 3. Validação de segurança: apenas tokens booleanos são permitidos
    const stripped = processed.replace(/\b(true|false)\b/g, '').replace(/[\s&|!()]/g, '');
    if (stripped.length > 0) {
      console.warn('[Security RuleEngine] Condição contém caracteres ou funções não autorizadas:', condition);
      return false;
    }

    // 4. Avalia a expressão booleana pura usando o parser AST seguro
    return evaluatePureBoolean(processed);
  } catch (err) {
    console.error('[Security RuleEngine] Erro ao avaliar regra de forma segura:', err);
    return false;
  }
}
