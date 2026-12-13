'use client';

import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/rc';
import { Panel } from './ui';

// Tudo aqui roda no navegador: nada de fetch, URL ou storage com o token e o secret.

const DEMO_SECRET = 'troca-esse-secret-de-exemplo-por-um-grande';

const encoder = new TextEncoder();

function toBase64Url(bytes: Uint8Array) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string) {
  if (!/^[A-Za-z0-9_-]*$/.test(text)) throw new Error('base64url inválido');
  const base64 = text.replace(/-/g, '+').replace(/_/g, '/');
  const binary = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, '='));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

const encodeJson = (value: unknown) => toBase64Url(encoder.encode(JSON.stringify(value)));

function decodeJson(part: string): Record<string, unknown> {
  const value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(fromBase64Url(part)));
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('não é um objeto JSON');
  return value;
}

type Decoded =
  | { ok: true; header: Record<string, unknown>; payload: Record<string, unknown>; parts: [string, string, string] }
  | { ok: false; error: string };

function decode(token: string): Decoded {
  const parts = token.split('.');
  if (parts.length === 5) return { ok: false, error: 'Isso tem 5 partes, é um JWE (token criptografado). Aqui só dá pra abrir JWT assinado, com 3 partes.' };
  if (parts.length !== 3) return { ok: false, error: 'Um JWT tem 3 partes separadas por ponto: header.payload.assinatura.' };
  try {
    return { ok: true, header: decodeJson(parts[0]), payload: decodeJson(parts[1]), parts: parts as [string, string, string] };
  } catch {
    return { ok: false, error: 'Não consegui decodificar. O header ou o payload não é um JSON em base64url.' };
  }
}

