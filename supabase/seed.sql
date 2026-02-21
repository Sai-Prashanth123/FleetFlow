-- ============================================================
-- FleetFlow — Seed Data
-- Run this AFTER schema.sql in the Supabase SQL Editor
-- ============================================================

-- Sample Vehicles
INSERT INTO vehicles (name_model, license_plate, max_load_capacity_kg, odometer_km, status, vehicle_type, region, acquisition_cost) VALUES
  ('Tata Ace Gold',       'MH-12-AB-1234', 750.00,   45230.50, 'available',      'truck', 'Mumbai',     650000.00),
  ('Ashok Leyland Dost',  'MH-14-CD-5678', 1500.00,  82100.00, 'available',      'truck', 'Pune',       920000.00),
  ('Mahindra Bolero Pikup','KA-01-EF-9012', 1250.00,  61500.75, 'on_trip',        'truck', 'Bangalore',  780000.00),
  ('Maruti Suzuki Eeco',  'DL-05-GH-3456', 550.00,   33200.00, 'available',      'van',   'Delhi',      450000.00),
  ('Force Traveller',     'TN-09-IJ-7890', 2500.00,  120400.25,'in_shop',        'truck', 'Chennai',    1250000.00),
  ('Bajaj RE Cargo',      'GJ-06-KL-2345', 350.00,   15800.00, 'available',      'bike',  'Ahmedabad',  210000.00),
  ('Tata 407',            'RJ-14-MN-6789', 3500.00,  95600.50, 'out_of_service', 'truck', 'Jaipur',     1100000.00),
  ('Piaggio Ape Xtra',    'KL-07-OP-0123', 500.00,   28900.00, 'available',      'bike',  'Kochi',      320000.00)
ON CONFLICT (license_plate) DO NOTHING;

-- Sample Drivers
INSERT INTO drivers (full_name, license_number, license_expiry, safety_score, status, total_trips_completed) VALUES
  ('Rajesh Kumar',    'DL-1234567890', '2027-06-15', 92.50, 'on_duty',    145),
  ('Amit Sharma',     'MH-9876543210', '2026-03-20', 88.00, 'on_duty',    98),
  ('Priya Patel',     'KA-1122334455', '2027-11-30', 95.75, 'off_duty',   210),
  ('Suresh Reddy',    'TN-5566778899', '2025-01-10', 78.25, 'off_duty',   67),
  ('Mohammed Khan',   'DL-6677889900', '2027-08-25', 91.00, 'on_duty',    178),
  ('Deepa Nair',      'KL-3344556677', '2026-12-01', 96.50, 'off_duty',   225),
  ('Vikram Singh',    'RJ-8899001122', '2027-04-18', 84.00, 'suspended',  52),
  ('Lakshmi Devi',    'GJ-2233445566', '2026-09-30', 90.25, 'on_duty',    130)
ON CONFLICT (license_number) DO NOTHING;

