import { sessionOf } from './session';

const id = '7f1c2c3e-52a5-4d0e-9d39-0c8f6f2f6a11';
const form = {
  name: ' Ana ',
  email: 'Ana@example.com ',
  stage: 'Júnior',
  firstTime: 'Não',
  source: 'YouTube',
  motivation: '  ',
};

it('turns the checked form into what the API expects', () => {
  expect(sessionOf(id, Date.UTC(2027, 0, 8, 12), form)).toEqual({
    id,
    start: '2027-01-08T12:00:00.000Z',
    name: 'Ana',
    email: 'ana@example.com',
    answers: { stage: 'Júnior', firstTime: false, source: 'YouTube' },
  });
});
