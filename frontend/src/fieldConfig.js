// Field configuration: all 19 customer input fields
export const FIELD_CONFIG = [
  // ── Numeric fields ──────────────────────────────────────────────────────────
  {
    name: 'tenure',
    label: 'Tenure (months)',
    type: 'number',
    min: 0,
    max: 120,
    placeholder: 'e.g. 24',
    group: 'account',
  },
  {
    name: 'MonthlyCharges',
    label: 'Monthly Charges ($)',
    type: 'number',
    min: 0,
    step: 0.01,
    placeholder: 'e.g. 65.50',
    group: 'billing',
  },
  {
    name: 'TotalCharges',
    label: 'Total Charges ($)',
    type: 'number',
    min: 0,
    step: 0.01,
    placeholder: 'e.g. 1234.00',
    group: 'billing',
  },

  // ── Binary ──────────────────────────────────────────────────────────────────
  {
    name: 'SeniorCitizen',
    label: 'Senior Citizen',
    type: 'select',
    options: [
      { value: 0, label: 'No' },
      { value: 1, label: 'Yes' },
    ],
    group: 'demographics',
  },

  // ── Demographics ─────────────────────────────────────────────────────────────
  {
    name: 'gender',
    label: 'Gender',
    type: 'select',
    options: ['Male', 'Female'],
    group: 'demographics',
  },
  {
    name: 'Partner',
    label: 'Has Partner',
    type: 'select',
    options: ['Yes', 'No'],
    group: 'demographics',
  },
  {
    name: 'Dependents',
    label: 'Has Dependents',
    type: 'select',
    options: ['Yes', 'No'],
    group: 'demographics',
  },

  // ── Phone services ───────────────────────────────────────────────────────────
  {
    name: 'PhoneService',
    label: 'Phone Service',
    type: 'select',
    options: ['Yes', 'No'],
    group: 'phone',
  },
  {
    name: 'MultipleLines',
    label: 'Multiple Lines',
    type: 'select',
    options: ['Yes', 'No', 'No phone service'],
    group: 'phone',
  },

  // ── Internet services ────────────────────────────────────────────────────────
  {
    name: 'InternetService',
    label: 'Internet Service',
    type: 'select',
    options: ['DSL', 'Fiber optic', 'No'],
    group: 'internet',
  },
  {
    name: 'OnlineSecurity',
    label: 'Online Security',
    type: 'select',
    options: ['Yes', 'No', 'No internet service'],
    group: 'internet',
  },
  {
    name: 'OnlineBackup',
    label: 'Online Backup',
    type: 'select',
    options: ['Yes', 'No', 'No internet service'],
    group: 'internet',
  },
  {
    name: 'DeviceProtection',
    label: 'Device Protection',
    type: 'select',
    options: ['Yes', 'No', 'No internet service'],
    group: 'internet',
  },
  {
    name: 'TechSupport',
    label: 'Tech Support',
    type: 'select',
    options: ['Yes', 'No', 'No internet service'],
    group: 'internet',
  },
  {
    name: 'StreamingTV',
    label: 'Streaming TV',
    type: 'select',
    options: ['Yes', 'No', 'No internet service'],
    group: 'internet',
  },
  {
    name: 'StreamingMovies',
    label: 'Streaming Movies',
    type: 'select',
    options: ['Yes', 'No', 'No internet service'],
    group: 'internet',
  },

  // ── Billing ──────────────────────────────────────────────────────────────────
  {
    name: 'Contract',
    label: 'Contract Type',
    type: 'select',
    options: ['Month-to-month', 'One year', 'Two year'],
    group: 'billing',
  },
  {
    name: 'PaperlessBilling',
    label: 'Paperless Billing',
    type: 'select',
    options: ['Yes', 'No'],
    group: 'billing',
  },
  {
    name: 'PaymentMethod',
    label: 'Payment Method',
    type: 'select',
    options: [
      'Electronic check',
      'Mailed check',
      'Bank transfer (automatic)',
      'Credit card (automatic)',
    ],
    group: 'billing',
  },
];

// Default form values
export const DEFAULT_VALUES = {
  tenure: '',
  MonthlyCharges: '',
  TotalCharges: '',
  SeniorCitizen: 0,
  gender: 'Male',
  Partner: 'Yes',
  Dependents: 'No',
  PhoneService: 'Yes',
  MultipleLines: 'No',
  InternetService: 'Fiber optic',
  OnlineSecurity: 'No',
  OnlineBackup: 'No',
  DeviceProtection: 'No',
  TechSupport: 'No',
  StreamingTV: 'No',
  StreamingMovies: 'No',
  Contract: 'Month-to-month',
  PaperlessBilling: 'Yes',
  PaymentMethod: 'Electronic check',
};

// Group metadata
export const GROUPS = {
  account: {
    label: 'Account Information',
    icon: '📋',
  },
  demographics: {
    label: 'Demographics',
    icon: '👤',
  },
  phone: {
    label: 'Phone Services',
    icon: '📱',
  },
  internet: {
    label: 'Internet Services',
    icon: '🌐',
  },
  billing: {
    label: 'Billing & Contract',
    icon: '💳',
  },
};
