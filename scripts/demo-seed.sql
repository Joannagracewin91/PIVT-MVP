-- ============================================
-- PIVT Demo Seed Data
-- Generated: 2025-12-31T23:05:04.119Z
-- ============================================

BEGIN;

-- Create demo deal
INSERT INTO deals (id, name, target_company, deal_type, total_consideration_cents, expected_close_date, status, created_at)
VALUES (
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Project Horizon',
  'TechVentures Inc.',
  'Acquisition',
  25000000000,
  '2026-01-14',
  'active',
  NOW()
);

-- Create stakeholders
INSERT INTO stakeholders (id, deal_id, name, email, type, ownership_percentage, share_class, share_count, tax_form_status, created_at)
VALUES (
  '4c4f76cf-e856-4b14-b509-6bf66d503232',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Michael Chen',
  'michael.chen@example.com',
  'individual',
  15.5,
  'common',
  1550000,
  'received',
  NOW()
);

INSERT INTO stakeholders (id, deal_id, name, email, type, ownership_percentage, share_class, share_count, tax_form_status, created_at)
VALUES (
  '408c4d55-761f-4bb5-86a2-73f24c5576b6',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Sarah Martinez',
  'sarah.martinez@example.com',
  'individual',
  12.3,
  'common',
  1230000,
  'received',
  NOW()
);

INSERT INTO stakeholders (id, deal_id, name, email, type, ownership_percentage, share_class, share_count, tax_form_status, created_at)
VALUES (
  '172041ea-e754-43ef-8672-63ffc93250f1',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Chen Family Trust',
  'chen.family.trust@example.com',
  'trust',
  8.7,
  'common',
  870000,
  'received',
  NOW()
);

INSERT INTO stakeholders (id, deal_id, name, email, type, ownership_percentage, share_class, share_count, tax_form_status, created_at)
VALUES (
  '3c697360-a332-40fd-bc78-9c5609f9a019',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Sequoia Capital Fund XV',
  'sequoia.capital.fund.xv@example.com',
  'entity',
  18.2,
  'preferred_a',
  1820000,
  'received',
  NOW()
);

INSERT INTO stakeholders (id, deal_id, name, email, type, ownership_percentage, share_class, share_count, tax_form_status, created_at)
VALUES (
  '96c7dc5a-7f11-435d-853d-1f16ecc86940',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Andreessen Horowitz LP',
  'andreessen.horowitz.lp@example.com',
  'entity',
  12.1,
  'preferred_a',
  1210000,
  'received',
  NOW()
);

INSERT INTO stakeholders (id, deal_id, name, email, type, ownership_percentage, share_class, share_count, tax_form_status, created_at)
VALUES (
  'fb125d23-99b6-4317-bc75-ddc8e46e2128',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Accel Partners XII',
  'accel.partners.xii@example.com',
  'entity',
  8.5,
  'preferred_a',
  850000,
  'received',
  NOW()
);

INSERT INTO stakeholders (id, deal_id, name, email, type, ownership_percentage, share_class, share_count, tax_form_status, created_at)
VALUES (
  '01a67818-735d-4dfd-a262-0013ccaee1c9',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Tiger Global Management',
  'tiger.global.management@example.com',
  'entity',
  7.8,
  'preferred_b',
  780000,
  'received',
  NOW()
);

INSERT INTO stakeholders (id, deal_id, name, email, type, ownership_percentage, share_class, share_count, tax_form_status, created_at)
VALUES (
  '4434f927-4b34-437c-a23c-ebb0843e6edf',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Coatue Management LLC',
  'coatue.management.llc@example.com',
  'entity',
  5.2,
  'preferred_b',
  520000,
  'received',
  NOW()
);

INSERT INTO stakeholders (id, deal_id, name, email, type, ownership_percentage, share_class, share_count, tax_form_status, created_at)
VALUES (
  '447949e2-3b4d-410a-a752-ecacc78c7455',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'David Kim',
  'david.kim@example.com',
  'individual',
  2.1,
  'common',
  210000,
  'missing',
  NOW()
);

INSERT INTO stakeholders (id, deal_id, name, email, type, ownership_percentage, share_class, share_count, tax_form_status, created_at)
VALUES (
  'f43d5740-525d-4617-906a-69e0f9b75b96',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Jennifer Walsh',
  'jennifer.walsh@example.com',
  'individual',
  1.8,
  'common',
  180000,
  'received',
  NOW()
);

