import type { Metadata } from 'next';
import ToolShell from '@/components/ferramentas/ToolShell';
import JwtTool from '@/components/ferramentas/JwtTool';

export const metadata: Metadata = {
  title: 'JWT decoder online: decodificar, gerar e verificar HS256',
  description:
    'JWT decoder em português que roda no seu navegador: veja header, payload e exp, gere e verifique tokens HS256. O token não sai do seu computador.',
  alternates: { canonical: '/ferramentas/jwt' },
};

export default function Page() {
  return (
    <ToolShell
      title="JWT decoder: abrir, gerar e verificar"
      lead="Aquele textão que começa com eyJ e vai no header das requisições... cê já abriu pra ver o que tem dentro?"
      source="ferramenta_jwt"
      post={{ slug: 'voce-realmente-sabe-como-o-jwt-funciona', label: 'Você realmente sabe como o JWT funciona?' }}
      explanation={
        <>
          <h2>O que tá acontecendo aqui</h2>
          <p>
            Depois do login, o servidor precisa de um jeito de saber que é você nas próximas requisições. Um deles é te entregar um crachá com os teus dados e uma assinatura
            no fim. Esse crachá é o <strong>JWT</strong>.
          </p>
          <p>
            São três pedaços separados por ponto. Header e payload são só JSON em <strong>base64url</strong>, que é um formato de escrita e não protege nada, então senha e dado
            sensível não entram ali.
          </p>
          <p>
            O que protege é o terceiro pedaço. No <strong>HS256</strong> ele é calculado em cima dos outros dois usando um secret que só o servidor deveria ter. Aperta em
            "Virar admin sem o secret" e olha a assinatura quebrar. Só adianta se o teu back-end conferir a assinatura de verdade, além do <strong>exp</strong>, porque
            decodificar qualquer um decodifica.
          </p>
          <p>O secret de exemplo é público (tá escrito na tela), então não vai usar ele em lugar nenhum.</p>
        </>
      }
    >
      <JwtTool />
    </ToolShell>
  );
}
