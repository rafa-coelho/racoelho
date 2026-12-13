'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/rc';
import { EventLog, Panel, Slider, Stat, TICK_MS, Toggle, seconds, useTicker } from './ui';

interface Params {
  rate: number; // jobs por segundo
  workers: number;
  workTime: number;
  failRate: number; // 0..100
  maxAttempts: number;
  baseDelay: number;
  jitter: boolean;
}

const MAX_DELAY = 30000;

interface Job {
  id: number;
  attempt: number; // tentativas já feitas
}

interface State {
  now: number;
  carry: number;
  nextId: number;
  queue: Job[];
  running: (Job & { left: number })[];
  waiting: (Job & { delay: number; readyAt: number })[];
  dead: Job[];
  done: number;
  failures: number;
  log: { id: number; text: string }[];
  logId: number;
}

const initialState = (): State => ({
  now: 0,
  carry: 0,
  nextId: 1,
  queue: [],
  running: [],
  waiting: [],
  dead: [],
  done: 0,
  failures: 0,
  log: [],
  logId: 1,
});

// Backoff exponencial com teto. Com jitter, sorteia qualquer valor entre 0 e o atraso cheio.
const fullDelay = (attempt: number, base: number) => Math.min(MAX_DELAY, base * 2 ** (attempt - 1));

function produce(state: State, amount: number): State {
  const jobs = Array.from({ length: amount }, (_, i) => ({ id: state.nextId + i, attempt: 0 }));
  return { ...state, nextId: state.nextId + amount, queue: [...state.queue, ...jobs] };
}

function step(previous: State, p: Params): State {
  let state: State = { ...previous, now: previous.now + TICK_MS, carry: previous.carry + (p.rate * TICK_MS) / 1000 };
  const arrivals = Math.floor(state.carry);
  if (arrivals > 0) state = produce({ ...state, carry: state.carry - arrivals }, arrivals);

  let { done, failures, logId } = state;
  let log = state.log;
  const write = (text: string) => {
    log = [{ id: logId++, text }, ...log].slice(0, 40);
  };

  // quem terminou o backoff volta pro fim da fila
  const ready = state.waiting.filter((j) => j.readyAt <= state.now);
  const waiting = state.waiting.filter((j) => j.readyAt > state.now);
  const queue = [...state.queue, ...ready.map(({ id, attempt }) => ({ id, attempt }))];
  let dead = state.dead;

  const running: State['running'] = [];
  for (const job of state.running) {
    const left = job.left - TICK_MS;
    if (left > 0) {
      running.push({ ...job, left });
      continue;
    }
    const attempt = job.attempt + 1;
    if (Math.random() * 100 >= p.failRate) {
      done++;
      write(`job ${job.id} ok na tentativa ${attempt}`);
      continue;
    }
    failures++;
    if (attempt >= p.maxAttempts) {
      dead = [...dead, { id: job.id, attempt }];
      write(`job ${job.id} falhou ${attempt}x e foi pra DLQ`);
    } else {
      const max = fullDelay(attempt, p.baseDelay);
      const delay = p.jitter ? Math.random() * max : max;
      waiting.push({ id: job.id, attempt, delay, readyAt: state.now + delay });
      write(`job ${job.id} falhou, tenta de novo em ${seconds(delay)}`);
    }
  }

  while (running.length < p.workers && queue.length > 0) {
    running.push({ ...queue.shift()!, left: p.workTime });
  }

  return { ...state, queue, running, waiting, dead, done, failures, log, logId };
}

function JobList({ jobs, className, empty }: { jobs: Job[]; className: string; empty: string }) {
  return (
    <div className="flex min-h-[32px] flex-wrap items-center gap-1">
      {jobs.length === 0 && <span className="text-[13px] text-rc-ink-5">{empty}</span>}
      {jobs.slice(0, 48).map((job) => (
        <span key={job.id} className={cn('inline-flex h-8 min-w-[32px] items-center justify-center rounded-md border px-1 font-mono text-[11px]', className)}>
          {job.id}
        </span>
      ))}
      {jobs.length > 48 && <span className="font-mono text-[11px] text-rc-ink-4">+{jobs.length - 48}</span>}
    </div>
  );
}

