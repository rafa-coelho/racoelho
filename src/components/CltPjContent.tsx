'use client';

import { useState, type ReactNode } from 'react';
import Layout from './Layout';
import { Eyebrow, NewsletterForm, cardClasses } from '@/components/rc';
import { cn } from '@/lib/utils';
import { RULES_YEAR, breakEven, clt, pj } from '@/lib/clt-pj';

const money = (value: number) => value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 });
const percent = (value: number) => `${(value * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`;
const num = (text: string) => Math.max(0, Number(text) || 0);

const inputClasses =
  'h-11 w-full rounded-[10px] border border-rc-border-strong bg-rc-input px-3 text-[15px] text-rc-ink outline-none transition-colors focus:border-rc-blue-link';

function Field({ label, hint, value, onChange, step = 100 }: { label: string; hint?: string; value: string; onChange: (v: string) => void; step?: number }) {
  return (
    <label className="block">
      <span className="text-[13.5px] text-rc-ink-2">{label}</span>
      <input type="number" inputMode="decimal" min={0} step={step} value={value} onChange={(e) => onChange(e.target.value)} className={cn(inputClasses, 'mt-1')} />
      {hint && <span className="mt-1 block text-[12px] leading-[1.45] text-rc-ink-5">{hint}</span>}
    </label>
  );
}