INSERT INTO stakeholders (id, deal_id, name, email, type, ownership_percentage, share_class, share_count, tax_form_status, created_at)
VALUES (
  '9bd84d8d-d014-4f06-ad42-a7511b04254c',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Robert Thompson',
  'robert.thompson@example.com',
  'individual',
  1.5,
  'common',
  150000,
  'received',
  NOW()
);

INSERT INTO stakeholders (id, deal_id, name, email, type, ownership_percentage, share_class, share_count, tax_form_status, created_at)
VALUES (
  'ebc18ee8-9e1a-474e-834d-b4fb09ddb920',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Amanda Foster',
  'amanda.foster@example.com',
  'individual',
  1.2,
  'common',
  120000,
  'received',
  NOW()
);

INSERT INTO stakeholders (id, deal_id, name, email, type, ownership_percentage, share_class, share_count, tax_form_status, created_at)
VALUES (
  '508da489-3aa1-420f-b06f-6f3aa5af57cf',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'James Wilson',
  'james.wilson@example.com',
  'individual',
  0.9,
  'common',
  90000,
  'received',
  NOW()
);

INSERT INTO stakeholders (id, deal_id, name, email, type, ownership_percentage, share_class, share_count, tax_form_status, created_at)
VALUES (
  '43ff1cb8-94fc-4c63-b66b-00567edeff8c',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Emily Rodriguez',
  'emily.rodriguez@example.com',
  'individual',
  0.8,
  'common',
  80000,
  'received',
  NOW()
);

INSERT INTO stakeholders (id, deal_id, name, email, type, ownership_percentage, share_class, share_count, tax_form_status, created_at)
VALUES (
  'aaaa9844-7ec3-499e-a103-1ca08a8176ee',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Christopher Lee',
  'christopher.lee@example.com',
  'individual',
  0.6,
  'common',
  60000,
  'missing',
  NOW()
);

INSERT INTO stakeholders (id, deal_id, name, email, type, ownership_percentage, share_class, share_count, tax_form_status, created_at)
VALUES (
  '2d840ac4-f357-40ba-b8b8-f068eb6370d2',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'William Davis',
  'william.davis@example.com',
  'individual',
  0.5,
  'common',
  50000,
  'received',
  NOW()
);

INSERT INTO stakeholders (id, deal_id, name, email, type, ownership_percentage, share_class, share_count, tax_form_status, created_at)
VALUES (
  '6e07f000-abce-4909-bdad-770e3fe3eec5',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Patricia Brown',
  'patricia.brown@example.com',
  'individual',
  0.4,
  'common',
  40000,
  'received',
  NOW()
);

INSERT INTO stakeholders (id, deal_id, name, email, type, ownership_percentage, share_class, share_count, tax_form_status, created_at)
VALUES (
  'ac1602ae-10b5-45f7-9f32-baa01177b7de',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Thomas Anderson',
  'thomas.anderson@example.com',
  'individual',
  0.3,
  'common',
  30000,
  'received',
  NOW()
);

INSERT INTO stakeholders (id, deal_id, name, email, type, ownership_percentage, share_class, share_count, tax_form_status, created_at)
VALUES (
  '015cbff0-44f8-49db-89d9-26da92648c2f',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Lisa Garcia',
  'lisa.garcia@example.com',
  'individual',
  0.25,
  'common',
  25000,
  'received',
  NOW()
);

INSERT INTO stakeholders (id, deal_id, name, email, type, ownership_percentage, share_class, share_count, tax_form_status, created_at)
VALUES (
  'dfa8d9eb-35b8-4143-b30a-9e3733c3db55',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Mark Johnson',
  'mark.johnson@example.com',
  'individual',
  0.2,
  'common',
  20000,
  'received',
  NOW()
);

INSERT INTO stakeholders (id, deal_id, name, email, type, ownership_percentage, share_class, share_count, tax_form_status, created_at)
VALUES (
  'be685d91-c42b-4fd2-bbf1-dbd59af6ee70',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Nancy White',
  'nancy.white@example.com',
  'individual',
  0.15,
  'common',
  15000,
  'received',
  NOW()
);

