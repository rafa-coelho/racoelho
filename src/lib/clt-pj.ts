// Conta do comparador CLT x PJ. Valores de 2026; revisar todo janeiro.
// IRRF, redução e PLR: gov.br/receitafederal (tabelas 2026, Lei 15.270/2025).
// INSS: Portaria Interministerial MPS/MF 13/2026. Simples: LC 123/2006, anexos III e V.

export const RULES_YEAR = 2026;
export const MINIMUM_WAGE = 1621;
export const INSS_CEILING = 8475.55;
const DEPENDENT = 189.59;
const SIMPLIFIED_DISCOUNT = 607.2;
const FACTOR_R = 0.28;
const SIMPLES_LIMIT = 3_600_000;

type Band = [upTo: number, rate: number, deduct: number];

const INSS_BANDS: [upTo: number, rate: number][] = [
  [1621, 0.075],
  [2902.84, 0.09],
  [4354.27, 0.12],
  [INSS_CEILING, 0.14],
];

const IRRF_BANDS: Band[] = [
  [2428.8, 0, 0],
  [2826.65, 0.075, 182.16],
  [3751.05, 0.15, 394.16],
  [4664.68, 0.225, 675.49],
  [Infinity, 0.275, 908.73],
];

const PLR_BANDS: Band[] = [
  [8214.4, 0, 0],
  [9922.28, 0.075, 616.08],
  [13167, 0.15, 1360.25],
  [16380.38, 0.225, 2347.78],
  [Infinity, 0.275, 3166.8],
];

interface SimplesBand {
  upTo: number;
  rate: number;
  deduct: number;
  cofins: number;
  pis: number;
  iss: number;
}

const ANNEX_III: SimplesBand[] = [
  { upTo: 180_000, rate: 0.06, deduct: 0, cofins: 0.1282, pis: 0.0278, iss: 0.335 },
  { upTo: 360_000, rate: 0.112, deduct: 9_360, cofins: 0.1405, pis: 0.0305, iss: 0.32 },
  { upTo: 720_000, rate: 0.135, deduct: 17_640, cofins: 0.1364, pis: 0.0296, iss: 0.325 },
  { upTo: 1_800_000, rate: 0.16, deduct: 35_640, cofins: 0.1364, pis: 0.0296, iss: 0.325 },
  { upTo: SIMPLES_LIMIT, rate: 0.21, deduct: 125_640, cofins: 0.1282, pis: 0.0278, iss: 0.335 },
];

const ANNEX_V: SimplesBand[] = [
  { upTo: 180_000, rate: 0.155, deduct: 0, cofins: 0.141, pis: 0.0305, iss: 0.14 },
  { upTo: 360_000, rate: 0.18, deduct: 4_500, cofins: 0.141, pis: 0.0305, iss: 0.17 },
  { upTo: 720_000, rate: 0.195, deduct: 9_900, cofins: 0.1492, pis: 0.0323, iss: 0.19 },
  { upTo: 1_800_000, rate: 0.205, deduct: 17_100, cofins: 0.1574, pis: 0.0341, iss: 0.21 },
  { upTo: SIMPLES_LIMIT, rate: 0.23, deduct: 62_100, cofins: 0.141, pis: 0.0305, iss: 0.235 },
];

export function inss(salary: number): number {
  let total = 0;
  let floor = 0;
  for (const [upTo, rate] of INSS_BANDS) {
    if (salary <= floor) break;
    total += (Math.min(salary, upTo) - floor) * rate;
    floor = upTo;
  }
  return total;
}

const fromBands = (value: number, bands: Band[]) => {
  const [, rate, deduct] = bands.find(([upTo]) => value <= upTo)!;
  return Math.max(0, value * rate - deduct);
};

/** IR retido sobre um pagamento tributável do mês (salário, férias, 13º ou pró-labore). */
export function irrf(gross: number, social: number, dependents = 0): number {
  const base = gross - Math.max(social + dependents * DEPENDENT, SIMPLIFIED_DISCOUNT);
  const tax = fromBands(base, IRRF_BANDS);
  let reduction = 0;
  if (gross <= 5000) reduction = tax;
  else if (gross <= 7350) reduction = 978.62 - 0.133145 * gross;
  return Math.max(0, tax - reduction);
}

export const plrTax = (yearly: number) => fromBands(yearly, PLR_BANDS);

export interface CltInput {
  salary: number;
  dependents: number;
  meal: number;
  health: number;
  others: number;
  discounts: number;
  plr: number;
  includeFgts: boolean;
}

