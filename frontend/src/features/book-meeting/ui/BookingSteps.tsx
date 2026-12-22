import { Steps } from 'design-system';

type Step = 'Horário' | 'Seus dados' | 'Pix' | 'Pronto';
const FREE: Step[] = ['Horário', 'Seus dados', 'Pronto'];
const PAID: Step[] = ['Horário', 'Seus dados', 'Pix', 'Pronto'];

export const BookingSteps = ({ current, paid }: { current: Step; paid: boolean }) => (
  <Steps items={paid ? PAID : FREE} current={current} />
);
