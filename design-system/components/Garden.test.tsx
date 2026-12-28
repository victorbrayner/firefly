import { render } from '@testing-library/react';
import { Grass } from './Garden';

it('gives each patch of grass its own drawing, so it takes the colours around it', () => {
  const { container } = render(
    <>
      <Grass layer="far" height={132} />
      <Grass layer="far" height={132} />
    </>
  );
  const ids = [...container.querySelectorAll('pattern')].map(({ id }) => id);
  expect(new Set(ids).size).toBe(2);
  const fills = [...container.querySelectorAll('rect')].map((rect) => rect.getAttribute('fill'));
  expect(fills).toEqual(ids.map((id) => `url(#${id})`));
});
