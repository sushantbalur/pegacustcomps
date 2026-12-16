import { isValidElement, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode, RefObject } from 'react';
import {
  Avatar,
  Button,
  Card,
  CardContent,
  CardHeader,
  FieldValueList,
  Flex,
  Grid,
  Input,
  KeyboardShortcut,
  Progress,
  RadioCheck,
  RadioCheckGroup,
  Status,
  Text,
  withConfiguration,
} from '@pega/cosmos-react-core';

import type { PConnFieldProps } from '../shared/PConnProps';
import '../shared/create-nonce';
import { filterOptions, siblingPath, toMax, toOptions, toPropertyPath, type Option } from './utils';
import StyledAreteansSushLibCarServiceCreateWrapper, { CarIllustration, ProgressRing } from './styles';

interface AreteansSushLibCarServiceCreateProps extends PConnFieldProps {
  children: any;
  vehicleDataPage?: string;
  customerDataPage?: string;
  contactDataPage?: string;
  maxResults?: number | string;
}

type LoadStatus = 'loading' | 'error' | 'ready';
type Key = 'vehicle' | 'customer' | 'contact';
interface ListState {
  status: LoadStatus;
  options: Option[];
}

const PAGING = { paging: { pageNumber: 1, pageSize: 500 } };
const EMPTY: ListState = { status: 'loading', options: [] };

/** Localizes a string through the platform; falls back to the English text. */
const t = (text: string, localeReference?: string): string =>
  PCore.getLocaleUtils().getLocaleValue(text, 'Generic', localeReference) || text;

const fill = (text: string, ...args: (string | number)[]): string =>
  args.reduce<string>((acc, arg, i) => acc.replace(`{${i}}`, String(arg)), text);

/** Loads a list once and filters on the client (the data pages are not queryable). */
function useList(dataPage: string | undefined, context: string, params: Record<string, string> | null, idField: string) {
  const [state, setState] = useState<ListState>(EMPTY);
  const [attempt, setAttempt] = useState(0);
  const paramsKey = JSON.stringify(params);
  const enabled = params !== null;
  const paramsRef = useRef(params);
  paramsRef.current = params;

  useEffect(() => {
    if (!dataPage || !enabled) {
      setState({ status: 'ready', options: [] });
      return undefined;
    }
    let isMounted = true;
    setState((prev) => ({ ...prev, status: 'loading' }));
    const payload = paramsRef.current && Object.keys(paramsRef.current).length ? { ...PAGING, dataViewParameters: paramsRef.current } : PAGING;
    PCore.getDataApiUtils()
      .getData(dataPage, payload, context)
      .then((response: unknown) => {
        if (isMounted) setState({ status: 'ready', options: toOptions(response, idField, 'pyFullName') });
      })
      .catch(() => {
        if (isMounted) setState({ status: 'error', options: [] });
      });
    return () => {
      isMounted = false;
    };
  }, [dataPage, context, paramsKey, enabled, idField, attempt]);

  return { ...state, retry: () => setAttempt((n) => n + 1) };
}

