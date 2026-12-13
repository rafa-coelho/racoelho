'use client';

import { useState } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/rc';
import { EventLog, Panel, Slider, Stat, TICK_MS, Toggle, seconds, useTicker } from './ui';

interface Params {
  rate: number; // mensagens por segundo
  buffer: number; // quantas mensagens o servidor guarda
  resume: boolean;
  heartbeat: boolean;
  interval: number; // intervalo do ping, ms
  jitter: boolean;
}

const PONG_TIMEOUT = 1000;
const HANDSHAKE = 300;
const MAX_DELAY = 16000;
const VISIBLE = 60;

type MessageStatus = 'received' | 'resumed' | 'missing' | 'lost';
type ClientStatus = 'open' | 'waiting' | 'connecting';

interface State {
  now: number;
  carry: number;
  nextId: number;
  lastId: number; // última mensagem que o cliente recebeu
  messages: { id: number; status: MessageStatus }[];
  client: ClientStatus;
  alive: boolean; // o TCP por baixo ainda funciona?
  network: boolean;
  attempt: number;
  timer: number; // quando acaba a espera do backoff ou o handshake
  nextPing: number;
  lastHeard: number;
  received: number;
  resumed: number;
  lost: number;
  missing: number;
  log: { id: number; text: string }[];
  logId: number;
}

const initialState = (): State => ({
  now: 0,
  carry: 0,
  nextId: 1,
  lastId: 0,
  messages: [],
  client: 'open',
  alive: true,
  network: true,
  attempt: 0,
  timer: 0,
  nextPing: 0,
  lastHeard: 0,
  received: 0,
  resumed: 0,
  lost: 0,
  missing: 0,
  log: [],
  logId: 1,
});

function write(state: State, text: string): State {
  const entry = { id: state.logId, text: `${seconds(state.now)}  ${text}` };
  return { ...state, logId: state.logId + 1, log: [entry, ...state.log].slice(0, 40) };
}

function backoff(state: State, p: Params): State {
  const max = Math.min(MAX_DELAY, 1000 * 2 ** state.attempt);
  const delay = p.jitter ? max / 2 + Math.random() * (max / 2) : max;
  return write(
    { ...state, client: 'waiting', alive: false, attempt: state.attempt + 1, timer: state.now + delay },
    `cliente espera ${seconds(delay)} pra tentar de novo (tentativa ${state.attempt + 1})`,
  );
}

// Reconectou: o servidor reenvia o que tem no buffer, ou o que passou fica perdido de vez.
function reconnect(state: State, p: Params): State {
  const oldestKept = state.nextId - p.buffer;
  let resumed = 0;
  let lost = 0;
  // o que falta é sempre tudo que veio depois do lastId
  for (let id = state.lastId + 1; id < state.nextId; id++) {
    if (p.resume && id >= oldestKept) resumed++;
    else lost++;
  }
  const messages = state.messages.map((m) =>
    m.status !== 'missing' ? m : { ...m, status: (p.resume && m.id >= oldestKept ? 'resumed' : 'lost') as MessageStatus },
  );
  const text = p.resume
    ? `reconectou mandando lastId=${state.lastId}: ${resumed} reenviadas, ${lost} perdidas`
    : `reconectou sem lastId: ${lost} perdidas`;

  return write(
    {
      ...state,
      client: 'open',
      alive: true,
      attempt: 0,
      lastHeard: state.now,
      nextPing: state.now + p.interval,
      lastId: state.nextId - 1,
      messages,
      resumed: state.resumed + resumed,
      lost: state.lost + lost,
      missing: 0,
    },
    text,
  );
}

