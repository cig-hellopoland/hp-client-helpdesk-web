import React from 'react';
import { render, fireEvent } from 'react-testing-library';
import DateTimePicker from './DateTimePicker';

it.each([null, 'Invalid Date'])('allows entering a date when initial value is %s', (date) => {
  const onChange = jest.fn();
  const view = render(<DateTimePicker date={date} onChange={onChange} fullDay
    DatePickerProps={{ minDate: '2026-12-04', disablePast: false }} />);
  expect(view.queryByText('Data jest wcześniejsza niż dozwolona')).toBeNull();
  fireEvent.change(view.container.querySelector('input'), { target: { value: '2026-12-20' } });
  const value = onChange.mock.calls[0][0].target.value;
  expect(Number.isNaN(value.getTime())).toBe(false);
  expect(value.getFullYear()).toBe(2026);
  expect(value.getMonth()).toBe(11);
  expect(value.getDate()).toBe(20);
});

it('preserves time when changing a valid date and still reports dates below the minimum', () => {
  const onChange = jest.fn();
  const view = render(<DateTimePicker date="2026-12-03T18:45" onChange={onChange} fullDay
    DatePickerProps={{ minDate: '2026-12-04', disablePast: false }} />);
  expect(view.getByText('Data jest wcześniejsza niż dozwolona')).toBeTruthy();
  fireEvent.change(view.container.querySelector('input'), { target: { value: '2026-12-20' } });
  const value = onChange.mock.calls[0][0].target.value;
  expect(value.getHours()).toBe(18);
  expect(value.getMinutes()).toBe(45);
});