INSERT INTO stakeholders (id, deal_id, name, email, type, ownership_percentage, share_class, share_count, tax_form_status, created_at)
VALUES (
  'eee13031-d450-412f-9565-4322dc7f79ca',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Kevin Taylor',
  'kevin.taylor@example.com',
  'individual',
  0.12,
  'common',
  12000,
  'received',
  NOW()
);

INSERT INTO stakeholders (id, deal_id, name, email, type, ownership_percentage, share_class, share_count, tax_form_status, created_at)
VALUES (
  '19cd8b46-f5ae-485d-bae5-d82f6640c0e7',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Sandra Moore',
  'sandra.moore@example.com',
  'individual',
  0.1,
  'common',
  10000,
  'missing',
  NOW()
);

INSERT INTO stakeholders (id, deal_id, name, email, type, ownership_percentage, share_class, share_count, tax_form_status, created_at)
VALUES (
  'ef06ec1c-f095-410e-bafe-7cb8d2b9a0e2',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Brian Clark',
  'brian.clark@example.com',
  'individual',
  0.08,
  'common',
  8000,
  'received',
  NOW()
);

INSERT INTO stakeholders (id, deal_id, name, email, type, ownership_percentage, share_class, share_count, tax_form_status, created_at)
VALUES (
  'cedfa9b7-1276-4a0a-a05c-c482c3e1dbab',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Michelle Lewis',
  'michelle.lewis@example.com',
  'individual',
  0.05,
  'common',
  5000,
  'received',
  NOW()
);

-- Create wire instructions
INSERT INTO wire_instructions (id, stakeholder_id, deal_id, bank_name, routing_number, account_number, account_holder_name, account_type, payment_method, status, verified_at, created_at)
VALUES (
  '585090a0-88fc-46da-b5e9-23768bb63976',
  '4c4f76cf-e856-4b14-b509-6bf66d503232',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'JPMorgan Chase',
  '021000021',
  '4301613843',
  'Michael Chen',
  'savings',
  'wire',
  'verified',
  NULL,
  NOW()
);

INSERT INTO wire_instructions (id, stakeholder_id, deal_id, bank_name, routing_number, account_number, account_holder_name, account_type, payment_method, status, verified_at, created_at)
VALUES (
  'b9f06e2e-40be-4867-9c62-0752dae596f9',
  '408c4d55-761f-4bb5-86a2-73f24c5576b6',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Bank of America',
  '026009593',
  '8248155831',
  'Sarah Martinez',
  'checking',
  'wire',
  'verified',
  NULL,
  NOW()
);

INSERT INTO wire_instructions (id, stakeholder_id, deal_id, bank_name, routing_number, account_number, account_holder_name, account_type, payment_method, status, verified_at, created_at)
VALUES (
  '1d5b4bd2-cf51-4c91-8e23-b3023b166683',
  '172041ea-e754-43ef-8672-63ffc93250f1',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Wells Fargo',
  '121000248',
  '7886854150',
  'Chen Family Trust',
  'checking',
  'wire',
  'verified',
  NULL,
  NOW()
);

INSERT INTO wire_instructions (id, stakeholder_id, deal_id, bank_name, routing_number, account_number, account_holder_name, account_type, payment_method, status, verified_at, created_at)
VALUES (
  'a6c9edee-5aaa-4f11-846b-e32ba937a063',
  '3c697360-a332-40fd-bc78-9c5609f9a019',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Citibank',
  '021000089',
  '5334096213',
  'Sequoia Capital Fund XV',
  'savings',
  'wire',
  'verified',
  NOW() - INTERVAL '3 days',
  NOW()
);

INSERT INTO wire_instructions (id, stakeholder_id, deal_id, bank_name, routing_number, account_number, account_holder_name, account_type, payment_method, status, verified_at, created_at)
VALUES (
  'fc57c5d8-eefd-4994-938e-571f05f098b4',
  '96c7dc5a-7f11-435d-853d-1f16ecc86940',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'US Bank',
  '091000022',
  '9016755134',
  'Andreessen Horowitz LP',
  'checking',
  'wire',
  'verified',
  NULL,
  NOW()
);

