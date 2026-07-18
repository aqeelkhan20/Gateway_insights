-- Wipe all data (CASCADE handles FK order)
TRUNCATE customers, financial_accounts, merchants, terminals, transactions, users CASCADE;

-- ── Customers ─────────────────────────────────────────────────────────────────
-- c1 hex prefix is valid (c, 1, 0 are hex digits)
INSERT INTO customers (id, legal_name, commercial_name, address, contact_email, contact_phone, created_at) VALUES
('c1000000-0000-0000-0000-000000000001','Al-Shamal Trading & Investment LLC','Al-Shamal Group','Al Dafna, West Bay, Doha, Qatar','legal@alshamal.qa','+974 4444 1100', NOW()),
('c1000000-0000-0000-0000-000000000002','Gulf Retail Holdings W.L.L.','Gulf Retail Group','Salwa Road, Industrial Area, Doha, Qatar','info@gulfretail.qa','+974 4444 2200', NOW()),
('c1000000-0000-0000-0000-000000000003','Doha Fresh Markets Company Q.P.S.C.','FreshMart','Al Waab Street, Doha, Qatar','corp@freshmart.qa','+974 4444 3300', NOW());

-- ── Financial Accounts ────────────────────────────────────────────────────────
-- fa prefix is valid (f, a are hex digits)
INSERT INTO financial_accounts (id, customer_id, name, currency, balance, status, legal_address, legal_contact_email, legal_contact_phone, commercial_address, commercial_contact_email, commercial_contact_phone, created_at) VALUES
('fa000000-0000-0000-0000-000000000001','c1000000-0000-0000-0000-000000000001','Al-Shamal Main QAR Account','QAR','4850000.00','active','Al Dafna, West Bay, Doha, Qatar','legal@alshamal.qa','+974 4444 1100','Al Corniche, Doha, Qatar','ops@alshamal.qa','+974 4444 1101', NOW()),
('fa000000-0000-0000-0000-000000000002','c1000000-0000-0000-0000-000000000001','Al-Shamal USD Settlement Account','USD','125000.00','active','Al Dafna, West Bay, Doha, Qatar','legal@alshamal.qa','+974 4444 1100','Al Dafna, Doha, Qatar','usd@alshamal.qa','+974 4444 1102', NOW()),
('fa000000-0000-0000-0000-000000000003','c1000000-0000-0000-0000-000000000002','Gulf Retail Primary Operating Account','QAR','9200000.00','active','Salwa Road, Industrial Area, Doha, Qatar','legal@gulfretail.qa','+974 4444 2200','Salwa Road, Doha, Qatar','ops@gulfretail.qa','+974 4444 2201', NOW()),
('fa000000-0000-0000-0000-000000000004','c1000000-0000-0000-0000-000000000002','Gulf Retail Secondary Account','QAR','1500000.00','active','Salwa Road, Industrial Area, Doha, Qatar','legal@gulfretail.qa','+974 4444 2200','The Pearl, Doha, Qatar','hotel@gulfretail.qa','+974 4444 2202', NOW()),
('fa000000-0000-0000-0000-000000000005','c1000000-0000-0000-0000-000000000003','FreshMart Operating Account','QAR','3100000.00','active','Al Waab Street, Doha, Qatar','legal@freshmart.qa','+974 4444 3300','Al Waab Street, Doha, Qatar','ops@freshmart.qa','+974 4444 3301', NOW());

-- ── Merchants ─────────────────────────────────────────────────────────────────
-- e1 prefix is valid (e, 1 are hex digits)
INSERT INTO merchants (id, financial_account_id, mid, mcc, status, legal_name, commercial_name, legal_contact_email, legal_contact_phone, commercial_contact_email, commercial_contact_phone, created_at) VALUES
('e1000000-0000-0000-0000-000000000001','fa000000-0000-0000-0000-000000000001','M10001','5732','active','Apex Electronics Trading LLC','Apex Electronics','legal@apexelectronics.qa','+974 4444 1110','sales@apexelectronics.qa','+974 4444 1111', NOW()),
('e1000000-0000-0000-0000-000000000002','fa000000-0000-0000-0000-000000000002','M10002','4814','active','BlueSky Telecommunications W.L.L.','BlueSky Telecom','legal@bluesky.qa','+974 4444 1120','support@bluesky.qa','+974 4444 1121', NOW()),
('e1000000-0000-0000-0000-000000000003','fa000000-0000-0000-0000-000000000005','M10003','5411','active','FreshMart Superstore Operations LLC','FreshMart Superstore','legal@freshmart.qa','+974 4444 3310','store@freshmart.qa','+974 4444 3311', NOW()),
('e1000000-0000-0000-0000-000000000004','fa000000-0000-0000-0000-000000000003','M10004','5511','active','Gulf Auto Center Trading W.L.L.','Gulf Auto Center','legal@gulfauto.qa','+974 4444 2210','sales@gulfauto.qa','+974 4444 2211', NOW()),
('e1000000-0000-0000-0000-000000000005','fa000000-0000-0000-0000-000000000004','M10005','7011','active','Horizon Hospitality Group W.L.L.','Horizon Hotels','legal@horizonhotels.qa','+974 4444 2220','reservations@horizonhotels.qa','+974 4444 2221', NOW());

