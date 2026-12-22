import { BarTable, Columns, Figures, Subtitle } from 'design-system';
import { formatMoney } from '@/shared/lib';
import { PageTitle } from '@/shared/ui';

/* Números fictícios: os de verdade chegam na etapa 3. */
export const MentorReportsPage = () => (
  <>
    <PageTitle>Relatórios</PageTitle>
    <Subtitle>Prévia com números fictícios, só para validar o que vale a pena acompanhar.</Subtitle>
    <Figures
      big
      items={[
        { label: 'Recebido por Pix no mês', value: formatMoney(1225) },
        { label: 'Encontros realizados', value: 38 },
        { label: 'Taxa de faltas', value: '8%' },
      ]}
    />
    <Columns>
      <BarTable
        title="Encontros por tipo"
        rows={[
          ['Mentoria grátis', 19],
          ['Mentoria premium', 11],
          ['Aula particular', 8],
        ]}
      />
      <BarTable
        title="Como ficaram sabendo"
        rows={[
          ['LinkedIn', 14],
          ['Indicação', 8],
          ['Instagram', 5],
          ['YouTube', 3],
        ]}
      />
    </Columns>
  </>
);
