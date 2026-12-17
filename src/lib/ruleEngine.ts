/**
 * Safe Clinical Rule Evaluator (Motor AST v2)
 * Avaliador seguro de regras clínicas sem uso de eval() ou new Function()
 * Elimina 100% o risco de Remote Code Execution (RCE) na engine de triagem.
 *
 * Conforme especificado na Fase 3 do plano de implementação v2:
 * "Novas funções são adicionadas como novos substituidores, executados ANTES
 * da validação de caracteres. A validação de caracteres NUNCA é afrouxada."
 */

export class RuleEngineError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.name = 'RuleEngineError';
    this.code = code;
  }
}

export type ResolverCtx = {
  responses: Record<string, string | string[] | null | undefined>;
  profile?: string;
  faixaEtaria?: string | null;
  ordinals?: Record<string, number>;
};

function asArray(val: string | string[] | null | undefined): string[] {
  if (val === null || val === undefined || val === '') return [];
  if (Array.isArray(val)) return val.filter(v => v !== '' && v !== null && v !== undefined);
  return [val];
}

function parseLiteralList(raw: string): string[] {
  return raw
    .split(',')
    .map(s => s.trim().replace(/^["']|["']$/g, ''))
    .filter(Boolean);
}

function compareNum(a: number, op: string, b: number): boolean {
  switch (op) {
    case '>=': return a >= b;
    case '<=': return a <= b;
    case '>':  return a > b;
    case '<':  return a < b;
    case '==': return a === b;
    default:   return false;
  }
}

/**
 * Cada entrada: regex de captura estrito + função de resolução determinística para boolean.
 * Padrões com nomes de campo em caixa alta e valores padronizados.
 */
const RESOLVERS: Array<{ re: RegExp; fn: (m: RegExpExecArray, c: ResolverCtx) => boolean }> = [
  {
    // hasVal("CAMPO", "VALOR") ou aspas simples pareadas
    re: /hasVal\(\s*(['"])([A-Z0-9_]{1,64})\1\s*,\s*(['"])([a-z0-9_]{1,64})\3\s*\)/g,
    fn: (m, c) => asArray(c.responses[m[2]]).includes(m[4]),
  },
  {
    // hasAnyVal("CAMPO", ["A", "B"])
    re: /hasAnyVal\(\s*(['"])([A-Z0-9_]{1,64})\1\s*,\s*\[((?:(["'])[a-z0-9_]{1,64}\4\s*,?\s*)+)\]\s*\)/g,
    fn: (m, c) => {
      const vals = parseLiteralList(m[3]);
      const got = asArray(c.responses[m[2]]);
      return vals.some(v => got.includes(v));
    },
  },
  {
    // hasAllVal("CAMPO", ["A", "B"])
    re: /hasAllVal\(\s*(['"])([A-Z0-9_]{1,64})\1\s*,\s*\[((?:(["'])[a-z0-9_]{1,64}\4\s*,?\s*)+)\]\s*\)/g,
    fn: (m, c) => {
      const vals = parseLiteralList(m[3]);
      const got = asArray(c.responses[m[2]]);
      return vals.every(v => got.includes(v));
    },
  },
  {
    // isUnknown("CAMPO") -> somente se a chave foi perguntada/respondida com null ou 'nao_sei'
    re: /isUnknown\(\s*(['"])([A-Z0-9_]{1,64})\1\s*\)/g,
    fn: (m, c) => {
      const hasKey = Object.prototype.hasOwnProperty.call(c.responses, m[2]);
      const v = c.responses[m[2]];
      if (!hasKey || v === undefined) return false;
      if (v === null) return true;
      return asArray(v).includes('nao_sei');
    },
  },
  {
    // isAnswered("CAMPO")
    re: /isAnswered\(\s*(['"])([A-Z0-9_]{1,64})\1\s*\)/g,
    fn: (m, c) => asArray(c.responses[m[2]]).length > 0,
  },
  {
    // countVal("CAMPO", ">=", 2)
    re: /countVal\(\s*(['"])([A-Z0-9_]{1,64})\1\s*,\s*(['"])(>=|<=|>|<|==)\3\s*,\s*(\d{1,2})\s*\)/g,
    fn: (m, c) => compareNum(asArray(c.responses[m[2]]).length, m[4], Number(m[5])),
  },
  {
    // inProfile("SUSPEITO" | "CONTATO" | "PESSOA_ACOMETIDA")
    re: /inProfile\(\s*(['"])(SUSPEITO|CONTATO|PESSOA_ACOMETIDA)\1\s*\)/g,
    fn: (m, c) => c.profile === m[2],
  },
  {
    // inAge("menor_15" | "15_59" | "60_mais")
    re: /inAge\(\s*(['"])(menor_15|15_59|60_mais)\1\s*\)/g,
    fn: (m, c) => c.faixaEtaria === m[2],
  },
  {
    // ordinalAtLeast("CAMPO", 2)
    re: /ordinalAtLeast\(\s*(['"])([A-Z0-9_]{1,64})\1\s*,\s*([0-3])\s*\)/g,
    fn: (m, c) => ((c.ordinals && c.ordinals[m[2]]) ?? 0) >= Number(m[3]),
  },
];

/** Alfabeto estrito permitido após substituições: apenas booleanos e operadores lógicos */
const ALFABETO_SEGURO = /^[\s()!&|truefals]*$/;
const ESTRUTURA_TOKENS_VALIDOS = /^(?:\s*(?:true|false|&&|\|\||!|\(|\))\s*)+$/;

/**
 * Parser recursivo descendente de expressões booleanas puras
 */
function parseBooleanExpression(expr: string): boolean {
  const tokens = expr.match(/(true|false|&&|\|\||!|\(|\))/g) || [];
  let index = 0;

  function peek(): string | null {
    return index < tokens.length ? tokens[index] : null;
  }

  function consume(expected?: string): string {
    const token = tokens[index++];
    if (expected && token !== expected) {
      throw new RuleEngineError('PARSER_ERROR', `Esperado '${expected}' mas recebido '${token}'`);
    }
    return token;
  }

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
    throw new RuleEngineError('PARSER_ERROR', `Token inesperado na gramática booleana: ${token}`);
  }

  const result = parseExpr();
  if (index < tokens.length) {
    throw new RuleEngineError('PARSER_ERROR', `Tokens residuais não processados: ${tokens.slice(index).join(' ')}`);
  }
  return result;
}

/**
 * Avalia com segurança total a condição clínica, substituindo helpers por true/false
 * e validando estritamente os caracteres restantes contra RCE.
 */
export function evaluateCondition(expr: string, ctx: ResolverCtx): boolean {
  if (typeof expr !== 'string' || expr.trim().length === 0 || expr.length > 1000) {
    throw new RuleEngineError('EXPR_INVALIDA', 'Expressão ausente ou longa demais (> 1000 caracteres)');
  }

  let s = expr;
  for (const { re, fn } of RESOLVERS) {
    // Reseta o estado do regex global
    re.lastIndex = 0;
    s = s.replace(re, (...args) => {
      const matchArray = args as unknown as RegExpExecArray;
      return fn(matchArray, ctx) ? 'true' : 'false';
    });
  }

  // ⛔ BARREIRA DE SEGURANÇA. Se sobrou qualquer caractere fora do alfabeto seguro ou token malformado, aborta imediatamente
  if (!ALFABETO_SEGURO.test(s) || !ESTRUTURA_TOKENS_VALIDOS.test(s)) {
    throw new RuleEngineError('EXPR_NAO_SANITIZADA', `Caractere ou função não autorizada após substituição: ${expr}`);
  }

  return parseBooleanExpression(s);
}

/**
 * Wrapper de compatibilidade regressiva para o motor v1
 */
export function evaluateSafeCondition(
  condition: string,
  responses: Record<string, string | string[] | null | undefined>
): boolean {
  try {
    return evaluateCondition(condition, {
      responses,
      profile: '',
      faixaEtaria: null,
      ordinals: {},
    });
  } catch (err) {
    console.error('[Security RuleEngine] Erro ao avaliar regra de forma segura:', err);
    return false;
  }
}
