import { isValidElement, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';
import { Button, FieldValueList, Flex, Icon, Progress, Text, registerIcon, withConfiguration } from '@pega/cosmos-react-core';
import * as arrowRightIcon from '@pega/cosmos-react-core/lib/components/Icon/icons/arrow-right.icon';
import * as carIcon from '@pega/cosmos-react-core/lib/components/Icon/icons/car.icon';
import * as checkIcon from '@pega/cosmos-react-core/lib/components/Icon/icons/check.icon';
import * as phoneIcon from '@pega/cosmos-react-core/lib/components/Icon/icons/phone.icon';
import * as searchIcon from '@pega/cosmos-react-core/lib/components/Icon/icons/search.icon';
import * as timesIcon from '@pega/cosmos-react-core/lib/components/Icon/icons/times.icon';
import * as userIcon from '@pega/cosmos-react-core/lib/components/Icon/icons/user.icon';

import type { PConnFieldProps } from '../shared/PConnProps';
import '../shared/create-nonce';
import { filterOptions, initials, siblingPath, splitTitle, toMax, toOptions, toPropertyPath, type Option } from './utils';
import StyledAreteansSushLibCarServiceCreateWrapper, { HideAssignmentActions, ROOT_CLASS } from './styles';

registerIcon(arrowRightIcon, carIcon, checkIcon, phoneIcon, searchIcon, timesIcon, userIcon);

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
const RING_R = 26;
const RING_C = 2 * Math.PI * RING_R;

/** Localizes a string through the platform; falls back to the English text. */
const t = (text: string, localeReference?: string): string =>
  PCore.getLocaleUtils().getLocaleValue(text, 'Generic', localeReference) || text;

const fill = (text: string, ...args: (string | number)[]): string =>
  args.reduce<string>((acc, arg, i) => acc.replace(`{${i}}`, String(arg)), text);

/** Loads a list once and filters on the client (the data pages are not queryable). */
function useList(dataPage: string | undefined, context: string, params: Record<string, string> | null, idField: string, nameFields: string[]) {
  const [state, setState] = useState<ListState>(EMPTY);
  const [attempt, setAttempt] = useState(0);
  const paramsKey = JSON.stringify(params);
  const namesKey = nameFields.join(',');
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
        if (isMounted) setState({ status: 'ready', options: toOptions(response, idField, namesKey.split(',')) });
      })
      .catch(() => {
        if (isMounted) setState({ status: 'error', options: [] });
      });
    return () => {
      isMounted = false;
    };
  }, [dataPage, context, paramsKey, enabled, idField, namesKey, attempt]);

  return { ...state, retry: () => setAttempt((n) => n + 1) };
}

/** Decorative car from the frame: body, cabin windows, wheels with hubs, lights, speed lines and shadow. */
const CarArt = () => (
  <svg className='car' viewBox='0 0 240 80' aria-hidden='true' focusable='false'>
    <ellipse className='shadow' cx='130' cy='74' rx='100' ry='4' />
    <path className='speed' d='M8 30h22M2 40h24M10 50h16' />
    <path className='body' d='M40 46 Q42 36 60 34 L88 32 Q104 14 130 13 Q156 13 170 30 L206 36 Q220 39 222 50 L222 62 L40 62 Z' />
    <path className='window' d='M96 31 Q108 19 126 18 L126 31 Z M132 18 Q152 18 162 31 L132 31 Z' />
    <rect className='tail' x='38' y='44' width='9' height='4' rx='2' />
    <rect className='head' x='210' y='42' width='12' height='5' rx='2.5' />
    <circle className='wheel' cx='80' cy='62' r='12' />
    <circle className='hub' cx='80' cy='62' r='5' />
    <circle className='wheel' cx='184' cy='62' r='12' />
    <circle className='hub' cx='184' cy='62' r='5' />
  </svg>
);