INSERT INTO wire_instructions (id, stakeholder_id, deal_id, bank_name, routing_number, account_number, account_holder_name, account_type, payment_method, status, verified_at, created_at)
VALUES (
  'efa9e318-3978-414b-9124-36403742ab1b',
  'fb125d23-99b6-4317-bc75-ddc8e46e2128',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'PNC Bank',
  '043000096',
  '5057007348',
  'Accel Partners XII',
  'checking',
  'wire',
  'verified',
  NULL,
  NOW()
);

INSERT INTO wire_instructions (id, stakeholder_id, deal_id, bank_name, routing_number, account_number, account_holder_name, account_type, payment_method, status, verified_at, created_at)
VALUES (
  'ae3862d5-ca5c-489b-a94c-bfa3b8180767',
  '01a67818-735d-4dfd-a262-0013ccaee1c9',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Capital One',
  '051405515',
  '4526181047',
  'Tiger Global Management',
  'savings',
  'wire',
  'verified',
  NULL,
  NOW()
);

INSERT INTO wire_instructions (id, stakeholder_id, deal_id, bank_name, routing_number, account_number, account_holder_name, account_type, payment_method, status, verified_at, created_at)
VALUES (
  '958dc846-182c-40f9-b457-90874d11eda0',
  '4434f927-4b34-437c-a23c-ebb0843e6edf',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'TD Bank',
  '031101266',
  '7787961665',
  'Coatue Management LLC',
  'checking',
  'wire',
  'verified',
  NULL,
  NOW()
);

INSERT INTO wire_instructions (id, stakeholder_id, deal_id, bank_name, routing_number, account_number, account_holder_name, account_type, payment_method, status, verified_at, created_at)
VALUES (
  'b2e1a68e-fb53-42ce-bd19-3d756e8c1871',
  '447949e2-3b4d-410a-a752-ecacc78c7455',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'First Republic Bank',
  '321081669',
  '3682285093',
  'David Kim',
  'checking',
  'wire',
  'verified',
  NULL,
  NOW()
);

INSERT INTO wire_instructions (id, stakeholder_id, deal_id, bank_name, routing_number, account_number, account_holder_name, account_type, payment_method, status, verified_at, created_at)
VALUES (
  '172526fa-94d9-45a3-bb18-8d4a530873c4',
  'f43d5740-525d-4617-906a-69e0f9b75b96',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Silicon Valley Bank',
  '121140399',
  '9276414465',
  'Jennifer Walsh',
  'savings',
  'wire',
  'verified',
  NULL,
  NOW()
);

INSERT INTO wire_instructions (id, stakeholder_id, deal_id, bank_name, routing_number, account_number, account_holder_name, account_type, payment_method, status, verified_at, created_at)
VALUES (
  '35941906-3da0-4d62-8519-14ac99a0e486',
  '9bd84d8d-d014-4f06-ad42-a7511b04254c',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'JPMorgan Chase',
  '021000021',
  '8298026166',
  'Robert Thompson',
  'checking',
  'wire',
  'verified',
  NULL,
  NOW()
);

INSERT INTO wire_instructions (id, stakeholder_id, deal_id, bank_name, routing_number, account_number, account_holder_name, account_type, payment_method, status, verified_at, created_at)
VALUES (
  'a6463a08-4ac1-4435-9566-e92c9115dd14',
  'ebc18ee8-9e1a-474e-834d-b4fb09ddb920',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Bank of America',
  '026009593',
  '6093630472',
  'Amanda J. Foster-Williams',
  'checking',
  'wire',
  'verified',
  NULL,
  NOW()
);

INSERT INTO wire_instructions (id, stakeholder_id, deal_id, bank_name, routing_number, account_number, account_holder_name, account_type, payment_method, status, verified_at, created_at)
VALUES (
  '6e024629-0e18-40cc-96e2-effb74f71546',
  '508da489-3aa1-420f-b06f-6f3aa5af57cf',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Wells Fargo',
  '121000248',
  '9733841881',
  'James Wilson',
  'savings',
  'wire',
  'verified',
  NULL,
  NOW()
);

INSERT INTO wire_instructions (id, stakeholder_id, deal_id, bank_name, routing_number, account_number, account_holder_name, account_type, payment_method, status, verified_at, created_at)
VALUES (
  '77dc1ff0-f8d2-4e9e-b0a4-945a522e9b66',
  '43ff1cb8-94fc-4c63-b66b-00567edeff8c',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Citibank',
  '021000089',
  '8247036559',
  'Emily Rodriguez',
  'checking',
  'wire',
  'verified',
  NULL,
  NOW()
);

