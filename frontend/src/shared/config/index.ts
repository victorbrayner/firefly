export const CONTACT_EMAIL = 'victor@brayner.dev';
export const INSTAGRAM_URL = 'https://www.instagram.com/victorbrynr';
export const LINKEDIN_URL = 'https://www.linkedin.com/in/victorbrayner';

export const routes = {
  home: '/',
  privacy: '/privacidade',
  pick: (service: 'mentoria' | 'aula') => `/agendar/${service}`,
  form: '/agendar/dados',
  pix: '/agendar/pix',
  notice: '/agendar/aviso',
  meeting: (id: number | string) => `/encontro/${id}`,
  meetingDone: (id: number | string) => `/encontro/${id}/pronto`,
  meetingMove: (id: number | string) => `/encontro/${id}/horario`,
  meetingEmail: (id: number) => `/encontro/${id}/email`,
  mentor: '/mentor',
  mentorLogin: '/mentor/entrar',
  mentorCalendar: '/mentor/google',
  mentorHours: '/mentor/horarios',
  mentorStudents: '/mentor/alunos',
  mentorPrices: '/mentor/precos',
  mentorReports: '/mentor/relatorios',
} as const;
