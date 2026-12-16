// @ts-nocheck
import type { Meta, StoryObj } from '@storybook/react';

import AreteansSushLibCarServiceCreate from './index';
import { configProps, contactRows, customerRows, fieldsRaw, vehicleRows } from './mock';

/** Stands in for the platform's region element; the template reads only its getPConnect prop. */
const RegionStub = () => null;

/** Records every platform call so tests can assert on them. */
export const callsData: { name: string; args: unknown[] }[] = [];

interface FakeOptions {
  values?: Record<string, string>;
  failLists?: boolean;
  noFields?: boolean;
}

/** Builds the props a Constellation view would pass, with a fake PConnect and PCore. */
export const makePropsData = ({ values = {}, failLists = false, noFields = false }: FakeOptions = {}) => {
  const record =
    (name: string, result?: unknown) =>
    (...args: unknown[]) => {
      callsData.push({ name, args });
      return result;
    };
  const actions = {
    updateFieldValue: record('updateFieldValue'),
    triggerFieldChange: record('triggerFieldChange'),
    finishAssignment: (...args: unknown[]) => {
      callsData.push({ name: 'finishAssignment', args });
      return Promise.resolve();
    },
    cancelCreateStageAssignment: (...args: unknown[]) => {
      callsData.push({ name: 'cancelCreateStageAssignment', args });
      return Promise.resolve();
    },
  };
  const rows: Record<string, unknown[]> = {
    D_VehicleList: vehicleRows,
    D_CustomerList: customerRows,
    D_CustomerContactList: contactRows,
  };
  window.PCore = {
    getLocaleUtils: () => ({ getLocaleValue: (text: string) => text }),
    getDataApiUtils: () => ({
      getData: (dataPage: string, payload: unknown) => {
        callsData.push({ name: 'getData', args: [dataPage, payload] });
        return failLists ? Promise.reject(new Error('fail')) : Promise.resolve({ data: { data: rows[dataPage] ?? [] } });
      },
    }),
  };
  const fieldPConn = (field: { label: string; value: string }) => ({
    getRawMetadata: () => ({ type: 'ObjectReference', config: { value: field.value } }),
    getConfigProps: () => ({ label: field.label }),
    resolveConfigProps: (p: unknown) => p,
    getActionsApi: () => actions,
    getValidationApi: () => ({ validate: () => ({ status: false, message: `${field.label}: Value cannot be blank` }) }),
  });
  const region = {
    getRawMetadata: () => ({ name: 'Fields' }),
    getChildren: () => (noFields ? [] : fieldsRaw.map((f) => ({ getPConnect: () => fieldPConn(f) }))),
  };
  return {
    ...configProps,
    getPConnect: () => ({
      getContextName: () => 'app/primary_1',
      getLocaleRuleName: () => undefined,
      getValue: (path: string) => values[path],
      getActionsApi: () => actions,
    }),
    children: [<RegionStub key='Fields' getPConnect={() => region} />],
  };
};

const meta: Meta<typeof AreteansSushLibCarServiceCreate> = {
  title: 'AreteansSushLibCarServiceCreate',
  component: AreteansSushLibCarServiceCreate,
  excludeStories: /.*Data$/,
  argTypes: {
    label: { control: 'text' },
    vehicleDataPage: { control: 'text' },
    customerDataPage: { control: 'text' },
    contactDataPage: { control: 'text' },
    maxResults: { control: 'number' },
    getPConnect: { table: { disable: true } },
  },
  parameters: { type: 'Form' },
};

export default meta;
type Story = StoryObj<typeof AreteansSushLibCarServiceCreate>;

export const BaseAreteansSushLibCarServiceCreate: Story = {
  render: (args) => <AreteansSushLibCarServiceCreate {...makePropsData()} {...args} />,
};

export const Prefilled: Story = {
  render: (args) => (
    <AreteansSushLibCarServiceCreate
      {...makePropsData({
        values: {
          '.Vehicle.VehicleIdentificationNumber': 'KMHEC4A46EU547892',
          '.Customer.CustomerID': 'C-1',
          '.Customer.pyFullName': 'Takeshi Kobayashi',
        },
      })}
      {...args}
    />
  ),
};

export const ListError: Story = {
  render: (args) => <AreteansSushLibCarServiceCreate {...makePropsData({ failLists: true })} {...args} />,
};

export const ReadOnly: Story = {
  render: (args) => (
    <AreteansSushLibCarServiceCreate
      {...makePropsData({ values: { '.Vehicle.VehicleIdentificationNumber': 'KMHEC4A46EU547892' } })}
      {...args}
      readOnly
    />
  ),
};

export const MissingFields: Story = {
  render: (args) => <AreteansSushLibCarServiceCreate {...makePropsData({ noFields: true })} {...args} />,
};
