import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

function getSupabase() {
    return createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
}

export async function GET() {
    const supabase = getSupabase();
    const { data, error } = await supabase
        .from('trips')
        .select('*, vehicles(name_model, license_plate, max_load_capacity_kg), drivers(full_name, license_number)')
        .order('created_at', { ascending: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json(data);
}

export async function POST(request) {
    const supabase = getSupabase();
    const body = await request.json();

    const { vehicle_id, driver_id, origin, destination, cargo_weight_kg, cargo_description, revenue, distance_km } = body;

    if (!vehicle_id || !driver_id || !origin || !destination || !cargo_weight_kg) {
        return NextResponse.json({ error: 'Vehicle, driver, origin, destination, and cargo weight are required.' }, { status: 400 });
    }

    // Validation 1: Cargo Weight Check
    const { data: vehicle, error: vErr } = await supabase
        .from('vehicles').select('*').eq('id', vehicle_id).single();
    if (vErr || !vehicle) return NextResponse.json({ error: 'Vehicle not found.' }, { status: 404 });

    if (Number(cargo_weight_kg) > Number(vehicle.max_load_capacity_kg)) {
        return NextResponse.json({
            error: `Cargo weight (${cargo_weight_kg} kg) exceeds vehicle max capacity (${vehicle.max_load_capacity_kg} kg).`
        }, { status: 400 });
    }

    if (vehicle.status !== 'available') {
        return NextResponse.json({ error: `Vehicle is currently "${vehicle.status}" and cannot be assigned.` }, { status: 400 });
    }

    // Validation 2: Driver License Expiry Check
    const { data: driver, error: dErr } = await supabase
        .from('drivers').select('*').eq('id', driver_id).single();
    if (dErr || !driver) return NextResponse.json({ error: 'Driver not found.' }, { status: 404 });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expiry = new Date(driver.license_expiry);
    expiry.setHours(0, 0, 0, 0);
    if (expiry < today) {
        return NextResponse.json({
            error: `Driver's license expired on ${driver.license_expiry}. Cannot assign to trip.`
        }, { status: 400 });
    }

    if (driver.status === 'suspended') {
        return NextResponse.json({ error: 'Driver is suspended and cannot be assigned.' }, { status: 400 });
    }

    // Create trip as draft
    const { data: trip, error: tErr } = await supabase.from('trips').insert([{
        vehicle_id,
        driver_id,
        origin,
        destination,
        cargo_weight_kg: Number(cargo_weight_kg),
        cargo_description: cargo_description || '',
        revenue: Number(revenue) || 0,
        distance_km: Number(distance_km) || 0,
        status: 'draft',
    }]).select('*, vehicles(name_model, license_plate), drivers(full_name)').single();

    if (tErr) return NextResponse.json({ error: tErr.message }, { status: 400 });
    return NextResponse.json(trip, { status: 201 });
}
