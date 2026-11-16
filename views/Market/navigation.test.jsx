import React from 'react';
import { render } from 'react-testing-library';

jest.mock('views/Market/SightEvents/SightEventEdit', () => {
  const React = jest.requireActual('react');
  return props => React.createElement('input', { defaultValue: props.itemId || props.sightId || 'new' });
});
jest.mock('views/Market/Sights/SightEdit', () => {
  const React = jest.requireActual('react');
  return props => React.createElement('input', { defaultValue: props.itemId || props.partnerId || 'new' });
});
jest.mock('views/Market/Categories/CategoriesEdit', () => {
  const React = jest.requireActual('react');
  return props => React.createElement('input', { defaultValue: props.itemId || 'new' });
});
jest.mock('views/Market/Tags/TagsEdit', () => {
  const React = jest.requireActual('react');
  return props => React.createElement('input', { defaultValue: props.itemId || 'new' });
});

it.each(['sight-events', 'sights', 'categories', 'tags'])('resets local form state when changing %s records and entering create', (resource) => {
  const Edit = require(`../../pages/market/${resource}/edit`).default;
  const Create = require(`../../pages/market/${resource}/create`).default;
  const view = render(<Edit itemId={1} />);
  expect(view.container.querySelector('input').value).toBe('1');
  view.rerender(<Edit itemId={2} />);
  expect(view.container.querySelector('input').value).toBe('2');
  view.rerender(<Create />);
  expect(view.container.querySelector('input').value).toBe('new');
  view.rerender(<Edit itemId={1} />);
  expect(view.container.querySelector('input').value).toBe('1');
});

it.each([['sight-events', 'sightId'], ['sights', 'partnerId']])('resets a new %s form when its parent changes', (resource, parent) => {
  const Create = require(`../../pages/market/${resource}/create`).default;
  const view = render(<Create {...{ [parent]: 1 }} />);
  view.rerender(<Create {...{ [parent]: 2 }} />);
  expect(view.container.querySelector('input').value).toBe('2');
});
