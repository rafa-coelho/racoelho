// Confere a conta do comparador CLT x PJ: npm run test:clt-pj
import assert from 'node:assert/strict';
import { breakEven, clt, inss, irrf, pj, plrTax, simplesRate, type PjInput } from '../src/lib/clt-pj';

const close = (actual: number, expected: number, what: string, margin = 0.02) =>
  assert.ok(Math.abs(actual - expected) <= margin, `${what}: esperado ${expected}, veio ${actual.toFixed(2)}`);

// INSS progressivo e teto
close(inss(1621), 121.58, 'INSS no salário mínimo', 0.01);
close(inss(3000), 248.6, 'INSS de 3.000', 0.01);
close(inss(20000), 988.09, 'INSS no teto', 0.01);

// IRRF: isento até 5.000, redução parcial até 7.350, tabela cheia depois
close(irrf(5000, inss(5000)), 0, 'IRRF de 5.000');
close(irrf(10000, inss(10000)), (10000 - 988.09) * 0.275 - 908.73, 'IRRF de 10.000', 0.02);
const at6000 = (6000 - inss(6000)) * 0.275 - 908.73 - (978.62 - 0.133145 * 6000);
close(irrf(6000, inss(6000)), at6000, 'IRRF de 6.000', 0.02);
assert.ok(irrf(7350, inss(7350)) > irrf(7000, inss(7000)), 'IRRF cresce com o salário');

close(plrTax(8000), 0, 'PLR isenta');
close(plrTax(20000), 20000 * 0.275 - 3166.8, 'PLR na faixa de 27,5%');

// Simples
close(simplesRate(180_000, 'III', false), 0.06, 'Anexo III faixa 1', 1e-9);
close(simplesRate(180_000, 'V', false), 0.155, 'Anexo V faixa 1', 1e-9);
close(simplesRate(360_000, 'III', false), 0.086, 'Anexo III faixa 2', 1e-9);
// Exportação na faixa 1 do III: sobra IRPJ + CSLL + CPP = 50,9% de 6%
close(simplesRate(180_000, 'III', true), 0.06 * 0.509, 'Anexo III exportação', 1e-9);

// CLT
const base = { salary: 5000, dependents: 0, meal: 0, health: 0, others: 0, discounts: 0, plr: 0, includeFgts: true };
const result = clt(base);
close(result.gross, 5000 * (11 + 4 / 3 + 1), 'bruto anual com férias e 13º');
close(result.fgts, result.gross * 0.08, 'FGTS');
close(clt({ ...base, includeFgts: false }).total, result.total - result.fgts, 'sem FGTS');
close(clt({ ...base, meal: 500 }).total, result.total + 6000, 'benefício soma 12 vezes');

// PJ
const contract: PjInput = { monthly: 15000, months: 11, dependents: 0, accountant: 300, expenses: 100, abroad: false };
const company = pj(contract);
assert.equal(company.annex, 'III', 'dev a 15 mil compensa no Anexo III');
close(company.proLabore, (165_000 * 0.28) / 12, 'pró-labore de 28%');
close(company.total, company.revenue - company.simples - company.inss - company.irrf - company.costs, 'soma do PJ');
assert.ok(pj({ ...contract, abroad: true }).total > company.total, 'exportação paga menos');
assert.equal(pj({ ...contract, monthly: 100_000 }).dividendTax > 0, true, 'dividendo alto é tributado');

// Empate
const target = clt({ ...base, salary: 10000 }).total;
const monthly = breakEven(target, contract);
close(pj({ ...contract, monthly }).total, target, 'faturamento de empate', 1);

console.log('CLT x PJ: tudo certo');
console.log({ salario10k: Math.round(target), empataCom: Math.round(monthly) });