export interface CltResult {
  gross: number;
  inss: number;
  irrf: number;
  plrNet: number;
  benefits: number;
  discounts: number;
  fgts: number;
  cash: number;
  total: number;
}

export function clt(input: CltInput): CltResult {
  const { salary, dependents } = input;
  // 11 meses de salário, 1 mês de férias com o terço e o 13º, cada um tributado à parte.
  const payments: [value: number, times: number][] = [
    [salary, 11],
    [(salary * 4) / 3, 1],
    [salary, 1],
  ];
  let gross = 0;
  let social = 0;
  let tax = 0;
  for (const [value, times] of payments) {
    const contribution = inss(value);
    gross += value * times;
    social += contribution * times;
    tax += irrf(value, contribution, dependents) * times;
  }
  const plrNet = input.plr - plrTax(input.plr);
  const benefits = (input.meal + input.health + input.others) * 12;
  const discounts = input.discounts * 12;
  const fgts = input.includeFgts ? gross * 0.08 : 0;
  const cash = gross - social - tax + plrNet - discounts;
  return { gross, inss: social, irrf: tax, plrNet, benefits, discounts, fgts, cash, total: cash + benefits + fgts };
}

export interface PjInput {
  monthly: number;
  months: number;
  dependents: number;
  accountant: number;
  expenses: number;
  abroad: boolean;
}

export interface PjResult {
  annex: 'III' | 'V';
  revenue: number;
  simples: number;
  simplesRate: number;
  proLabore: number;
  inss: number;
  irrf: number;
  dividendTax: number;
  costs: number;
  total: number;
  overLimit: boolean;
}

/** Alíquota efetiva do Simples; receita de exportação não paga PIS, Cofins nem ISS. */
export function simplesRate(revenue: number, annex: 'III' | 'V', abroad: boolean): number {
  if (revenue <= 0) return 0;
  const bands = annex === 'III' ? ANNEX_III : ANNEX_V;
  const band = bands.find((b) => revenue <= b.upTo) ?? bands[bands.length - 1];
  const effective = (revenue * band.rate - band.deduct) / revenue;
  if (!abroad) return effective;
  // O ISS tem teto de 5%; o que passar disso é redistribuído nos tributos federais.
  const iss = Math.min(effective * band.iss, 0.05);
  const federal = effective - iss;
  return federal * (1 - (band.pis + band.cofins) / (1 - band.iss));
}

function pjWith(input: PjInput, annex: 'III' | 'V'): PjResult {
  const revenue = input.monthly * input.months;
  // Anexo III exige folha (aqui, só pró-labore) de pelo menos 28% do faturamento.
  const proLabore = annex === 'III' ? Math.max(MINIMUM_WAGE, (revenue * FACTOR_R) / 12) : MINIMUM_WAGE;
  const social = Math.min(proLabore, INSS_CEILING) * 0.11;
  const tax = irrf(proLabore, social, input.dependents);
  const rate = simplesRate(revenue, annex, input.abroad);
  const simples = revenue * rate;
  const costs = (input.accountant + input.expenses) * 12;

  const profit = Math.max(0, revenue - simples - proLabore * 12 - costs);
  // Acima de R$ 50 mil no mês, a empresa retém 10% de tudo que distribuiu.
  const withheld = profit / 12 > 50_000 ? profit * 0.1 : 0;
  // IRPF mínimo: renda total acima de R$ 600 mil no ano (aproximação).
  const income = profit + proLabore * 12;
  const minimumRate = income <= 600_000 ? 0 : Math.min(0.1, income / 6_000_000 - 0.1);
  const dividendTax = Math.max(withheld, income * minimumRate - tax * 12, 0);

  return {
    annex,
    revenue,
    simples,
    simplesRate: rate,
    proLabore,
    inss: social * 12,
    irrf: tax * 12,
    dividendTax,
    costs,
    total: revenue - simples - social * 12 - tax * 12 - dividendTax - costs,
    overLimit: revenue > SIMPLES_LIMIT,
  };
}

/** Escolhe o caminho mais barato: pró-labore de 28% (Anexo III) ou salário mínimo (Anexo V). */
export function pj(input: PjInput): PjResult {
  const three = pjWith(input, 'III');
  const five = pjWith(input, 'V');
  return three.total >= five.total ? three : five;
}

/** Faturamento mensal que empata com o total anual da CLT. */
export function breakEven(target: number, input: PjInput): number {
  let low = 0;
  let high = 1_000_000;
  for (let i = 0; i < 60; i++) {
    const middle = (low + high) / 2;
    if (pj({ ...input, monthly: middle }).total < target) low = middle;
    else high = middle;
  }
  return high;
}
