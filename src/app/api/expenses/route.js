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
        .from('expenses')
        .select('*, vehicles(name_model, license_plate)')
        .order('created_at', { ascending: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json(data);
}

export async function POST(request) {
    const supabase = getSupabase();
    const body = await request.json();

    const { vehicle_id, trip_id, category, amount, fuel_liters, expense_date, notes } = body;

    if (!vehicle_id || !amount || !category) {
        return NextResponse.json({ error: 'Vehicle, amount, and category are required.' }, { status: 400 });
    }

    if (Number(amount) < 0) {
        return NextResponse.json({ error: 'Amount must be non-negative.' }, { status: 400 });
    }

    const { data, error } = await supabase.from('expenses').insert([{
        vehicle_id,
        trip_id: trip_id || null,
        category,
        amount: Number(amount),
        fuel_liters: fuel_liters ? Number(fuel_liters) : null,
        expense_date: expense_date || new Date().toISOString().split('T')[0],
        notes: notes || '',
    }]).select('*, vehicles(name_model, license_plate)').single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json(data, { status: 201 });
}