-- ── Terminals ─────────────────────────────────────────────────────────────────
-- b1 prefix is valid (b, 1 are hex digits)
INSERT INTO terminals (id, merchant_id, terminal_id, location, installed_at, manufacturer, model, serial_number, created_at) VALUES
('b1000000-0000-0000-0000-000000000001','e1000000-0000-0000-0000-000000000001','TID-APEX-001','Doha Festival City – Level 1','2023-03-15','OMA','Move/5000','OMA-2023-001', NOW()),
('b1000000-0000-0000-0000-000000000002','e1000000-0000-0000-0000-000000000001','TID-APEX-002','Villaggio Mall – Electronics Zone','2023-06-20','AMP','VX520','AMP-2023-101', NOW()),
('b1000000-0000-0000-0000-000000000003','e1000000-0000-0000-0000-000000000002','TID-BSKY-001','Online Portal – Web','2022-11-01','VPOS','VPOS-Web','VPS-2022-001', NOW()),
('b1000000-0000-0000-0000-000000000004','e1000000-0000-0000-0000-000000000002','TID-BSKY-002','Mobile App – Android/iOS','2023-01-10','VPOS','VPOS-Mobile','VPS-2023-001', NOW()),
('b1000000-0000-0000-0000-000000000005','e1000000-0000-0000-0000-000000000003','TID-FRSH-001','FreshMart Salwa Road Branch','2022-08-05','OMA','Desk/5000','OMA-2022-101', NOW()),
('b1000000-0000-0000-0000-000000000006','e1000000-0000-0000-0000-000000000003','TID-FRSH-002','FreshMart Al Waab Branch','2023-02-14','OMA','Desk/5000','OMA-2023-102', NOW()),
('b1000000-0000-0000-0000-000000000007','e1000000-0000-0000-0000-000000000004','TID-GULF-001','Gulf Auto Center – Showroom','2023-04-01','AMP','VX690','AMP-2023-201', NOW()),
('b1000000-0000-0000-0000-000000000008','e1000000-0000-0000-0000-000000000004','TID-GULF-002','Gulf Auto Center – Service Dept','2023-07-22','AMP','VX520','AMP-2023-202', NOW()),
('b1000000-0000-0000-0000-000000000009','e1000000-0000-0000-0000-000000000005','TID-HRZN-001','Horizon Hotel – Main Reception','2022-12-01','OMA','Move/5000','OMA-2022-201', NOW()),
('b1000000-0000-0000-0000-000000000010','e1000000-0000-0000-0000-000000000005','TID-HRZN-002','Horizon Hotel – Restaurant','2023-05-30','OMA','Move/5000','OMA-2023-201', NOW());

