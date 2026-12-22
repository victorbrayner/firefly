import { WeekSchema } from 'contracts';
import { mentorRequest } from '@/entities/mentor-session';
import { Availability } from './Availability';

export async function MentorAvailabilityPage() {
  return <Availability saved={await mentorRequest('/availability', WeekSchema)} />;
}