async function hmacKey(secret: string) {
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

async function sign(payload: Record<string, unknown>, secret: string) {
  const data = `${encodeJson({ alg: 'HS256', typ: 'JWT' })}.${encodeJson(payload)}`;
  const signature = await crypto.subtle.sign('HMAC', await hmacKey(secret), encoder.encode(data));
  return `${data}.${toBase64Url(new Uint8Array(signature))}`;
}

async function verify([header, payload, signature]: [string, string, string], secret: string) {
  return crypto.subtle.verify('HMAC', await hmacKey(secret), fromBase64Url(signature), encoder.encode(`${header}.${payload}`));
}

const demoPayload = () => {
  const now = Math.floor(Date.now() / 1000);
  return { sub: '42', name: 'Maria', role: 'user', iat: now, exp: now + 3600 };
};

function relative(ms: number) {
  const abs = Math.abs(ms) / 1000;
  const [value, unit] =
    abs < 60 ? [abs, 'segundo'] : abs < 3600 ? [abs / 60, 'minuto'] : abs < 86400 ? [abs / 3600, 'hora'] : [abs / 86400, 'dia'];
  const rounded = Math.floor(value as number);
  const text = `${rounded} ${unit}${rounded === 1 ? '' : 's'}`;
  return ms < 0 ? `há ${text}` : `daqui a ${text}`;
}

const TIME_CLAIMS = [
  { key: 'iat', label: 'iat (emitido em)' },
  { key: 'nbf', label: 'nbf (vale a partir de)' },
  { key: 'exp', label: 'exp (expira em)' },
];

type Signature = 'idle' | 'valid' | 'invalid' | 'unsupported' | 'error';

// 16px no celular pra o iOS não dar zoom ao focar
const fieldClasses =
  'w-full min-w-0 rounded-[11px] border border-rc-border-strong bg-rc-input p-3 font-mono text-[16px] leading-[1.6] text-rc-ink outline-none placeholder:text-rc-ink-5 focus:border-rc-blue-link md:text-[13px]';

const partColors = ['text-rc-red', 'text-rc-blue-soft', 'text-rc-green'];

function Json({ value }: { value: unknown }) {
  return <pre className="whitespace-pre-wrap break-all font-mono text-[12.5px] leading-[1.7] text-rc-ink-2">{JSON.stringify(value, null, 2)}</pre>;
}

export default function JwtTool() {
  const [token, setToken] = useState('');
  const [secret, setSecret] = useState(DEMO_SECRET);
  const [payloadText, setPayloadText] = useState('');
  const [signature, setSignature] = useState<Signature>('idle');
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState<number | null>(null);

  const decoded = token ? decode(token) : null;

  // Token de exemplo, gerado só no cliente (depende do relógio)
  useEffect(() => {
    setNow(Date.now());
    const clock = window.setInterval(() => setNow(Date.now()), 1000);
    const payload = demoPayload();
    setPayloadText(JSON.stringify(payload, null, 2));
    if (window.crypto?.subtle) {
      sign(payload, DEMO_SECRET)
        .then((demo) => setToken((current) => current || demo))
        .catch(() => {});
    }
    return () => window.clearInterval(clock);
  }, []);

  useEffect(() => {
    let stale = false;
    const current = token ? decode(token) : null;
    if (!current?.ok) {
      setSignature('idle');
      return;
    }
    if (current.header.alg !== 'HS256') {
      setSignature('unsupported');
      return;
    }
    if (!secret) {
      setSignature('idle');
      return;
    }
    verify(current.parts, secret)
      .then((valid) => {
        if (!stale) setSignature(valid ? 'valid' : 'invalid');
      })
      .catch(() => {
        if (!stale) setSignature('error');
      });
    return () => {
      stale = true;
    };
  }, [token, secret]);

  const generate = async () => {
    setError(null);
    let payload: unknown;
    try {
      payload = JSON.parse(payloadText);
    } catch {
      setError('O payload não é um JSON válido.');
      return;
    }
    if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
      setError('O payload precisa ser um objeto, tipo { "sub": "42" }.');
      return;
    }
    if (!secret) {
      setError('Coloca um secret pra assinar.');
      return;
    }
    try {
      setToken(await sign(payload as Record<string, unknown>, secret));
    } catch {
      setError('Não consegui assinar. O Web Crypto só funciona em HTTPS ou localhost.');
    }
  };

  // Muda o payload e deixa a assinatura antiga, que é o que dá pra fazer sem o secret
  const tamper = () => {
    if (!decoded?.ok) return;
    const [header, , oldSignature] = decoded.parts;
    setToken(`${header}.${encodeJson({ ...decoded.payload, role: 'admin' })}.${oldSignature}`);
  };

  const exp = decoded?.ok && typeof decoded.payload.exp === 'number' ? decoded.payload.exp * 1000 : null;

  const signatureMessage: Record<Signature, { text: string; className: string }> = {
    idle: { text: 'Cola um token e um secret pra conferir a assinatura.', className: 'text-rc-ink-4' },
    valid: { text: 'Assinatura bate com esse secret.', className: 'text-rc-green' },
    invalid: { text: 'Assinatura NÃO bate. Ou o secret é outro, ou alguém mexeu no token.', className: 'text-rc-red' },
    unsupported: {
      text:
        decoded?.ok && String(decoded.header.alg).toLowerCase() === 'none'
          ? 'alg "none": esse token não tem assinatura nenhuma. O back-end tem que recusar.'
          : 'Aqui eu só verifico HS256. Dá pra ler o conteúdo, mas não conferir a assinatura.',
      className: 'text-rc-amber',
    },
    error: { text: 'Não consegui verificar. Confere se a assinatura é base64url e se a página tá em HTTPS.', className: 'text-rc-amber' },
  };

  return (
    <div className="flex flex-col gap-3">
      <p className="rounded-[11px] border border-rc-amber-border bg-rc-amber-surface p-3.5 text-[14px] leading-[1.6] text-rc-ink-2">
        <strong className="text-rc-amber">O payload não é criptografado.</strong> Quem pegar o token lê tudo que tá dentro, sem secret nenhum. O token e o secret ficam só
        no teu navegador, mas mesmo assim evita colar token de produção em qualquer site.
      </p>

      <div className="grid gap-3 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-3">
          <Panel title="Token">
            <label>
              <span className="sr-only">Token JWT</span>
              <textarea
                value={token}
                onChange={(e) => setToken(e.target.value.replace(/^\s*Bearer\s+/i, '').replace(/\s+/g, ''))}
                rows={6}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                autoComplete="off"
                placeholder="eyJhbGciOiJIUzI1NiIs..."
                className={cn(fieldClasses, 'break-all')}
              />
            </label>
            {decoded?.ok && (
              <p className="mt-2 max-h-32 overflow-y-auto break-all font-mono text-[11.5px] leading-[1.7]" aria-label="Token separado por partes">
                {decoded.parts.map((part, i) => (
                  <span key={i}>
                    {i > 0 && <span className="text-rc-ink">.</span>}
                    <span className={partColors[i]}>{part}</span>
                  </span>
                ))}
              </p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              <Button size="lg" variant="secondary" onClick={tamper} disabled={!decoded?.ok}>
                Virar admin sem o secret
              </Button>
              <Button size="lg" variant="ghost" onClick={() => setToken('')} disabled={!token}>
                Limpar
              </Button>
            </div>
          </Panel>

          <Panel title="Secret (HS256)">
            <label>
              <span className="sr-only">Secret</span>
              <input
                type="text"
                value={secret}
                onChange={(e) => setSecret(e.target.value)}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                autoComplete="off"
                className={fieldClasses}
              />
            </label>
            <p role="status" className={cn('mt-3 text-[14px] leading-[1.55]', signatureMessage[signature].className)}>
              {signatureMessage[signature].text}
            </p>
          </Panel>
        </div>

        <div className="flex min-w-0 flex-col gap-3">
          {decoded && !decoded.ok && (
            <Panel>
              <p role="alert" className="text-[14px] leading-[1.6] text-rc-amber">
                {decoded.error}
              </p>
            </Panel>
          )}
          {decoded?.ok && (
            <>
              <Panel title="Header">
                <Json value={decoded.header} />
              </Panel>
              <Panel title="Payload">
                <Json value={decoded.payload} />
                {now !== null && (
                  <dl className="mt-3 flex flex-col gap-2 border-t border-rc-border pt-3 text-[13px]">
                    {TIME_CLAIMS.map(({ key, label }) => {
                      const value = decoded.payload[key];
                      if (typeof value !== 'number') return null;
                      const date = new Date(value * 1000);
                      return (
                        <div key={key}>
                          <dt className="font-mono text-[11.5px] text-rc-ink-5">{label}</dt>
                          <dd className="text-rc-ink-2">
                            {Number.isNaN(date.getTime()) ? 'data inválida' : `${date.toLocaleString('pt-BR')}, ${relative(date.getTime() - now)}`}
                          </dd>
                        </div>
                      );
                    })}
                  </dl>
                )}
                {now !== null && (
                  <p className={cn('mt-3 text-[13.5px]', exp === null ? 'text-rc-amber' : exp <= now ? 'text-rc-red' : 'text-rc-green')}>
                    {exp === null ? 'Sem exp: pelo token sozinho, ele não vence nunca.' : exp <= now ? 'Token expirado.' : 'O exp ainda não venceu.'}
                  </p>
                )}
              </Panel>
            </>
          )}
        </div>
      </div>

      <Panel title="Gerar um token HS256">
        <label>
          <span className="mb-2 block text-[13.5px] text-rc-ink-3">Payload (JSON)</span>
          <textarea value={payloadText} onChange={(e) => setPayloadText(e.target.value)} rows={8} spellCheck={false} autoCapitalize="off" autoCorrect="off" className={fieldClasses} />
        </label>
        {error && (
          <p role="alert" className="mt-2 text-[13.5px] text-rc-amber">
            {error}
          </p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="lg" onClick={generate}>
            Assinar com o secret
          </Button>
          <Button size="lg" variant="secondary" onClick={() => setPayloadText(JSON.stringify(demoPayload(), null, 2))}>
            Payload de exemplo
          </Button>
        </div>
      </Panel>
    </div>
  );
}
