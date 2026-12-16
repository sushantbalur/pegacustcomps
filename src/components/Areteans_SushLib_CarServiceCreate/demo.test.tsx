import { act, fireEvent, render, screen } from '@testing-library/react';
import { composeStories } from '@storybook/react';
import '@testing-library/jest-dom';

import * as DemoStories from './demo.stories';
import { callsData } from './demo.stories';
import { filterOptions, initials, splitTitle, toMax, toOptions } from './utils';

const { BaseAreteansSushLibCarServiceCreate, Prefilled, ListError, ReadOnly, MissingFields } = composeStories(DemoStories);

const called = (name: string) => callsData.filter((c) => c.name === name);

beforeEach(() => {
  callsData.length = 0;
});

test('AC1: shows both panels, breadcrumb, two-line title and nothing selected', async () => {
  const { container } = render(<BaseAreteansSushLibCarServiceCreate />);
  expect(await screen.findByRole('navigation', { name: 'Breadcrumb' })).toHaveTextContent('Workshop / Services / New');
  expect(screen.getByRole('heading', { name: 'Create Car Service' })).toBeVisible();
  expect(screen.getByText('0 of 2')).toBeVisible();
  expect(await screen.findByRole('radio', { name: 'VIN KMHEC4A46EU547892' })).toHaveAttribute('aria-checked', 'false');
  expect(screen.getByText('Choose a customer first.')).toBeVisible();
  expect(screen.queryByText('Not selected')).toBeNull();
  expect(screen.getByText('Optional')).toBeVisible();
  // No double-encoded glyphs.
  expect(container.textContent).not.toMatch(/â/);
});

test('AC2: VIN search filters, counts and selects a card with a check', async () => {
  render(<BaseAreteansSushLibCarServiceCreate />);
  expect(await screen.findByText('5 vehicles')).toBeVisible();
  fireEvent.change(screen.getByLabelText('Search by VIN'), { target: { value: 'wba' } });
  expect(screen.getByText('1 vehicle')).toBeVisible();
  expect(screen.queryByRole('radio', { name: 'VIN KMHEC4A46EU547892' })).toBeNull();
  fireEvent.click(screen.getByRole('radio', { name: 'VIN WBADT43452G297186' }));
  expect(screen.getByRole('radio', { name: 'VIN WBADT43452G297186' })).toHaveAttribute('aria-checked', 'true');
  expect(called('updateFieldValue')[0].args).toEqual(['.Vehicle.VehicleIdentificationNumber', 'WBADT43452G297186']);
  expect(screen.getByText('1 of 2')).toBeVisible();
  fireEvent.change(screen.getByLabelText('Search by VIN'), { target: { value: 'zzz' } });
  expect(screen.getByText('No vehicles match this VIN.')).toBeVisible();
});

test('AC3-5: customer pick shows name, loads its contacts as FullName chips, contact optional', async () => {
  render(<BaseAreteansSushLibCarServiceCreate />);
  const customer = await screen.findByRole('radio', { name: 'Takeshi Kobayashi' });
  expect(customer).not.toHaveTextContent('VIN');
  fireEvent.click(customer);
  expect(called('updateFieldValue').map((c) => c.args)).toContainEqual(['.Customer.pyFullName', 'Takeshi Kobayashi']);
  expect(await screen.findByRole('button', { name: 'Customer: Takeshi Kobayashi. Change' })).toBeVisible();
  const contactLoad = called('getData').find((c) => c.args[0] === 'D_CustomerContactList');
  expect((contactLoad?.args[1] as any).dataViewParameters).toEqual({ CustomerID: 'C-1' });
  const chip = await screen.findByRole('radio', { name: 'Hiroshi Tanaka' });
  expect(chip).toHaveTextContent('HT');
  fireEvent.click(chip);
  expect(chip).toHaveAttribute('aria-checked', 'true');
  expect(screen.getAllByText('Hiroshi Tanaka').length).toBeGreaterThan(1);
  expect(screen.getByText('1 of 2')).toBeVisible();
});

test('changing the customer clears the contact', async () => {
  render(<BaseAreteansSushLibCarServiceCreate />);
  fireEvent.click(await screen.findByRole('radio', { name: 'Takeshi Kobayashi' }));
  fireEvent.click(await screen.findByRole('radio', { name: 'Yuki Yamamoto' }));
  fireEvent.click(screen.getByRole('button', { name: 'Customer: Takeshi Kobayashi. Change' }));
  fireEvent.click(await screen.findByRole('radio', { name: 'Aiko Watanabe' }));
  expect(called('updateFieldValue').map((c) => c.args)).toContainEqual(['.Contact.pyGUID', '']);
});

test('AC6: submit with missing fields shows required messages and does not submit', async () => {
  render(<BaseAreteansSushLibCarServiceCreate />);
  fireEvent.click(await screen.findByRole('button', { name: 'Create service' }));
  expect(screen.getByText('Vehicle: Value cannot be blank')).toBeVisible();
  expect(screen.getByText('Customer: Value cannot be blank')).toBeVisible();
  expect(called('finishAssignment')).toHaveLength(0);
});

test('AC6: Ctrl+Enter submits when filled; Esc, Cancel and close cancel', async () => {
  render(<Prefilled />);
  const vin = await screen.findByRole('radio', { name: 'VIN KMHEC4A46EU547892' });
  expect(vin).toHaveAttribute('aria-checked', 'true');
  expect(screen.getByText('2 of 2')).toBeVisible();
  await act(async () => {
    fireEvent.keyDown(vin, { key: 'Enter', ctrlKey: true });
  });
  expect(called('finishAssignment')[0].args).toEqual(['app/primary_1']);
  fireEvent.keyDown(vin, { key: 'Escape' });
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  fireEvent.click(screen.getByRole('button', { name: 'Close without creating' }));
  expect(called('cancelCreateStageAssignment')).toHaveLength(3);
});

test('list error offers Retry', async () => {
  render(<ListError />);
  const retries = await screen.findAllByRole('button', { name: 'Retry' });
  fireEvent.click(retries[0]);
  expect(called('getData').length).toBeGreaterThan(2);
});

test('read-only shows a summary', async () => {
  render(<ReadOnly />);
  expect(await screen.findByText('KMHEC4A46EU547892')).toBeVisible();
  expect(screen.queryByRole('button', { name: 'Create service' })).toBeNull();
});

test('missing children shows guidance', () => {
  render(<MissingFields />);
  expect(screen.getByText('Add the Vehicle, Customer and Contact fields to the Fields region.')).toBeVisible();
});

test('utils map, filter, clamp, initials and title', () => {
  expect(toOptions(undefined, 'a', ['b'])).toEqual([]);
  expect(toOptions({ data: { data: [{ a: '1' }] } }, 'a', ['b'])).toEqual([{ id: '1', name: '1' }]);
  expect(toOptions({ data: { data: [{ a: '1', FullName: 'N' }] } }, 'a', ['pyFullName', 'FullName'])).toEqual([{ id: '1', name: 'N' }]);
  expect(filterOptions([{ id: 'X1', name: 'n' }], ' x ')).toHaveLength(1);
  expect(toMax('abc')).toBe(10);
  expect(toMax('3')).toBe(3);
  expect(initials('Hiroshi Tanaka')).toBe('HT');
  expect(initials('Cher')).toBe('CH');
  expect(splitTitle('Create Car Service')).toEqual(['Create', 'Car Service']);
  expect(splitTitle('Service')).toEqual(['', 'Service']);
});
