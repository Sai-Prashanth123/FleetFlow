import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

function getSupabase() {
    return createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
}

export async function GET(request) {
    const supabase = getSupabase();
    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const type = searchParams.get('type');
    const region = searchParams.get('region');

    let query = supabase.from('vehicles').select('*').order('created_at', { ascending: false });

    if (status) query = query.eq('status', status);
    if (type) query = query.eq('vehicle_type', type);
    if (region) query = query.ilike('region', `%${region}%`);

    const { data, error } = await query;
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json(data);
}

export async function POST(request) {
    const supabase = getSupabase();
    const body = await request.json();

    const { name_model, license_plate, max_load_capacity_kg, odometer_km, vehicle_type, region, acquisition_cost } = body;

    if (!name_model || !license_plate || !max_load_capacity_kg) {
        return NextResponse.json({ error: 'Name, license plate, and max load capacity are required.' }, { status: 400 });
    }

    if (Number(max_load_capacity_kg) <= 0) {
        return NextResponse.json({ error: 'Max load capacity must be positive.' }, { status: 400 });
    }

    const { data, error } = await supabase.from('vehicles').insert([{
        name_model,
        license_plate: license_plate.toUpperCase(),
        max_load_capacity_kg: Number(max_load_capacity_kg),
        odometer_km: Number(odometer_km) || 0,
        vehicle_type: vehicle_type || 'truck',
        region: region || 'Default',
        acquisition_cost: Number(acquisition_cost) || 0,
        status: 'available',
    }]).select().single();

    if (error) {
        if (error.code === '23505') {
            return NextResponse.json({ error: 'A vehicle with this license plate already exists.' }, { status: 409 });
        }
        return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json(data, { status: 201 });
}