function AreteansSushLibCarServiceCreate(props: AreteansSushLibCarServiceCreateProps) {
  const {
    children,
    getPConnect,
    label = 'Create Car Service',
    readOnly,
    displayMode,
    vehicleDataPage = 'D_VehicleList',
    customerDataPage = 'D_CustomerList',
    contactDataPage = 'D_CustomerContactList',
    maxResults,
  } = props;

  const pConn = getPConnect();
  const context = pConn.getContextName();
  const localeReference = pConn.getLocaleRuleName();
  const L = (text: string) => t(text, localeReference);
  const max = toMax(maxResults);
  const isReadOnly = readOnly === true || displayMode === 'DISPLAY_ONLY';

  // The Fields region holds the three ObjectReference children in the order Vehicle, Customer, Contact.
  const fields = useMemo(() => {
    const regions = [children].flat(Infinity).filter(isValidElement) as any[];
    const region =
      regions.find((r) => r.props.getPConnect().getRawMetadata()?.name === 'Fields') ?? regions[0];
    const kids = region ? region.props.getPConnect().getChildren() ?? [] : [];
    return kids.slice(0, 3).map((kid: any) => {
      const child = kid.getPConnect();
      const config = child.getRawMetadata()?.config ?? {};
      const resolved = child.resolveConfigProps(child.getConfigProps()) as Record<string, unknown>;
      return { pConn: child, path: toPropertyPath(config.value), label: String(resolved.label ?? '') };
    });
  }, [children]);

  const [vehicleField, customerField, contactField] = fields;
  const pathOf = (k: Key) => ({ vehicle: vehicleField, customer: customerField, contact: contactField })[k]?.path ?? '';
  const readValue = (path: string) => (path ? String(pConn.getValue(path) ?? '') : '');

  const [selected, setSelected] = useState<Record<Key, Option | null>>(() => {
    const read = (k: Key, withName: boolean): Option | null => {
      const id = readValue(pathOf(k));
      if (!id) return null;
      return { id, name: withName ? readValue(siblingPath(pathOf(k), 'pyFullName')) || id : id };
    };
    return { vehicle: read('vehicle', false), customer: read('customer', true), contact: read('contact', true) };
  });
  const [vinQuery, setVinQuery] = useState('');
  const [customerQuery, setCustomerQuery] = useState('');
  const [changingCustomer, setChangingCustomer] = useState(false);
  const [errors, setErrors] = useState<Partial<Record<Key, string>>>({});
  const [submitError, setSubmitError] = useState('');
  const [busy, setBusy] = useState(false);
  const inFlightRef = useRef(false);
  const vehicleRef = useRef<HTMLElement>(null);
  const customerRef = useRef<HTMLElement>(null);

  const vehicles = useList(vehicleDataPage, context, {}, 'VehicleIdentificationNumber');
  const customers = useList(customerDataPage, context, {}, 'CustomerID');
  const contactParams = selected.customer ? { CustomerID: selected.customer.id } : null;
  const contacts = useList(contactDataPage, context, contactParams, 'pyGUID');

  const vinMatches = useMemo(() => filterOptions(vehicles.options, vinQuery), [vehicles.options, vinQuery]);
  const customerMatches = useMemo(() => filterOptions(customers.options, customerQuery), [customers.options, customerQuery]);

  const write = useCallback(
    (k: Key, option: Option | null) => {
      const field = { vehicle: vehicleField, customer: customerField, contact: contactField }[k];
      if (!field?.path) return;
      const actions = field.pConn.getActionsApi();
      actions.updateFieldValue(field.path, option?.id ?? '');
      if (k !== 'vehicle') actions.updateFieldValue(siblingPath(field.path, 'pyFullName'), option?.name ?? '');
      actions.triggerFieldChange(field.path, option?.id ?? '');
    },
    [vehicleField, customerField, contactField],
  );

  const choose = (k: Key, option: Option | null) => {
    // A new customer invalidates the contact; the server defaults it to the primary contact.
    const clearContact = k === 'customer' && selected.customer?.id !== option?.id && selected.contact !== null;
    setSelected((prev) => ({ ...prev, [k]: option, ...(clearContact ? { contact: null } : {}) }));
    if (clearContact) write('contact', null);
    write(k, option);
    if (option) setErrors((prev) => ({ ...prev, [k]: undefined }));
    if (k === 'customer') setChangingCustomer(false);
  };

  const done = (selected.vehicle ? 1 : 0) + (selected.customer ? 1 : 0);
  const progressText = fill(L('{0} of {1} required fields done'), done, 2);

  const submit = () => {
    if (inFlightRef.current) return;
    const missing: Partial<Record<Key, string>> = {};
    (['vehicle', 'customer'] as Key[]).forEach((k) => {
      if (!selected[k]) {
        const field = k === 'vehicle' ? vehicleField : customerField;
        const result = field?.pConn.getValidationApi().validate('', field.path);
        missing[k] = result?.message || fill(L('{0} is required'), field?.label || L(k === 'vehicle' ? 'Vehicle' : 'Customer'));
      }
    });
    setErrors(missing);
    if (missing.vehicle || missing.customer) {
      (missing.vehicle ? vehicleRef : customerRef).current?.querySelector('input')?.focus();
      return;
    }
    inFlightRef.current = true;
    setBusy(true);
    setSubmitError('');
    pConn
      .getActionsApi()
      .finishAssignment(context)
      .catch(() => setSubmitError(L('The service could not be created. Check the messages and try again.')))
      .finally(() => {
        inFlightRef.current = false;
        setBusy(false);
      });
  };

  const cancel = () => {
    pConn.getActionsApi().cancelCreateStageAssignment(context);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      submit();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      cancel();
    }
  };

  const listState = (list: ListState & { retry: () => void }, matches: Option[], emptyText: string): ReactNode => {
    if (list.status === 'loading') return <Progress placement='inline' message={L('Loading')} />;
    if (list.status === 'error')
      return (
        <Flex container={{ alignItems: 'center', gap: 1 }}>
          <Text status='error'>{L('The list could not be loaded.')}</Text>
          <Button variant='secondary' compact onClick={list.retry}>
            {L('Retry')}
          </Button>
        </Flex>
      );
    if (!matches.length) return <Text variant='secondary'>{emptyText}</Text>;
    return null;
  };

  const optionGroup = (k: Key, groupLabel: string, options: Option[], groupRef?: RefObject<HTMLElement>, avatar = false) => (
    <RadioCheckGroup
      ref={groupRef}
      label={groupLabel}
      labelHidden
      name={`${context}-${k}`}
      variant='card'
      required={k !== 'contact'}
      status={errors[k] ? 'error' : undefined}
      info={errors[k]}
      onClear={selected[k] ? () => choose(k, null) : undefined}
    >
      {options.map((o) => (
        <RadioCheck
          key={o.id}
          type='radio'
          value={o.id}
          checked={selected[k]?.id === o.id}
          onChange={() => choose(k, o)}
          aria-label={k === 'vehicle' ? fill(L('VIN {0}'), o.id) : o.name}
          label={
            <Flex container={{ alignItems: 'center', gap: 1 }}>
              {avatar ? <Avatar name={o.name} size='s' /> : <Status variant='info'>{L('VIN')}</Status>}
              <Text className={k === 'vehicle' ? 'mono' : undefined}>{o.name}</Text>
              {selected[k]?.id === o.id && <Status variant='success'>{L('Selected')}</Status>}
            </Flex>
          }
        />
      ))}
    </RadioCheckGroup>
  );

  const vehicleLabel = vehicleField?.label || L('Vehicle');
  const customerLabel = customerField?.label || L('Customer');
  const contactLabel = contactField?.label || L('Contact');

  if (!fields.length) {
    return (
      <StyledAreteansSushLibCarServiceCreateWrapper>
        <Text status='error'>{L('Add the Vehicle, Customer and Contact fields to the Fields region.')}</Text>
      </StyledAreteansSushLibCarServiceCreateWrapper>
    );
  }

  if (isReadOnly) {
    return (
      <StyledAreteansSushLibCarServiceCreateWrapper>
        <FieldValueList
          fields={[
            { id: 'vehicle', name: vehicleLabel, value: selected.vehicle?.name || '' },
            { id: 'customer', name: customerLabel, value: selected.customer?.name || '' },
            { id: 'contact', name: contactLabel, value: selected.contact?.name || '' },
          ]}
        />
      </StyledAreteansSushLibCarServiceCreateWrapper>
    );
  }

  const checklist: { k: Key; text: string; optional?: boolean }[] = [
    { k: 'vehicle', text: vehicleLabel },
    { k: 'customer', text: customerLabel },
    { k: 'contact', text: contactLabel, optional: true },
  ];

  return (
    <StyledAreteansSushLibCarServiceCreateWrapper>
      {/* Keyboard shortcuts apply while focus is inside the screen. */}
      <div className='frame' onKeyDown={onKeyDown}>
        <Flex className='panel' container={{ direction: 'column', gap: 2 }}>
          <span className='chip'>{L('New request')}</span>
          <Text variant='h2' as='h2'>
            {L(label)}
          </Text>
          <Text>{L('Pick the vehicle by VIN, then link the customer and a contact person.')}</Text>
          <Flex container={{ alignItems: 'center', gap: 2 }}>
            <ProgressRing $value={done / 2} aria-hidden='true' />
            <Text aria-live='polite'>{progressText}</Text>
          </Flex>
          <ol className='checklist'>
            {checklist.map(({ k, text, optional }, i) => (
              <li key={k} className={selected[k] ? 'is-done' : undefined}>
                <span className='step' aria-hidden='true'>
                  {selected[k] ? 'âœ“' : i + 1}
                </span>
                <span>
                  <Text>{text}</Text>
                  <Text className='sub'>
                    {selected[k]?.name || (optional ? L('Optional') : L('Not selected'))}
                  </Text>
                </span>
              </li>
            ))}
          </ol>
          <CarIllustration aria-hidden='true' viewBox='0 0 200 60'>
            <path className='body' d='M20 40 L45 22 Q100 8 150 22 L185 32 Q190 40 185 44 L20 44 Z' />
            <circle className='wheel' cx='55' cy='45' r='9' />
            <circle className='wheel' cx='150' cy='45' r='9' />
          </CarIllustration>
        </Flex>

        <Flex className='main' container={{ direction: 'column', gap: 2 }}>
          <Flex container={{ justify: 'between', alignItems: 'center' }}>
            <Text variant='secondary'>{L('Workshop / Services / New')}</Text>
            <Button variant='secondary' compact onClick={cancel} aria-label={L('Close without creating')}>
              {'âœ•'}
            </Button>
          </Flex>

          <Grid container={{ cols: 'repeat(auto-fit, minmax(min(100%, 18rem), 1fr))', gap: 2 }}>
            <Card>
              <CardHeader>
                <Text variant='h3' as='h3'>
                  {vehicleLabel} *
                </Text>
              </CardHeader>
              <CardContent>
                <Flex container={{ direction: 'column', gap: 1 }}>
                  <Flex container={{ alignItems: 'end', gap: 1 }}>
                    <Input
                      label={L('Search by VIN')}
                      placeholder={L('Type a VIN')}
                      value={vinQuery}
                      onChange={(e) => setVinQuery(e.target.value)}
                    />
                    {vehicles.status === 'ready' && (
                      <Status variant='info' aria-live='polite'>
                        {fill(L(vinMatches.length === 1 ? '{0} vehicle' : '{0} vehicles'), vinMatches.length)}
                      </Status>
                    )}
                  </Flex>
                  {listState(vehicles, vinMatches, L('No vehicles match this VIN.'))}
                  {optionGroup('vehicle', vehicleLabel, vinMatches.slice(0, max), vehicleRef)}
                </Flex>
              </CardContent>
            </Card>

            <Flex container={{ direction: 'column', gap: 2 }}>
              <Card>
                <CardHeader>
                  <Text variant='h3' as='h3'>
                    {customerLabel} *
                  </Text>
                </CardHeader>
                <CardContent>
                  {selected.customer && !changingCustomer ? (
                    <Flex container={{ alignItems: 'center', gap: 1, justify: 'between' }}>
                      <Flex container={{ alignItems: 'center', gap: 1 }}>
                        <Text>{selected.customer.name}</Text>
                        <Status variant='success'>{L('Selected')}</Status>
                      </Flex>
                      <Button variant='secondary' compact onClick={() => setChangingCustomer(true)}>
                        {L('Change')}
                      </Button>
                    </Flex>
                  ) : (
                    <Flex container={{ direction: 'column', gap: 1 }}>
                      <Input
                        label={L('Search customers')}
                        value={customerQuery}
                        onChange={(e) => setCustomerQuery(e.target.value)}
                      />
                      {listState(customers, customerMatches, L('No customers match.'))}
                      {optionGroup('customer', customerLabel, customerMatches.slice(0, max), customerRef)}
                    </Flex>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <Text variant='h3' as='h3'>
                    {fill(L('{0} (optional)'), contactLabel)}
                  </Text>
                </CardHeader>
                <CardContent>
                  {selected.customer ? (
                    <Flex container={{ direction: 'column', gap: 1 }}>
                      {listState(contacts, contacts.options, L('This customer has no contacts. The primary contact is used.'))}
                      {optionGroup('contact', contactLabel, contacts.options, undefined, true)}
                    </Flex>
                  ) : (
                    <Text variant='secondary'>{L('Choose a customer first.')}</Text>
                  )}
                </CardContent>
              </Card>
            </Flex>
          </Grid>

          {submitError && (
            <Text status='error' role='alert'>
              {submitError}
            </Text>
          )}

          <Flex container={{ justify: 'between', alignItems: 'center', gap: 2, wrap: 'wrap' }}>
            <Flex container={{ alignItems: 'center', gap: 1 }}>
              <KeyboardShortcut keyBinding='ctrl+enter' />
              <Text variant='secondary'>{L('submit')}</Text>
              <KeyboardShortcut keyBinding='esc' />
              <Text variant='secondary'>{L('cancel')}</Text>
            </Flex>
            <Flex container={{ gap: 1 }}>
              <Button variant='secondary' onClick={cancel}>
                {L('Cancel')}
              </Button>
              <Button variant='primary' onClick={submit} disabled={busy}>
                {busy ? L('Creating') : L('Create service')}
              </Button>
            </Flex>
          </Flex>
        </Flex>
      </div>
    </StyledAreteansSushLibCarServiceCreateWrapper>
  );
}

export default withConfiguration(AreteansSushLibCarServiceCreate);
