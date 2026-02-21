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
        .from('maintenance_logs')
        .select('*, vehicles(name_model, license_plate)')
        .order('created_at', { ascending: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json(data);
}

export async function POST(request) {
    const supabase = getSupabase();
    const body = await request.json();

    const { vehicle_id, type, description, cost, service_date, next_due_date } = body;

    if (!vehicle_id || !description) {
        return NextResponse.json({ error: 'Vehicle and description are required.' }, { status: 400 });
    }

    const { data, error } = await supabase.from('maintenance_logs').insert([{
        vehicle_id,
        type: type || 'preventative',
        description,
        cost: Number(cost) || 0,
        service_date: service_date || new Date().toISOString().split('T')[0],
        next_due_date: next_due_date || null,
    }]).select('*, vehicles(name_model, license_plate)').single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    // Auto-update vehicle status to "in_shop"
    await supabase.from('vehicles').update({ status: 'in_shop' }).eq('id', vehicle_id);

    return NextResponse.json(data, { status: 201 });
}