-- ── Users ─────────────────────────────────────────────────────────────────────
-- a1 prefix is valid (a, 1 are hex digits)
-- admin123    → $2b$10$.iBJ6OIfEN/CYgbFF792puJmkR.db8H514SD8ddyr5qcFoJXSnk6u
-- merchant123 → $2b$10$yzxHLhE.P03vbqXXTUTPEeLkH9hpFvwA7jdVAY9yuYATyILFVPcDK
-- customer123 → $2b$10$jI6AxAhp9h6h2Gu7tUaIjeVyG2qENQl9OKzk./VJjlep4SznQ3rxK
INSERT INTO users (id, username, password_hash, role, display_name, merchant_id, customer_id, created_at) VALUES
('a1000000-0000-0000-0000-000000000001','admin','$2b$10$.iBJ6OIfEN/CYgbFF792puJmkR.db8H514SD8ddyr5qcFoJXSnk6u','backoffice','Back Office Admin',NULL,NULL, NOW()),
('a1000000-0000-0000-0000-000000000002','apex_merchant','$2b$10$yzxHLhE.P03vbqXXTUTPEeLkH9hpFvwA7jdVAY9yuYATyILFVPcDK','merchant','Apex Electronics','e1000000-0000-0000-0000-000000000001',NULL, NOW()),
('a1000000-0000-0000-0000-000000000003','bluesky_merchant','$2b$10$yzxHLhE.P03vbqXXTUTPEeLkH9hpFvwA7jdVAY9yuYATyILFVPcDK','merchant','BlueSky Telecom','e1000000-0000-0000-0000-000000000002',NULL, NOW()),
('a1000000-0000-0000-0000-000000000004','freshmart_merchant','$2b$10$yzxHLhE.P03vbqXXTUTPEeLkH9hpFvwA7jdVAY9yuYATyILFVPcDK','merchant','FreshMart Superstore','e1000000-0000-0000-0000-000000000003',NULL, NOW()),
('a1000000-0000-0000-0000-000000000005','gulfauto_merchant','$2b$10$yzxHLhE.P03vbqXXTUTPEeLkH9hpFvwA7jdVAY9yuYATyILFVPcDK','merchant','Gulf Auto Center','e1000000-0000-0000-0000-000000000004',NULL, NOW()),
('a1000000-0000-0000-0000-000000000006','horizon_merchant','$2b$10$yzxHLhE.P03vbqXXTUTPEeLkH9hpFvwA7jdVAY9yuYATyILFVPcDK','merchant','Horizon Hotels','e1000000-0000-0000-0000-000000000005',NULL, NOW()),
-- Customer role users (one per customer entity)
('a1000000-0000-0000-0000-000000000007','alshamal_customer','$2b$10$jI6AxAhp9h6h2Gu7tUaIjeVyG2qENQl9OKzk./VJjlep4SznQ3rxK','customer','Al-Shamal Group',NULL,'c1000000-0000-0000-0000-000000000001', NOW()),
('a1000000-0000-0000-0000-000000000008','gulfretail_customer','$2b$10$jI6AxAhp9h6h2Gu7tUaIjeVyG2qENQl9OKzk./VJjlep4SznQ3rxK','customer','Gulf Retail Group',NULL,'c1000000-0000-0000-0000-000000000002', NOW()),
('a1000000-0000-0000-0000-000000000009','freshmart_customer','$2b$10$jI6AxAhp9h6h2Gu7tUaIjeVyG2qENQl9OKzk./VJjlep4SznQ3rxK','customer','FreshMart',NULL,'c1000000-0000-0000-0000-000000000003', NOW());

