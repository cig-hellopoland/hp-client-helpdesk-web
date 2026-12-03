import React from 'react';
import { fireEvent, render } from 'react-testing-library';
import TimeField from './TimeField';

it('shows existing minutes and applies a newly selected time to the same calendar day', () => {
  const onChange = jest.fn();
  const view = render(
    <TimeField date="2026-12-14T11:07" label="Godzina rozpoczęcia" onChange={onChange} />,
  );
  const input = view.getByLabelText('Godzina rozpoczęcia');

  expect(input.type).toBe('time');
  expect(input.value).toBe('11:07');
  fireEvent.change(input, { target: { value: '00:23' } });
  expect(onChange).toHaveBeenCalledWith(new Date(2026, 11, 14, 0, 23));
});

it('keeps the previous time in the model when the native input is cleared', () => {
  const onChange = jest.fn();
  const view = render(
    <TimeField date="2026-12-14T23:59" label="Godzina zakończenia" onChange={onChange} />,
  );

  fireEvent.change(view.getByLabelText('Godzina zakończenia'), { target: { value: '' } });
  expect(onChange).not.toHaveBeenCalled();
});