function Check({ label, hint, checked, onChange }: { label: string; hint: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-start gap-2.5">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-1 h-4 w-4 accent-[#3b82f6]" />
      <span>
        <span className="block text-[13.5px] text-rc-ink-2">{label}</span>
        <span className="block text-[12px] leading-[1.45] text-rc-ink-5">{hint}</span>
      </span>
    </label>
  );
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className={cardClasses({ className: 'p-4 md:p-5' })}>
      <legend className="sr-only">{title}</legend>
      <h2 className="text-[17px] font-semibold text-rc-ink" aria-hidden="true">{title}</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function Row({ label, left, right, strong }: { label: string; left: string; right: string; strong?: boolean }) {
  return (
    <tr className={cn('border-t border-rc-border', strong && 'font-semibold text-rc-ink')}>
      <th scope="row" className="py-2 pr-2 text-left font-normal">{label}</th>
      <td className="whitespace-nowrap py-2 pr-2 text-right tabular-nums">{left}</td>
      <td className="whitespace-nowrap py-2 text-right tabular-nums">{right}</td>
    </tr>
  );
}

export default function CltPjContent() {
  const [form, setForm] = useState({
    salary: '10000',
    meal: '800',
    health: '500',
    others: '0',
    discounts: '0',
    plr: '0',
    dependents: '0',
    monthly: '14000',
    usd: '3000',
    rate: '5',
    months: '11',
    accountant: '300',
    expenses: '100',
  });
  const [includeFgts, setIncludeFgts] = useState(true);
  const [abroad, setAbroad] = useState(false);
  const set = (key: keyof typeof form) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

  const cltInput = {
    salary: num(form.salary),
    dependents: num(form.dependents),
    meal: num(form.meal),
    health: num(form.health),
    others: num(form.others),
    discounts: num(form.discounts),
    plr: num(form.plr),
    includeFgts,
  };
  const pjInput = {
    monthly: abroad ? num(form.usd) * num(form.rate) : num(form.monthly),
    months: Math.min(12, num(form.months)),
    dependents: num(form.dependents),
    accountant: num(form.accountant),
    expenses: num(form.expenses),
    abroad,
  };

  const job = clt(cltInput);
  const company = pj(pjInput);
  const difference = company.total - job.total;
  const pjWins = difference > 0;
  const tie = pjInput.months > 0 ? breakEven(job.total, pjInput) : 0;
  const yearly = (value: number) => (value ? money(value) : '-');
  const minus = (value: number) => (value ? `- ${money(value)}` : '-');

  return (
    <Layout>
      <section className="border-b border-rc-border">
        <div className="rc-container pb-5 pt-6 md:pb-8 md:pt-[52px]">
          <Eyebrow className="md:text-[11.5px] md:text-rc-blue-soft">Ferramenta · regras de {RULES_YEAR}</Eyebrow>
          <h1 className="mt-[9px] text-rc-h1-m font-semibold text-rc-ink md:mt-3.5 md:text-[42px] md:leading-[1.12] md:tracking-[-.035em]">CLT ou PJ: qual sobra mais?</h1>
          <p className="mt-[9px] max-w-[60ch] text-[15px] leading-[1.6] text-rc-ink-3 md:mt-3 md:text-[17.5px]">
            Proposta PJ com número maior nem sempre é proposta melhor. Põe o salário e os benefícios de um lado, o contrato do outro, e vê o ano inteiro.
            A conta roda no teu navegador, eu não recebo teu salário.
          </p>
        </div>
      </section>

      <div className="rc-container grid items-start gap-4 py-5 md:py-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:gap-6">
        <div className="space-y-4">
          <Panel title="Proposta CLT">
            <Field label="Salário bruto por mês" value={form.salary} onChange={set('salary')} />
            <Field label="VR + VA por mês" value={form.meal} onChange={set('meal')} />
            <Field label="Plano de saúde por mês" value={form.health} onChange={set('health')} hint="Quanto custaria se tu pagasse do bolso." />
            <Field label="Outros benefícios por mês" value={form.others} onChange={set('others')} hint="Academia, auxílio home office, educação..." />
            <Field label="Descontos em folha por mês" value={form.discounts} onChange={set('discounts')} hint="Coparticipação, vale transporte..." />
            <Field label="PLR ou bônus por ano" value={form.plr} onChange={set('plr')} step={500} />
            <Field label="Dependentes no IR" value={form.dependents} onChange={set('dependents')} step={1} />
            <div className="self-center">
              <Check label="Contar o FGTS" hint="8% que é teu, mas fica preso na conta do fundo." checked={includeFgts} onChange={setIncludeFgts} />
            </div>
          </Panel>

          <Panel title="Proposta PJ">
            <div className="sm:col-span-2">
              <Check label="O cliente é de fora do Brasil" hint="Exportação de serviço não paga PIS, Cofins nem ISS no Simples." checked={abroad} onChange={setAbroad} />
            </div>
            {abroad ? (
              <>
                <Field label="Valor por mês em US$" value={form.usd} onChange={set('usd')} />
                <Field label="Cotação do dólar" value={form.rate} onChange={set('rate')} step={0.05} hint={`Dá ${money(pjInput.monthly)} por mês. Desconta aí o spread de quem faz teu câmbio.`} />
              </>
            ) : (
              <Field label="Valor do contrato por mês" value={form.monthly} onChange={set('monthly')} step={500} />
            )}
            <Field label="Meses faturados no ano" value={form.months} onChange={set('months')} step={1} hint="11 é tirando um mês de férias sem receber." />
            <Field label="Contador por mês" value={form.accountant} onChange={set('accountant')} step={50} />
            <Field label="Outros custos da empresa por mês" value={form.expenses} onChange={set('expenses')} step={50} hint="Taxa, certificado, banco..." />
          </Panel>
        </div>

        <div className="space-y-4 lg:sticky lg:top-20">
          <div className={cardClasses({ tone: pjWins ? 'blue' : 'green', className: 'p-4 md:p-5' })} aria-live="polite">
            <p className="text-[13px] text-rc-ink-3">No ano, com esses números</p>
            <p className="mt-1 text-[24px] font-semibold leading-[1.2] text-rc-ink md:text-[28px]">
              {pjWins ? 'PJ' : 'CLT'} sobra {money(Math.abs(difference))} a mais
            </p>
            <p className="text-[14px] text-rc-ink-3">dá uns {money(Math.abs(difference) / 12)} por mês</p>
            {tie > 0 && (
              <p className="mt-3 border-t border-rc-border pt-3 text-[14.5px] leading-[1.55] text-rc-ink-2">
                Pra empatar com essa CLT, o contrato PJ precisa ser de <b className="text-rc-ink">{money(tie)}</b> por mês
                {abroad && num(form.rate) > 0 && <> (uns US$ {Math.round(tie / num(form.rate)).toLocaleString('pt-BR')})</>}.
              </p>
            )}
          </div>

          <div className={cardClasses({ className: 'overflow-x-auto p-4 md:p-5' })}>
            <table className="w-full text-[13.5px] text-rc-ink-3">
              <thead>
                <tr className="text-rc-ink">
                  <th scope="col" className="pb-2 text-left font-semibold">Por ano</th>
                  <th scope="col" className="pb-2 pr-2 text-right font-semibold">CLT</th>
                  <th scope="col" className="pb-2 text-right font-semibold">PJ</th>
                </tr>
              </thead>
              <tbody>
                <Row label="Salário (com férias e 13º) ou faturamento" left={yearly(job.gross)} right={yearly(company.revenue)} />
                <Row label="PLR líquida" left={yearly(job.plrNet)} right="-" />
                <Row label="Simples Nacional" left="-" right={minus(company.simples)} />
                <Row label="INSS" left={minus(job.inss)} right={minus(company.inss)} />
                <Row label="Imposto de renda" left={minus(job.irrf)} right={minus(company.irrf + company.dividendTax)} />
                <Row label="Contador e custos" left="-" right={minus(company.costs)} />
                <Row label="Descontos em folha" left={minus(job.discounts)} right="-" />
                <Row label="Benefícios" left={yearly(job.benefits)} right="-" />
                <Row label="FGTS" left={yearly(job.fgts)} right="-" />
                <Row label="Sobra no ano" left={money(job.total)} right={money(company.total)} strong />
                <Row label="Média por mês" left={money(job.total / 12)} right={money(company.total / 12)} />
              </tbody>
            </table>
            {company.revenue > 0 && (
              <p className="mt-3 text-[12px] leading-[1.5] text-rc-ink-5">
                No PJ usei o Anexo {company.annex} ({percent(company.simplesRate)} de Simples) com pró-labore de {money(company.proLabore)}, que é o que sai mais barato aqui.
              </p>
            )}
            {company.overLimit && <p className="mt-2 text-[12.5px] text-rc-ink-2">Acima de R$ 3,6 milhões no ano essa conta já não vale. Fala com um contador.</p>}
          </div>
        </div>
      </div>

      <section className="border-t border-rc-border">
        <div className="rc-container grid gap-6 py-6 md:py-10 lg:grid-cols-2">
          <div className="max-w-[62ch] space-y-3 text-[14.5px] leading-[1.65] text-rc-ink-3">
            <h2 className="text-[19px] font-semibold text-rc-ink">Como eu fiz essa conta</h2>
            <p>
              Na CLT são 11 salários, um mês de férias com o terço e o 13º, cada um com o INSS e o IR dele, já com a isenção até R$ 5.000. A PLR tem tabela própria.
            </p>
            <p>
              No PJ é Simples Nacional. Dev cai no tal do fator R: se o pró-labore for pelo menos 28% do faturamento, a empresa paga pelo Anexo III, que começa em 6%. Se não, é o Anexo V, que começa em 15,5%. Eu testo os dois e fico com o mais barato. O lucro sai como dividendo, e acima de R$ 50 mil no mês já tem imposto.
            </p>
            <h2 className="pt-2 text-[19px] font-semibold text-rc-ink">O que não tá na conta</h2>
            <p>
              Multa do FGTS, seguro desemprego, licença, estabilidade e a aposentadoria, que no PJ com pró-labore baixo fica menor. E contrato PJ pode acabar de um dia pro outro, então guarda uma reserva.
            </p>
            <p>Isso aqui é pra tu ter uma noção antes de responder a proposta. Antes de abrir empresa, conversa com um contador.</p>
          </div>

          <div className={cardClasses({ tone: 'blue', className: 'h-fit p-4 md:p-5' })}>
            <h2 className="text-[17px] font-semibold text-rc-ink">Mais conta de dev e arquitetura no teu e-mail</h2>
            <p className="mt-1 text-[14px] text-rc-ink-3">Sai quando eu tenho o que falar.</p>
            <NewsletterForm layout="stacked" submitLabel="Inscrever" source="clt-pj" className="mt-3.5" />
          </div>
        </div>
      </section>
    </Layout>
  );
}