function step(previous: State, p: Params): State {
  let state: State = { ...previous, now: previous.now + TICK_MS, carry: previous.carry + (p.rate * TICK_MS) / 1000 };

  // servidor publica mensagens, com o cliente ouvindo ou não
  while (state.carry >= 1) {
    const id = state.nextId;
    const delivered = state.client === 'open' && state.alive;
    state = {
      ...state,
      carry: state.carry - 1,
      nextId: id + 1,
      lastId: delivered ? id : state.lastId,
      lastHeard: delivered ? state.now : state.lastHeard,
      received: state.received + (delivered ? 1 : 0),
      missing: state.missing + (delivered ? 0 : 1),
      messages: [...state.messages, { id, status: (delivered ? 'received' : 'missing') as MessageStatus }].slice(-VISIBLE),
    };
  }

  if (state.client === 'open') {
    if (!p.heartbeat) return state;
    if (state.now >= state.nextPing) {
      state = { ...state, nextPing: state.now + p.interval };
      if (state.alive) state = { ...state, lastHeard: state.now };
    }
    if (!state.alive && state.now - state.lastHeard >= p.interval + PONG_TIMEOUT) {
      return backoff(write(state, 'heartbeat sem resposta, a conexão tava morta'), p);
    }
    return state;
  }

  if (state.now < state.timer) return state;
  if (state.client === 'waiting') return { ...state, client: 'connecting', timer: state.now + HANDSHAKE };
  if (!state.network) return backoff(write(state, 'tentativa falhou, sem rede'), p);
  return reconnect(state, p);
}

const STATUS_STYLE: Record<MessageStatus, { label: string; className: string }> = {
  received: { label: 'chegou na hora', className: 'border-rc-green-border-strong bg-rc-green-surface text-rc-green' },
  resumed: { label: 'reenviada no resume', className: 'border-rc-blue-border bg-rc-blue-chip text-rc-blue-soft' },
  missing: { label: 'ainda não chegou', className: 'border-dashed border-rc-amber-border bg-rc-amber-surface text-rc-amber' },
  lost: { label: 'perdida', className: 'border-rc-red bg-rc-sunken text-rc-red line-through' },
};

