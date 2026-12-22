import { Tag } from 'design-system';
import { formatMoney } from '@/shared/lib';
import { KIND_NAMES, type Meeting } from '../model/meeting';

export const KindTag = ({ meeting: { kind, price } }: { meeting: Meeting }) => (
  <Tag premium={kind === 'premium'}>
    {KIND_NAMES[kind]}
    {price ? `, ${formatMoney(price)}` : ''}
  </Tag>
);