INSERT INTO wire_instructions (id, stakeholder_id, deal_id, bank_name, routing_number, account_number, account_holder_name, account_type, payment_method, status, verified_at, created_at)
VALUES (
  '39bc6e6e-e4a8-444a-b45b-c86a82fe6549',
  'aaaa9844-7ec3-499e-a103-1ca08a8176ee',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'US Bank',
  '091000022',
  '5637957499',
  'Christopher Lee',
  'checking',
  'wire',
  'verified',
  NULL,
  NOW()
);

INSERT INTO wire_instructions (id, stakeholder_id, deal_id, bank_name, routing_number, account_number, account_holder_name, account_type, payment_method, status, verified_at, created_at)
VALUES (
  'c31540e1-6c09-465c-994d-88555f1085ab',
  '2d840ac4-f357-40ba-b8b8-f068eb6370d2',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'PNC Bank',
  '043000096',
  '6616178560',
  'William Davis',
  'savings',
  'wire',
  'verified',
  NULL,
  NOW()
);

INSERT INTO wire_instructions (id, stakeholder_id, deal_id, bank_name, routing_number, account_number, account_holder_name, account_type, payment_method, status, verified_at, created_at)
VALUES (
  'd6e1d7b0-f280-4c2f-9f16-90046381495d',
  '6e07f000-abce-4909-bdad-770e3fe3eec5',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Capital One',
  '051405515',
  '9120139934',
  'Patricia Brown',
  'checking',
  'wire',
  'verified',
  NULL,
  NOW()
);

INSERT INTO wire_instructions (id, stakeholder_id, deal_id, bank_name, routing_number, account_number, account_holder_name, account_type, payment_method, status, verified_at, created_at)
VALUES (
  '6a61d019-1862-40f6-995d-d2559aec5dea',
  'ac1602ae-10b5-45f7-9f32-baa01177b7de',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'TD Bank',
  '031101266',
  '6253805792',
  'Thomas Anderson',
  'checking',
  'wire',
  'verified',
  NULL,
  NOW()
);

INSERT INTO wire_instructions (id, stakeholder_id, deal_id, bank_name, routing_number, account_number, account_holder_name, account_type, payment_method, status, verified_at, created_at)
VALUES (
  '7e5fdb66-4deb-4c36-a8b1-682f46495ad5',
  '015cbff0-44f8-49db-89d9-26da92648c2f',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'First Republic Bank',
  '321081669',
  '7362529994',
  'Lisa Garcia',
  'savings',
  'wire',
  'verified',
  NULL,
  NOW()
);

INSERT INTO wire_instructions (id, stakeholder_id, deal_id, bank_name, routing_number, account_number, account_holder_name, account_type, payment_method, status, verified_at, created_at)
VALUES (
  'da312e10-41b6-46ff-98bc-46078f7716df',
  'be685d91-c42b-4fd2-bbf1-dbd59af6ee70',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'JPMorgan Chase',
  '021000021',
  '1656174303',
  'Nancy White',
  'checking',
  'wire',
  'verified',
  NULL,
  NOW()
);

INSERT INTO wire_instructions (id, stakeholder_id, deal_id, bank_name, routing_number, account_number, account_holder_name, account_type, payment_method, status, verified_at, created_at)
VALUES (
  '7690fb64-988a-47f0-8530-1fa37ddf270c',
  'eee13031-d450-412f-9565-4322dc7f79ca',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Bank of America',
  '026009593',
  '3887689968',
  'Kevin Taylor',
  'savings',
  'wire',
  'verified',
  NULL,
  NOW()
);

INSERT INTO wire_instructions (id, stakeholder_id, deal_id, bank_name, routing_number, account_number, account_holder_name, account_type, payment_method, status, verified_at, created_at)
VALUES (
  'a83751de-b63a-4c77-9621-c4ace2d1b0d4',
  '19cd8b46-f5ae-485d-bae5-d82f6640c0e7',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Wells Fargo',
  '121000248',
  '1384761049',
  'Sandra Moore',
  'checking',
  'wire',
  'verified',
  NULL,
  NOW()
);

