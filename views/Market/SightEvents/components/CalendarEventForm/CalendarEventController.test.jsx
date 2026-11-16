import React from 'react';
import { render, fireEvent } from 'react-testing-library';
import { CalendarEventController } from './CalendarEventController';

it('keeps the end-date mode consistent when recurrence is disabled and enabled again', () => {
  let current;
  const view = render(<CalendarEventController
    fetchTicketDefinitions={jest.fn()} ticketDefinitionsList={[]}
    formData={{ startDate: '2026-12-04T10:00', endDate: '2026-12-04T11:00',
      frequencyData: { frequencyType: 'DAILY', endDate: '2027-03-04T23:59' } }}
  >{(state) => {
    current = state;
    return <div>
      <button onClick={() => state.handleFrequencyDataChange(null, 'NONE')}>None</button>
      <button onClick={() => state.handleFrequencyDataChange({ frequencyType: 'DAILY', frequency: 1 }, 'DAILY')}>Daily</button>
      <button onClick={() => state.handleFrequencyEndDateTypeChange({ target: { value: 'SINGLE' } })}>Until</button>
    </div>;
  }}</CalendarEventController>);
  expect(current.frequencyEndDateType).toBe('SINGLE');
  fireEvent.click(view.getByText('None'));
  fireEvent.click(view.getByText('Daily'));
  expect(current.frequencyEndDateType).toBe('NONE');
  expect(current.formData.frequencyData.endDate).toBeUndefined();
  fireEvent.click(view.getByText('Until'));
  expect(current.frequencyEndDateType).toBe('SINGLE');
  expect(current.formData.frequencyData.endDate).toBe('2027-03-04T23:59');
});

function mountController(formData) {
  let current;
  let action;
  const view = render(<CalendarEventController formData={formData}
    fetchTicketDefinitions={jest.fn()} ticketDefinitionsList={[]}>
    {(state) => { current = state; return <button onClick={() => action(current)}>Run</button>; }}
  </CalendarEventController>);
  return { state: () => current, run: (callback) => { action = callback; fireEvent.click(view.getByText('Run')); } };
}

it.each([
  [{ frequencyType: 'DAILY', frequency: 3 }, 'CUSTOM'],
  [{ frequencyType: 'MONTHLY', frequency: 1 }, 'CUSTOM'],
  [{ frequencyType: 'WEEKLY', frequency: 2, daysOfWeek: [1, 2, 3, 4, 5] }, 'CUSTOM'],
  [{ frequencyType: 'DAILY', frequency: 1 }, 'DAILY'],
])('shows the correct recurrence editor for %j', (frequencyData, expected) => {
  const controller = mountController({ frequencyData });
  expect(controller.state().frequencyType).toBe(expected);
  expect(controller.state().formData.frequencyData).toEqual(frequencyData);
});

it('initializes a missing end time on the selected future day', () => {
  const controller = mountController({ startDate: '2030-12-04T10:00' });
  expect(controller.state().formData.endDate).toBe('2030-12-04T11:00');
});

it('moves a multi-day pool and entry dates by the same calendar offset', () => {
  const controller = mountController({
    startDate: '2030-01-31T10:00', endDate: '2030-02-02T11:00',
    entryStartDate: '2030-01-29T09:00', entryEndDate: '2030-02-02T11:00',
  });
  controller.run(state => state.handlePoolDateChange({ target: { value: new Date(2030, 2, 10, 10) } }));
  expect(controller.state().formData).toMatchObject({
    startDate: '2030-03-10T10:00', endDate: '2030-03-12T11:00',
    entryStartDate: '2030-03-08T09:00', entryEndDate: '2030-03-12T11:00',
  });
});

it('preserves selected monthly days when changing the interval and drops them when switching to weekly', () => {
  const controller = mountController({ frequencyData: {
    frequencyType: 'MONTHLY', frequency: 1, daysOfMonth: [5, 20], endDate: '2030-12-31T23:59',
  } });
  controller.run(state => state.handleFrequencyDataChange({ frequency: 2 }));
  expect(controller.state().formData.frequencyData).toMatchObject({
    frequencyType: 'MONTHLY', frequency: 2, daysOfMonth: [5, 20], endDate: '2030-12-31T23:59',
  });
  controller.run(state => state.handleFrequencyDataChange({ frequencyType: 'WEEKLY', daysOfWeek: [2] }));
  expect(controller.state().formData.frequencyData.daysOfMonth).toBeUndefined();
  expect(controller.state().formData.frequencyData.daysOfWeek).toEqual([2]);
});

it('does not replace a required pool time with an empty or invalid picker value', () => {
  const controller = mountController({ startDate: '2030-12-04T10:00', endDate: '2030-12-04T11:00' });
  controller.run(state => state.handleDateChange({ target: { name: 'startDate', value: null } }));
  controller.run(state => state.handleDateChange({ target: { name: 'endDate', value: new Date(NaN) } }));
  expect(controller.state().formData.startDate).toBe('2030-12-04T10:00');
  expect(controller.state().formData.endDate).toBe('2030-12-04T11:00');
});