-- Sample Trips
INSERT INTO trips (vehicle_id, driver_id, origin, destination, cargo_weight_kg, cargo_description, revenue, status, distance_km, dispatched_at, completed_at) VALUES
  (
    (SELECT id FROM vehicles WHERE license_plate = 'MH-12-AB-1234'),
    (SELECT id FROM drivers WHERE license_number = 'DL-1234567890'),
    'Mumbai', 'Pune', 650.00, 'Electronics components', 15000.00, 'completed', 150.00,
    now() - interval '3 days', now() - interval '2 days'
  ),
  (
    (SELECT id FROM vehicles WHERE license_plate = 'KA-01-EF-9012'),
    (SELECT id FROM drivers WHERE license_number = 'MH-9876543210'),
    'Bangalore', 'Mysore', 1100.00, 'Textile shipment', 8500.00, 'dispatched', 145.00,
    now() - interval '1 day', NULL
  ),
  (
    (SELECT id FROM vehicles WHERE license_plate = 'MH-14-CD-5678'),
    (SELECT id FROM drivers WHERE license_number = 'KA-1122334455'),
    'Pune', 'Nashik', 1200.00, 'Agricultural products', 12000.00, 'completed', 210.00,
    now() - interval '5 days', now() - interval '4 days'
  ),
  (
    (SELECT id FROM vehicles WHERE license_plate = 'DL-05-GH-3456'),
    (SELECT id FROM drivers WHERE license_number = 'DL-6677889900'),
    'Delhi', 'Agra', 400.00, 'Packaged foods', 6500.00, 'draft', 230.00,
    NULL, NULL
  ),
  (
    (SELECT id FROM vehicles WHERE license_plate = 'MH-12-AB-1234'),
    (SELECT id FROM drivers WHERE license_number = 'DL-1234567890'),
    'Mumbai', 'Surat', 700.00, 'Pharmaceutical supplies', 18000.00, 'completed', 290.00,
    now() - interval '7 days', now() - interval '6 days'
  );

-- Sample Maintenance Logs
INSERT INTO maintenance_logs (vehicle_id, type, description, cost, service_date, next_due_date) VALUES
  (
    (SELECT id FROM vehicles WHERE license_plate = 'TN-09-IJ-7890'),
    'reactive', 'Engine overhaul — excessive smoke from exhaust', 35000.00,
    CURRENT_DATE, CURRENT_DATE + interval '90 days'
  ),
  (
    (SELECT id FROM vehicles WHERE license_plate = 'MH-12-AB-1234'),
    'preventative', 'Scheduled oil change and brake inspection', 4500.00,
    CURRENT_DATE - interval '15 days', CURRENT_DATE + interval '75 days'
  ),
  (
    (SELECT id FROM vehicles WHERE license_plate = 'MH-14-CD-5678'),
    'preventative', 'Tire rotation and alignment check', 3200.00,
    CURRENT_DATE - interval '30 days', CURRENT_DATE + interval '60 days'
  );

-- Sample Expenses
INSERT INTO expenses (vehicle_id, trip_id, category, amount, fuel_liters, expense_date, notes) VALUES
  (
    (SELECT id FROM vehicles WHERE license_plate = 'MH-12-AB-1234'),
    (SELECT id FROM trips WHERE origin = 'Mumbai' AND destination = 'Pune' LIMIT 1),
    'fuel', 2100.00, 25.00, CURRENT_DATE - interval '3 days', 'Diesel refuel before trip'
  ),
  (
    (SELECT id FROM vehicles WHERE license_plate = 'MH-12-AB-1234'),
    (SELECT id FROM trips WHERE origin = 'Mumbai' AND destination = 'Surat' LIMIT 1),
    'fuel', 4200.00, 50.00, CURRENT_DATE - interval '7 days', 'Full tank for long haul'
  ),
  (
    (SELECT id FROM vehicles WHERE license_plate = 'KA-01-EF-9012'),
    (SELECT id FROM trips WHERE origin = 'Bangalore' AND destination = 'Mysore' LIMIT 1),
    'fuel', 1800.00, 22.00, CURRENT_DATE - interval '1 day', 'Diesel refuel'
  ),
  (
    (SELECT id FROM vehicles WHERE license_plate = 'MH-14-CD-5678'),
    NULL,
    'toll', 850.00, NULL, CURRENT_DATE - interval '5 days', 'Mumbai-Pune expressway toll'
  ),
  (
    (SELECT id FROM vehicles WHERE license_plate = 'TN-09-IJ-7890'),
    NULL,
    'maintenance', 35000.00, NULL, CURRENT_DATE, 'Engine overhaul cost'
  ),
  (
    (SELECT id FROM vehicles WHERE license_plate = 'DL-05-GH-3456'),
    NULL,
    'fuel', 1400.00, 18.00, CURRENT_DATE - interval '2 days', 'Regular refuel'
  );