INSERT INTO wire_instructions (id, stakeholder_id, deal_id, bank_name, routing_number, account_number, account_holder_name, account_type, payment_method, status, verified_at, created_at)
VALUES (
  'c4f21a23-6125-4c8f-a1f5-52197a6c7f51',
  'ef06ec1c-f095-410e-bafe-7cb8d2b9a0e2',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'Citibank',
  '021000089',
  '7160727228',
  'Brian Clark',
  'checking',
  'wire',
  'verified',
  NULL,
  NOW()
);

-- Create wire change alerts
INSERT INTO wire_change_alerts (id, wire_instruction_id, stakeholder_id, deal_id, alert_type, severity, previous_value, new_value, risk_score, status, created_at)
SELECT
  '27c74421-86b1-420f-8fad-3cd56f0d37a9',
  wi.id,
  'ebc18ee8-9e1a-474e-834d-b4fb09ddb920',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'holder_name_mismatch',
  'warning',
  'Amanda Foster',
  'Amanda J. Foster-Williams',
  60,
  'open',
  NOW()
FROM wire_instructions wi WHERE wi.stakeholder_id = 'ebc18ee8-9e1a-474e-834d-b4fb09ddb920' LIMIT 1;

INSERT INTO wire_change_alerts (id, wire_instruction_id, stakeholder_id, deal_id, alert_type, severity, previous_value, new_value, risk_score, status, created_at)
SELECT
  '47ad1b89-4cf6-42c5-967d-c52e97efe5b8',
  wi.id,
  '3c697360-a332-40fd-bc78-9c5609f9a019',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  'post_verification_change',
  'critical',
  'Silicon Valley Bank (****4521)',
  'Citibank (****6213)',
  95,
  'open',
  NOW()
FROM wire_instructions wi WHERE wi.stakeholder_id = '3c697360-a332-40fd-bc78-9c5609f9a019' LIMIT 1;

-- Create funds flow version
INSERT INTO funds_flow_versions (id, deal_id, version_number, version_label, status, total_sources_cents, total_uses_cents, is_balanced, created_at)
VALUES (
  '4afd0ba7-7a80-4cfe-adf7-34af13604c37',
  '1b90d99a-0f26-41dd-894a-4ffb364943d4',
  1,
  'v1: Initial Draft',
  'draft',
  25000000000,
  25000000000,
  TRUE,
  NOW()
);

-- Create funds flow line items
INSERT INTO funds_flow_line_items (id, funds_flow_version_id, line_number, category, item_type, label, amount_cents, created_at)
VALUES ('d3770010-1c04-43e5-8912-529fd13e689e', '4afd0ba7-7a80-4cfe-adf7-34af13604c37', 1, 'source', 'buyer_equity', 'Buyer Equity', 15000000000, NOW());
INSERT INTO funds_flow_line_items (id, funds_flow_version_id, line_number, category, item_type, label, amount_cents, created_at)
VALUES ('dbb6429b-bedc-4141-9989-180e0cdeac00', '4afd0ba7-7a80-4cfe-adf7-34af13604c37', 2, 'source', 'senior_debt', 'Senior Debt (Term Loan)', 7500000000, NOW());
INSERT INTO funds_flow_line_items (id, funds_flow_version_id, line_number, category, item_type, label, amount_cents, created_at)
VALUES ('ded1ed90-7852-4fd6-87a1-a45d09f6488e', '4afd0ba7-7a80-4cfe-adf7-34af13604c37', 3, 'source', 'rollover_equity_in', 'Rollover Equity', 2500000000, NOW());
INSERT INTO funds_flow_line_items (id, funds_flow_version_id, line_number, category, item_type, label, amount_cents, created_at)
VALUES ('6641a778-68e1-4621-9045-7df53e53d97f', '4afd0ba7-7a80-4cfe-adf7-34af13604c37', 4, 'use', 'shareholder_distribution', 'Shareholder Distributions', 22000000000, NOW());
INSERT INTO funds_flow_line_items (id, funds_flow_version_id, line_number, category, item_type, label, amount_cents, created_at)
VALUES ('679d2228-b658-4674-ab95-b77b1305c2c4', '4afd0ba7-7a80-4cfe-adf7-34af13604c37', 5, 'use', 'transaction_fee', 'Transaction Fees', 850000000, NOW());
INSERT INTO funds_flow_line_items (id, funds_flow_version_id, line_number, category, item_type, label, amount_cents, created_at)
VALUES ('af757cdd-bc9e-4049-a440-be2d1078c9ea', '4afd0ba7-7a80-4cfe-adf7-34af13604c37', 6, 'use', 'escrow_funding', 'Escrow Funding', 1250000000, NOW());
INSERT INTO funds_flow_line_items (id, funds_flow_version_id, line_number, category, item_type, label, amount_cents, created_at)
VALUES ('aa265035-9b45-4094-b8b2-7d4dc5b8a7e8', '4afd0ba7-7a80-4cfe-adf7-34af13604c37', 7, 'use', 'working_capital_adjustment', 'Working Capital Adjustment', 500000000, NOW());
INSERT INTO funds_flow_line_items (id, funds_flow_version_id, line_number, category, item_type, label, amount_cents, created_at)
VALUES ('78c7f046-baf2-4f70-b2a6-05724cdf78a5', '4afd0ba7-7a80-4cfe-adf7-34af13604c37', 8, 'use', 'debt_payoff', 'Debt Payoff', 400000000, NOW());

