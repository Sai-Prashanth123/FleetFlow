import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

function getSupabase() {
    return createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
}

export async function GET(_request, { params }) {
    const supabase = getSupabase();
    const { id } = await params;
    const { data, error } = await supabase.from('vehicles').select('*').eq('id', id).single();
    if (error) return NextResponse.json({ error: error.message }, { status: 404 });
    return NextResponse.json(data);
}

export async function PUT(request, { params }) {
    const supabase = getSupabase();
    const { id } = await params;
    const body = await request.json();

    const updates = {};
    if (body.name_model !== undefined) updates.name_model = body.name_model;
    if (body.license_plate !== undefined) updates.license_plate = body.license_plate.toUpperCase();
    if (body.max_load_capacity_kg !== undefined) updates.max_load_capacity_kg = Number(body.max_load_capacity_kg);
    if (body.odometer_km !== undefined) updates.odometer_km = Number(body.odometer_km);
    if (body.status !== undefined) updates.status = body.status;
    if (body.vehicle_type !== undefined) updates.vehicle_type = body.vehicle_type;
    if (body.region !== undefined) updates.region = body.region;
    if (body.acquisition_cost !== undefined) updates.acquisition_cost = Number(body.acquisition_cost);

    const { data, error } = await supabase.from('vehicles').update(updates).eq('id', id).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json(data);
}

export async function DELETE(_request, { params }) {
    const supabase = getSupabase();
    const { id } = await params;
    const { error } = await supabase.from('vehicles').delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ message: 'Vehicle deleted' });
}
