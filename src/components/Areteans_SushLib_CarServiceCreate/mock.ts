// Sample data for stories and tests (fictitious values).
export const configProps = {
  label: 'Create Car Service',
  vehicleDataPage: 'D_VehicleList',
  customerDataPage: 'D_CustomerList',
  contactDataPage: 'D_CustomerContactList',
  maxResults: 10,
};

export const fieldsRaw = [
  { label: 'Vehicle', value: '@P .Vehicle.VehicleIdentificationNumber' },
  { label: 'Customer', value: '@P .Customer.CustomerID' },
  { label: 'Contact', value: '@P .Contact.pyGUID' },
];

export const vehicleRows = [
  { VehicleIdentificationNumber: 'KMHEC4A46EU547892' },
  { VehicleIdentificationNumber: 'LFVD4UHG682012345' },
  { VehicleIdentificationNumber: '2G1FB1E30D1234567' },
  { VehicleIdentificationNumber: 'JT2BF18K5M0047329' },
  { VehicleIdentificationNumber: 'WBADT43452G297186' },
];

export const customerRows = [
  { CustomerID: 'C-1', pyFullName: 'Alex Morgan' },
  { CustomerID: 'C-2', pyFullName: 'Sam Lee' },
];

export const contactRows = [{ pyGUID: 'G-1', pyFullName: 'Jordan Park' }];
