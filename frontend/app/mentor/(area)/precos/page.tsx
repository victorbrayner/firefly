import type { Metadata } from 'next';
import { mentorOnly } from '@/_app/guards';
import { MentorPricesPage } from '@/_pages/mentor-prices';

export default mentorOnly(MentorPricesPage);
export const metadata: Metadata = { title: 'Preços' };
