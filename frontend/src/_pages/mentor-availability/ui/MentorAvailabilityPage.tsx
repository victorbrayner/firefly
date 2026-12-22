import { BlockListSchema, WeekSchema } from 'contracts';
import { mentorRequest } from '@/entities/mentor-session';
import { calendar } from '@/shared/lib';
import { Availability } from './Availability';

export async function MentorAvailabilityPage() {
  const [week, blocks] = await Promise.all([
    mentorRequest('/availability', WeekSchema),
    mentorRequest('/blocks', BlockListSchema),
  ]);
  return <Availability saved={{ week, blocks }} today={calendar.today()} />;
}