-- ── Transactions (30 rows) ────────────────────────────────────────────────────
-- d1 prefix is valid (d, 1 are hex digits)
-- Payout batches: PAY-BATCH-2026-001 through PAY-BATCH-2026-007
-- Only "paid" payout_status rows carry a payout_reference and payout_date
INSERT INTO transactions (id, reference_id, merchant_id, terminal_id, amount, currency, status, payout_status, payment_method, card_scheme, masked_pan, auth_code, response_code, payout_reference, payout_date, created_at) VALUES
('d1000000-0000-0000-0000-000000000001','REF-000001','e1000000-0000-0000-0000-000000000001','b1000000-0000-0000-0000-000000000001','187.50','QAR','approved','paid','card','Visa','****-****-****-1001','AUTH100001','00','PAY-BATCH-2026-001','2026-04-15', NOW() - INTERVAL '75 days'),
('d1000000-0000-0000-0000-000000000002','REF-000002','e1000000-0000-0000-0000-000000000001','b1000000-0000-0000-0000-000000000002','325.00','QAR','declined','failed','card','Mastercard','****-****-****-1002',NULL,'05',NULL,NULL, NOW() - INTERVAL '73 days'),
('d1000000-0000-0000-0000-000000000003','REF-000003','e1000000-0000-0000-0000-000000000002','b1000000-0000-0000-0000-000000000003','99.00','QAR','approved','paid','mobile_money',NULL,NULL,'AUTH100003','00','PAY-BATCH-2026-001','2026-04-15', NOW() - INTERVAL '71 days'),
('d1000000-0000-0000-0000-000000000004','REF-000004','e1000000-0000-0000-0000-000000000002','b1000000-0000-0000-0000-000000000004','450.75','QAR','pending','pending','bank_transfer',NULL,NULL,NULL,'00',NULL,NULL, NOW() - INTERVAL '69 days'),
('d1000000-0000-0000-0000-000000000005','REF-000005','e1000000-0000-0000-0000-000000000003','b1000000-0000-0000-0000-000000000005','212.30','QAR','approved','processing','card','Visa','****-****-****-1005','AUTH100005','00',NULL,NULL, NOW() - INTERVAL '67 days'),
('d1000000-0000-0000-0000-000000000006','REF-000006','e1000000-0000-0000-0000-000000000003','b1000000-0000-0000-0000-000000000006','88.00','QAR','reversed','on_hold','card','Mastercard','****-****-****-1006','AUTH100006','00',NULL,NULL, NOW() - INTERVAL '65 days'),
('d1000000-0000-0000-0000-000000000007','REF-000007','e1000000-0000-0000-0000-000000000004','b1000000-0000-0000-0000-000000000007','12500.00','QAR','approved','paid','card','Amex','****-****-****-1007','AUTH100007','00','PAY-BATCH-2026-002','2026-04-29', NOW() - INTERVAL '63 days'),
('d1000000-0000-0000-0000-000000000008','REF-000008','e1000000-0000-0000-0000-000000000004','b1000000-0000-0000-0000-000000000008','340.00','QAR','declined','failed','card','Visa','****-****-****-1008',NULL,'05',NULL,NULL, NOW() - INTERVAL '61 days'),
('d1000000-0000-0000-0000-000000000009','REF-000009','e1000000-0000-0000-0000-000000000005','b1000000-0000-0000-0000-000000000009','890.00','QAR','approved','paid','card','Mastercard','****-****-****-1009','AUTH100009','00','PAY-BATCH-2026-002','2026-04-29', NOW() - INTERVAL '59 days'),
('d1000000-0000-0000-0000-000000000010','REF-000010','e1000000-0000-0000-0000-000000000005','b1000000-0000-0000-0000-000000000010','155.50','QAR','pending','pending','qr_code',NULL,NULL,NULL,'00',NULL,NULL, NOW() - INTERVAL '57 days'),
('d1000000-0000-0000-0000-000000000011','REF-000011','e1000000-0000-0000-0000-000000000001','b1000000-0000-0000-0000-000000000001','430.00','QAR','approved','paid','card','Visa','****-****-****-1011','AUTH100011','00','PAY-BATCH-2026-003','2026-05-13', NOW() - INTERVAL '55 days'),
('d1000000-0000-0000-0000-000000000012','REF-000012','e1000000-0000-0000-0000-000000000002','b1000000-0000-0000-0000-000000000003','75.00','QAR','approved','processing','mobile_money',NULL,NULL,'AUTH100012','00',NULL,NULL, NOW() - INTERVAL '53 days'),
('d1000000-0000-0000-0000-000000000013','REF-000013','e1000000-0000-0000-0000-000000000003','b1000000-0000-0000-0000-000000000005','310.80','QAR','approved','paid','card','Mastercard','****-****-****-1013','AUTH100013','00','PAY-BATCH-2026-003','2026-05-13', NOW() - INTERVAL '51 days'),
('d1000000-0000-0000-0000-000000000014','REF-000014','e1000000-0000-0000-0000-000000000004','b1000000-0000-0000-0000-000000000007','8750.00','QAR','approved','paid','card','Amex','****-****-****-1014','AUTH100014','00','PAY-BATCH-2026-003','2026-05-13', NOW() - INTERVAL '49 days'),
('d1000000-0000-0000-0000-000000000015','REF-000015','e1000000-0000-0000-0000-000000000005','b1000000-0000-0000-0000-000000000009','420.00','QAR','declined','failed','card','Visa','****-****-****-1015',NULL,'05',NULL,NULL, NOW() - INTERVAL '47 days'),
('d1000000-0000-0000-0000-000000000016','REF-000016','e1000000-0000-0000-0000-000000000001','b1000000-0000-0000-0000-000000000002','560.25','QAR','approved','paid','card','Mastercard','****-****-****-1016','AUTH100016','00','PAY-BATCH-2026-004','2026-05-27', NOW() - INTERVAL '45 days'),
('d1000000-0000-0000-0000-000000000017','REF-000017','e1000000-0000-0000-0000-000000000002','b1000000-0000-0000-0000-000000000004','200.00','QAR','approved','on_hold','bank_transfer',NULL,NULL,'AUTH100017','00',NULL,NULL, NOW() - INTERVAL '43 days'),
('d1000000-0000-0000-0000-000000000018','REF-000018','e1000000-0000-0000-0000-000000000003','b1000000-0000-0000-0000-000000000006','145.60','QAR','approved','paid','card','Visa','****-****-****-1018','AUTH100018','00','PAY-BATCH-2026-004','2026-05-27', NOW() - INTERVAL '41 days'),
('d1000000-0000-0000-0000-000000000019','REF-000019','e1000000-0000-0000-0000-000000000004','b1000000-0000-0000-0000-000000000008','4200.00','QAR','pending','pending','card','Amex','****-****-****-1019',NULL,'00',NULL,NULL, NOW() - INTERVAL '39 days'),
('d1000000-0000-0000-0000-000000000020','REF-000020','e1000000-0000-0000-0000-000000000005','b1000000-0000-0000-0000-000000000010','675.00','QAR','approved','paid','card','Mastercard','****-****-****-1020','AUTH100020','00','PAY-BATCH-2026-005','2026-06-10', NOW() - INTERVAL '37 days'),
('d1000000-0000-0000-0000-000000000021','REF-000021','e1000000-0000-0000-0000-000000000001','b1000000-0000-0000-0000-000000000001','990.00','QAR','approved','processing','card','Visa','****-****-****-1021','AUTH100021','00',NULL,NULL, NOW() - INTERVAL '35 days'),
('d1000000-0000-0000-0000-000000000022','REF-000022','e1000000-0000-0000-0000-000000000002','b1000000-0000-0000-0000-000000000003','55.00','QAR','declined','failed','qr_code',NULL,NULL,NULL,'05',NULL,NULL, NOW() - INTERVAL '33 days'),
('d1000000-0000-0000-0000-000000000023','REF-000023','e1000000-0000-0000-0000-000000000003','b1000000-0000-0000-0000-000000000005','278.40','QAR','approved','paid','card','Mastercard','****-****-****-1023','AUTH100023','00','PAY-BATCH-2026-006','2026-06-24', NOW() - INTERVAL '31 days'),
('d1000000-0000-0000-0000-000000000024','REF-000024','e1000000-0000-0000-0000-000000000004','b1000000-0000-0000-0000-000000000007','6300.00','QAR','approved','paid','card','Amex','****-****-****-1024','AUTH100024','00','PAY-BATCH-2026-006','2026-06-24', NOW() - INTERVAL '29 days'),
('d1000000-0000-0000-0000-000000000025','REF-000025','e1000000-0000-0000-0000-000000000005','b1000000-0000-0000-0000-000000000009','510.00','QAR','approved','on_hold','card','Visa','****-****-****-1025','AUTH100025','00',NULL,NULL, NOW() - INTERVAL '27 days'),
('d1000000-0000-0000-0000-000000000026','REF-000026','e1000000-0000-0000-0000-000000000001','b1000000-0000-0000-0000-000000000002','720.00','QAR','reversed','on_hold','card','Mastercard','****-****-****-1026','AUTH100026','00',NULL,NULL, NOW() - INTERVAL '25 days'),
('d1000000-0000-0000-0000-000000000027','REF-000027','e1000000-0000-0000-0000-000000000003','b1000000-0000-0000-0000-000000000006','198.90','QAR','approved','paid','card','Visa','****-****-****-1027','AUTH100027','00','PAY-BATCH-2026-007','2026-07-08', NOW() - INTERVAL '23 days'),
('d1000000-0000-0000-0000-000000000028','REF-000028','e1000000-0000-0000-0000-000000000004','b1000000-0000-0000-0000-000000000008','2100.00','QAR','approved','processing','card','Amex','****-****-****-1028','AUTH100028','00',NULL,NULL, NOW() - INTERVAL '21 days'),
('d1000000-0000-0000-0000-000000000029','REF-000029','e1000000-0000-0000-0000-000000000005','b1000000-0000-0000-0000-000000000010','380.00','QAR','approved','paid','card','Mastercard','****-****-****-1029','AUTH100029','00','PAY-BATCH-2026-007','2026-07-08', NOW() - INTERVAL '19 days'),
('d1000000-0000-0000-0000-000000000030','REF-000030','e1000000-0000-0000-0000-000000000002','b1000000-0000-0000-0000-000000000004','125.00','QAR','pending','pending','mobile_money',NULL,NULL,NULL,'00',NULL,NULL, NOW() - INTERVAL '17 days');