-- Create portal invites for stakeholders needing action
INSERT INTO portal_invites (id, deal_id, stakeholder_id, token_hash, expires_at, sent_to_email, created_at)
VALUES ('37a9e942-2389-4999-b904-9db5e157d833', '1b90d99a-0f26-41dd-894a-4ffb364943d4', '447949e2-3b4d-410a-a752-ecacc78c7455', 'bd9008f417309198c418294fd7a36c0beccfc07588c05903a0df153275b581eb', NOW() + INTERVAL '7 days', 'david.kim@example.com', NOW());
INSERT INTO portal_invites (id, deal_id, stakeholder_id, token_hash, expires_at, sent_to_email, created_at)
VALUES ('19a6f247-5c73-4a83-8f93-17376fd7ad40', '1b90d99a-0f26-41dd-894a-4ffb364943d4', 'aaaa9844-7ec3-499e-a103-1ca08a8176ee', 'b1557fbff2406f5f986cf76961f1f0a1ca9a470a52d941d156c4e4bcbdad85a6', NOW() + INTERVAL '7 days', 'christopher.lee@example.com', NOW());
INSERT INTO portal_invites (id, deal_id, stakeholder_id, token_hash, expires_at, sent_to_email, created_at)
VALUES ('e7304f17-41a5-4a00-a04f-3a37b35e1b06', '1b90d99a-0f26-41dd-894a-4ffb364943d4', 'dfa8d9eb-35b8-4143-b30a-9e3733c3db55', 'c60788063ad39b4938390079a1ed847749afdd2f478416f3a8e292a89cbc5bdb', NOW() + INTERVAL '7 days', 'mark.johnson@example.com', NOW());
INSERT INTO portal_invites (id, deal_id, stakeholder_id, token_hash, expires_at, sent_to_email, created_at)
VALUES ('cbcb3f7d-666a-43de-af5b-f0e962391ace', '1b90d99a-0f26-41dd-894a-4ffb364943d4', '19cd8b46-f5ae-485d-bae5-d82f6640c0e7', 'd948a121e6b11ef87af55f3408ce62df015fde55730d2e581b50ac8ff422dc61', NOW() + INTERVAL '7 days', 'sandra.moore@example.com', NOW());
INSERT INTO portal_invites (id, deal_id, stakeholder_id, token_hash, expires_at, sent_to_email, created_at)
VALUES ('52294092-6ff0-438b-80e0-21562e576f65', '1b90d99a-0f26-41dd-894a-4ffb364943d4', 'cedfa9b7-1276-4a0a-a05c-c482c3e1dbab', '6827181cba8ee32d1982a5c7757fa22405598d1b44f35d61465c67695bfccaae', NOW() + INTERVAL '7 days', 'michelle.lewis@example.com', NOW());

COMMIT;

-- ============================================
-- Demo Summary
-- ============================================
-- Deal: Project Horizon (TechVentures Inc.)
-- Total Consideration: $250M
-- Stakeholders: 25
-- Missing Tax Forms: 3
-- Missing Wires: 2
-- Wire Alerts: 2
--   - Name Mismatch Warnings: 1
--   - Post-Verification Changes: 1
-- ============================================