function AreteansSushLibCarServiceCreate(props: AreteansSushLibCarServiceCreateProps) {
  const {
    children,
    getPConnect,
    label = '',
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
    const region = regions.find((r) => r.props.getPConnect().getRawMetadata()?.name === 'Fields') ?? regions[0];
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
  const vinInputRef = useRef<HTMLInputElement>(null);
  const customerCardRef = useRef<HTMLDivElement>(null);

  const vehicles = useList(vehicleDataPage, context, {}, 'VehicleIdentificationNumber', ['pyFullName']);
  const customers = useList(customerDataPage, context, {}, 'CustomerID', ['pyFullName', 'FullName']);
  const contactParams = selected.customer ? { CustomerID: selected.customer.id } : null;
  const contacts = useList(contactDataPage, context, contactParams, 'pyGUID', ['FullName', 'pyFullName']);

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

  const toggle = (k: Key, option: Option) => choose(k, selected[k]?.id === option.id ? null : option);

  const done = (selected.vehicle ? 1 : 0) + (selected.customer ? 1 : 0);

  const submit = () => {
    if (inFlightRef.current) return;
    const missing: Partial<Record<Key, string>> = {};
    (['vehicle', 'customer'] as Key[]).forEach((k) => {
      if (!selected[k]) {
        missing[k] = k === 'vehicle' ? L('Select a vehicle (VIN).') : L('Select a customer.');
      }
    });
    setErrors(missing);
    if (missing.vehicle || missing.customer) {
      if (missing.vehicle) vinInputRef.current?.focus();
      else {
        setChangingCustomer(true);
        customerCardRef.current?.querySelector('input')?.focus();
      }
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

  const errorText = (k: Key) =>
    errors[k] ? (
      <Text status='error' role='alert'>
        {errors[k]}
      </Text>
    ) : null;

  const cardHead = (kind: Key, cardLabel: string, sub: string, required: boolean, check = false) => (
    <div className='card-head'>
      <span className={`tile tile-${kind}`} aria-hidden='true'>
        <Icon name={{ vehicle: 'car', customer: 'user', contact: 'phone' }[kind]} />
      </span>
      <span className='card-titles'>
        <span className='card-label'>
          {cardLabel}
          {required ? (
            <span className='req' aria-hidden='true'>
              {' *'}
            </span>
          ) : (
            <span className='opt'>{` · ${L('optional')}`}</span>
          )}
        </span>
        <span className={sub ? 'card-sub' : 'card-sub is-placeholder'}>{sub}</span>
      </span>
      {check && <Icon name='check' className='ok' aria-label={L('Selected')} />}
    </div>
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

  const resolvedTitle = String(label).trim();
  const [titleLight, titleBold] = splitTitle(resolvedTitle);
  const checklist: { k: Key; text: string; optional?: boolean }[] = [
    { k: 'vehicle', text: vehicleLabel },
    { k: 'customer', text: customerLabel },
    { k: 'contact', text: contactLabel, optional: true },
  ];
  const showCustomerPicker = !selected.customer || changingCustomer;

  return (
    <StyledAreteansSushLibCarServiceCreateWrapper className={ROOT_CLASS}>
      <HideAssignmentActions />
      {/* Keyboard shortcuts apply while focus is inside the screen. */}
      <div className='frame' onKeyDown={onKeyDown}>
        <div className='panel'>
          <span className='chip'>{L('New request')}</span>
          <h2 className='title' aria-label={resolvedTitle}>
            {titleLight ? (
              <>
                <span className='title-light'>{titleLight}</span>{' '}
                <span className='title-bold'>{titleBold}</span>
              </>
            ) : (
              <span className='title-bold'>{titleBold}</span>
            )}
          </h2>
          <p className='help'>{L('Pick the vehicle by VIN, then link the customer and a contact person.')}</p>
          <div className='progress'>
            <svg className='ring' viewBox='0 0 64 64' aria-hidden='true' focusable='false'>
              <circle className='ring-track' cx='32' cy='32' r={RING_R} />
              <circle className='ring-value' cx='32' cy='32' r={RING_R} strokeDasharray={`${(RING_C * done) / 2} ${RING_C}`} />
            </svg>
            <span aria-live='polite' aria-atomic='true'>
              <span className='progress-count'>{fill(L('{0} of {1}'), done, 2)}</span>{' '}
              <span className='progress-text'>{L('required fields done')}</span>
            </span>
          </div>
          <ol className='checklist'>
            {checklist.map(({ k, text, optional }, i) => (
              <li key={k} className={selected[k] ? 'is-done' : undefined}>
                <span className='step' aria-hidden='true'>
                  {selected[k] ? <Icon name='check' /> : i + 1}
                </span>
                <span className='step-text'>
                  <span className='step-label'>{text}</span>
                  {(selected[k] || optional) && <span className='step-value'>{selected[k]?.name || L('Optional')}</span>}
                </span>
              </li>
            ))}
          </ol>
          <CarArt />
        </div>

        <div className='main'>
          <div className='topbar'>
            <nav aria-label={L('Breadcrumb')} className='crumbs'>
              {L('Workshop')} / {L('Services')} / <strong>{L('New')}</strong>
            </nav>
            <button type='button' className='icon-btn' onClick={cancel} aria-label={L('Close without creating')}>
              <Icon name='times' />
            </button>
          </div>

          <div className='cards'>
            <section className={`card card-vehicle${errors.vehicle ? ' has-error' : ''}`} aria-label={vehicleLabel}>
              {cardHead('vehicle', vehicleLabel, L('Search by VIN'), true)}
              <label className='search'>
                <Icon name='search' />
                <input
                  ref={vinInputRef}
                  aria-label={L('Search by VIN')}
                  placeholder={L('Type a VIN…')}
                  value={vinQuery}
                  onChange={(e) => setVinQuery(e.target.value)}
                />
                {vehicles.status === 'ready' && (
                  <span className='count' aria-live='polite'>
                    {fill(L(vinMatches.length === 1 ? '{0} vehicle' : '{0} vehicles'), vinMatches.length)}
                  </span>
                )}
              </label>
              {errorText('vehicle')}
              {listState(vehicles, vinMatches, L('No vehicles match this VIN.'))}
              <div className='vin-list' role='radiogroup' aria-label={vehicleLabel} aria-required='true'>
                {vinMatches.slice(0, max).map((o) => {
                  const on = selected.vehicle?.id === o.id;
                  return (
                    <button
                      key={o.id}
                      type='button'
                      role='radio'
                      aria-checked={on}
                      aria-label={fill(L('VIN {0}'), o.id)}
                      className={on ? 'vin is-on' : 'vin'}
                      onClick={() => toggle('vehicle', o)}
                    >
                      <span className='vin-tag'>{L('VIN')}</span>
                      <span className='vin-code'>{o.name}</span>
                      {on && <Icon name='check' className='ok' />}
                    </button>
                  );
                })}
              </div>
            </section>

            <div className='side'>
              <section ref={customerCardRef} className={`card${errors.customer ? ' has-error' : ''}`} aria-label={customerLabel}>
                {showCustomerPicker ? (
                  <>
                    {cardHead('customer', customerLabel, selected.customer?.name || L('Select customer…'), true)}
                    <label className='search'>
                      <Icon name='search' />
                      <input
                        aria-label={L('Search customers')}
                        placeholder={L('Type a name…')}
                        value={customerQuery}
                        onChange={(e) => setCustomerQuery(e.target.value)}
                      />
                    </label>
                    {errorText('customer')}
                    {listState(customers, customerMatches, L('No customers match.'))}
                    <div className='option-list' role='radiogroup' aria-label={customerLabel} aria-required='true'>
                      {customerMatches.slice(0, max).map((o) => (
                        <button
                          key={o.id}
                          type='button'
                          role='radio'
                          aria-checked={selected.customer?.id === o.id}
                          className='option'
                          onClick={() => choose('customer', o)}
                        >
                          {o.name}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <button
                    type='button'
                    className='card-button'
                    onClick={() => setChangingCustomer(true)}
                    aria-label={fill(L('{0}: {1}. Change'), customerLabel, selected.customer?.name ?? '')}
                  >
                    {cardHead('customer', customerLabel, selected.customer?.name ?? '', true, true)}
                  </button>
                )}
              </section>

              <section className='card card-contact' aria-label={contactLabel}>
                {cardHead('contact', contactLabel, selected.contact?.name || L('Select contact…'), false)}
                {selected.customer ? (
                  <>
                    {listState(contacts, contacts.options, L('This customer has no contacts. The primary contact is used.'))}
                    <div className='chips' role='radiogroup' aria-label={contactLabel}>
                      {contacts.options.map((o, i) => {
                        const on = selected.contact?.id === o.id;
                        return (
                          <button
                            key={o.id}
                            type='button'
                            role='radio'
                            aria-checked={on}
                            aria-label={o.name}
                            className={on ? 'chip-person is-on' : 'chip-person'}
                            onClick={() => toggle('contact', o)}
                          >
                            <span className={`initials tone-${i % 4}`} aria-hidden='true'>
                              {initials(o.name)}
                            </span>
                            <span>{o.name}</span>
                          </button>
                        );
                      })}
                    </div>
                  </>
                ) : (
                  <Text variant='secondary' className='hint'>
                    {L('Choose a customer first.')}
                  </Text>
                )}
              </section>
            </div>
          </div>

          {submitError && (
            <Text status='error' role='alert'>
              {submitError}
            </Text>
          )}

          <div className='footer'>
            <span className='keys'>
              <kbd>Ctrl</kbd> + <kbd>Enter</kbd> {L('submit')} · <kbd>Esc</kbd> {L('cancel')}
            </span>
            <span className='actions'>
              <button type='button' className='btn-cancel' onClick={cancel}>
                <Icon name='times' />
                <span>{L('Cancel')}</span>
              </button>
              <button type='button' className='btn-create' onClick={submit} disabled={busy}>
                <span>{busy ? L('Creating') : L('Create service')}</span>
                <span className='arrow' aria-hidden='true'>
                  <Icon name='arrow-right' />
                </span>
              </button>
            </span>
          </div>
        </div>
      </div>
    </StyledAreteansSushLibCarServiceCreateWrapper>
  );
}

export default withConfiguration(AreteansSushLibCarServiceCreate);
