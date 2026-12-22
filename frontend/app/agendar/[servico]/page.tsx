import type { Metadata } from 'next';
import { PickSlotPage } from '@/_pages/pick-slot';

export const metadata: Metadata = { title: 'Escolha o horário' };
export const dynamicParams = false;
export const generateStaticParams = () => [{ servico: 'mentoria' }, { servico: 'aula' }];

export default async function Page({ params }: PageProps<'/agendar/[servico]'>) {
  const { servico } = await params;
  return <PickSlotPage service={servico === 'aula' ? 'aula' : 'mentoria'} />;
}