export default function RetryQueueSimulator() {
  const [params, setParams] = useState<Params>({ rate: 1, workers: 2, workTime: 800, failRate: 40, maxAttempts: 4, baseDelay: 1000, jitter: true });
  const [running, setRunning] = useState(false);
  const [state, setState] = useState<State>(initialState);

  useTicker(running, () => setState((s) => step(s, params)));

  const set = <K extends keyof Params>(key: K, value: Params[K]) => setParams((p) => ({ ...p, [key]: value }));

  const reprocess = () => setState((s) => ({ ...s, dead: [], queue: [...s.queue, ...s.dead.map(({ id }) => ({ id, attempt: 0 }))] }));

  const schedule = Array.from({ length: params.maxAttempts - 1 }, (_, i) => fullDelay(i + 1, params.baseDelay));

  return (
    <div className="flex flex-col gap-3">
      <Panel title="Controles">
        <div className="grid gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
          <Slider label="Produtor" value={params.rate} min={0} max={10} step={0.5} display={`${String(params.rate).replace('.', ',')} job/s`} onChange={(v) => set('rate', v)} />
          <Slider label="Workers" value={params.workers} min={1} max={6} display={String(params.workers)} onChange={(v) => set('workers', v)} />
          <Slider label="Tempo de cada job" value={params.workTime} min={100} max={3000} step={100} display={seconds(params.workTime)} onChange={(v) => set('workTime', v)} />
          <Slider label="Chance de falhar" value={params.failRate} min={0} max={100} step={5} display={`${params.failRate}%`} onChange={(v) => set('failRate', v)} />
          <Slider label="Máximo de tentativas" value={params.maxAttempts} min={1} max={8} display={String(params.maxAttempts)} onChange={(v) => set('maxAttempts', v)} />
          <Slider label="Atraso base" value={params.baseDelay} min={200} max={5000} step={200} display={seconds(params.baseDelay)} onChange={(v) => set('baseDelay', v)} />
        </div>
        <Toggle label="Jitter (sorteia o atraso)" checked={params.jitter} onChange={(v) => set('jitter', v)} />
        <p className="text-[13.5px] leading-[1.6] text-rc-ink-4">
          {schedule.length === 0
            ? 'Com 1 tentativa não tem retry, falhou já vai pra DLQ.'
            : `Esperas entre as tentativas: ${schedule.map((d) => (params.jitter ? `0 a ${seconds(d)}` : seconds(d))).join(', ')}.`}
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="lg" onClick={() => setRunning((r) => !r)}>
            {running ? 'Pausar' : 'Rodar'}
          </Button>
          <Button size="lg" variant="secondary" onClick={() => setState((s) => produce(s, 10))}>
            Jogar 10 jobs
          </Button>
          <Button
            size="lg"
            variant="ghost"
            onClick={() => {
              setRunning(false);
              setState(initialState());
            }}
          >
            Zerar
          </Button>
        </div>
      </Panel>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Stat label="produzidos" value={state.nextId - 1} />
        <Stat label="concluídos" value={state.done} tone="green" />
        <Stat label="falhas (tentativas)" value={state.failures} tone="amber" />
        <Stat label="na DLQ" value={state.dead.length} tone="red" />
      </div>

      <Panel title={`Fila · ${state.queue.length}`}>
        <JobList jobs={state.queue} empty="fila vazia" className="border-rc-border-strong bg-rc-surface-2 text-rc-ink-2" />
      </Panel>

      <Panel title={`Workers · ${state.running.length} de ${params.workers} ocupados`}>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: Math.max(params.workers, state.running.length) }, (_, i) => {
            const job = state.running[i];
            return (
              <div key={i} className="rounded-[11px] border border-rc-border-card bg-rc-sunken p-3">
                <div className="font-mono text-[12px] text-rc-ink-3">{job ? `job ${job.id}, tentativa ${job.attempt + 1}` : 'parado'}</div>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-rc-surface-2" aria-hidden="true">
                  {job && <div className="h-full bg-rc-blue" style={{ width: `${Math.max(0, Math.min(100, (1 - job.left / params.workTime) * 100))}%` }} />}
                </div>
              </div>
            );
          })}
        </div>
      </Panel>

      <Panel title={`Esperando o backoff · ${state.waiting.length}`}>
        {state.waiting.length === 0 ? (
          <span className="text-[13px] text-rc-ink-5">ninguém de castigo</span>
        ) : (
          <ul className="flex flex-col gap-1.5">
            {[...state.waiting]
              .sort((a, b) => a.readyAt - b.readyAt)
              .slice(0, 12)
              .map((job) => (
                <li key={job.id} className="grid grid-cols-[64px_1fr_48px] items-center gap-2 font-mono text-[11.5px] text-rc-ink-4">
                  <span>job {job.id}</span>
                  <span className="h-1.5 overflow-hidden rounded-full bg-rc-sunken" aria-hidden="true">
                    <span className="block h-full bg-rc-amber" style={{ width: `${Math.max(0, ((job.readyAt - state.now) / job.delay) * 100)}%` }} />
                  </span>
                  <span className="text-right">{seconds(job.readyAt - state.now)}</span>
                </li>
              ))}
            {state.waiting.length > 12 && <li className="font-mono text-[11px] text-rc-ink-5">+{state.waiting.length - 12} esperando</li>}
          </ul>
        )}
      </Panel>

      <div className="grid gap-3 md:grid-cols-2">
        <Panel title={`Dead letter queue · ${state.dead.length}`}>
          <JobList jobs={state.dead} empty="nenhum job desistido" className="border-rc-red bg-rc-sunken text-rc-red" />
          <Button size="lg" variant="secondary" className="mt-3" onClick={reprocess} disabled={state.dead.length === 0}>
            Reprocessar a DLQ
          </Button>
        </Panel>
        <Panel title="O que rolou">
          <EventLog entries={state.log} />
        </Panel>
      </div>
    </div>
  );
}
