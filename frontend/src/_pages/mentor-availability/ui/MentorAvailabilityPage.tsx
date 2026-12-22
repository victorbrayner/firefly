import { BlockListSchema, ReleasedMonthsSchema, WeekSchema } from 'contracts';
import { mentorRequest } from '@/entities/mentor-session';
import { calendar } from '@/shared/lib';
import { Availability } from './Availability';

export async function MentorAvailabilityPage() {
  const [week, blocks, released] = await Promise.all([
    mentorRequest('/availability', WeekSchema),
    mentorRequest('/blocks', BlockListSchema),
    mentorRequest('/releases', ReleasedMonthsSchema),
  ]);
  return <Availability saved={{ week, blocks, released }} today={calendar.today()} />;
}