export default function WebSocketSimulator() {
  const [params, setParams] = useState<Params>({ rate: 2, buffer: 20, resume: true, heartbeat: true, interval: 3000, jitter: true });
  const [running, setRunning] = useState(false);
  const [state, setState] = useState<State>(initialState);

  useTicker(running, () => setState((s) => step(s, params)));

  const set = <K extends keyof Params>(key: K, value: Params[K]) => setParams((p) => ({ ...p, [key]: value }));

  // Qualquer ação liga o relógio, senão nada acontece na tela
  const act = (change: (s: State) => State) => {
    setRunning(true);
    setState(change);
  };

  const serverClose = () =>
    act((s) => (s.client === 'open' && s.alive ? backoff(write(s, 'servidor fechou a conexão (deploy), o cliente soube na hora'), params) : s));

  const switchNetwork = () =>
    act((s) => (s.client === 'open' && s.alive && s.network ? write({ ...s, alive: false }, 'trocou do wifi pro 4G, ninguém avisou ninguém') : s));

  const toggleNetwork = () =>
    act((s) =>
      s.network ? write({ ...s, network: false, alive: false }, 'caiu a internet do cliente') : write({ ...s, network: true }, 'a internet voltou'),
    );

  const clientLabel = state.client === 'open' ? 'conectado' : state.client === 'waiting' ? `reconecta em ${seconds(state.timer - state.now)}` : 'conectando...';
  const zombie = state.client === 'open' && !state.alive;
  const healthy = state.client === 'open' && state.alive;

  return (
    <div className="flex flex-col gap-3">
      <Panel title="Quebre a conexão">
        <div className="flex flex-wrap gap-2">
          <Button size="lg" onClick={() => setRunning((r) => !r)}>
            {running ? 'Pausar' : 'Ligar mensagens'}
          </Button>
          <Button size="lg" variant="secondary" onClick={toggleNetwork}>
            {state.network ? 'Derrubar a internet' : 'Voltar a internet'}
          </Button>
          <Button size="lg" variant="secondary" onClick={switchNetwork}>
            Wifi → 4G
          </Button>
          <Button size="lg" variant="secondary" onClick={serverClose}>
            Deploy no servidor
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

        <div className="mt-3 grid gap-x-6 gap-y-1 sm:grid-cols-3">
          <Slider label="Mensagens" value={params.rate} min={0.5} max={10} step={0.5} display={`${String(params.rate).replace('.', ',')} msg/s`} onChange={(v) => set('rate', v)} />
          <Slider label="Buffer do servidor" value={params.buffer} min={0} max={100} step={5} display={`${params.buffer} msgs`} onChange={(v) => set('buffer', v)} />
          <Slider label="Ping a cada" value={params.interval} min={1000} max={10000} step={1000} display={seconds(params.interval)} onChange={(v) => set('interval', v)} />
        </div>
        <div className="flex flex-col sm:flex-row sm:flex-wrap sm:gap-x-6">
          <Toggle label="Heartbeat" checked={params.heartbeat} onChange={(v) => set('heartbeat', v)} />
          <Toggle label="Resume pelo último id" checked={params.resume} onChange={(v) => set('resume', v)} />
          <Toggle label="Jitter na reconexão" checked={params.jitter} onChange={(v) => set('jitter', v)} />
        </div>
      </Panel>

      <Panel>
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center">
          <div className="min-w-0 rounded-[11px] border border-rc-border-card bg-rc-sunken p-3">
            <div className="font-semibold text-rc-ink">Cliente</div>
            <div className={cn('mt-1 font-mono text-[11.5px]', state.client === 'open' ? 'text-rc-green' : 'text-rc-amber')}>{clientLabel}</div>
            <div className="mt-1 font-mono text-[11px] text-rc-ink-5">lastId={state.lastId}</div>
          </div>
          <div className="w-16 sm:w-32">
            <div className={cn('border-t-2', healthy ? 'border-rc-green' : 'border-dashed border-rc-red')} aria-hidden="true" />
            <div className={cn('mt-1 font-mono text-[10.5px]', healthy ? 'text-rc-green' : 'text-rc-red')}>{healthy ? 'ok' : 'morta'}</div>
          </div>
          <div className="min-w-0 rounded-[11px] border border-rc-border-card bg-rc-sunken p-3">
            <div className="font-semibold text-rc-ink">Servidor</div>
            <div className="mt-1 font-mono text-[11.5px] text-rc-ink-3">publicou {state.nextId - 1}</div>
            <div className="mt-1 font-mono text-[11px] text-rc-ink-5">guarda {Math.min(params.buffer, state.nextId - 1)}</div>
          </div>
        </div>
        {zombie && (
          <p role="status" className="mt-3 text-[13.5px] leading-[1.55] text-rc-amber">
            O cliente acha que tá conectado, mas não chega mais nada.
            {!params.heartbeat && ' Sem heartbeat ele fica assim pra sempre.'}
          </p>
        )}
      </Panel>

      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        <Stat label="chegaram na hora" value={state.received} tone="green" />
        <Stat label="recuperadas" value={state.resumed} tone="blue" />
        <Stat label="faltando" value={state.missing} tone="amber" />
        <Stat label="perdidas" value={state.lost} tone="red" />
      </div>

      <Panel title={`Mensagens (últimas ${VISIBLE})`}>
        <div className="flex min-h-[32px] flex-wrap items-center gap-1">
          {state.messages.length === 0 && <span className="text-[13px] text-rc-ink-5">liga as mensagens pra começar</span>}
          {state.messages.map((m) => (
            <span
              key={m.id}
              title={STATUS_STYLE[m.status].label}
              className={cn('inline-flex h-8 min-w-[32px] items-center justify-center rounded-md border px-1 font-mono text-[11px]', STATUS_STYLE[m.status].className)}
            >
              {m.id}
              <span className="sr-only"> {STATUS_STYLE[m.status].label}</span>
            </span>
          ))}
        </div>
        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] text-rc-ink-4">
          {(Object.keys(STATUS_STYLE) as MessageStatus[]).map((status) => (
            <li key={status} className="flex items-center gap-1.5">
              <span className={cn('h-3 w-3 rounded-[3px] border', STATUS_STYLE[status].className)} aria-hidden="true" />
              {STATUS_STYLE[status].label}
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title="O que rolou">
        <EventLog entries={state.log} />
      </Panel>
    </div>
  );
}
