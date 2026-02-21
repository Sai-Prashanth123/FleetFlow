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
    const { data, error } = await supabase.from('drivers').select('*').eq('id', id).single();
    if (error) return NextResponse.json({ error: error.message }, { status: 404 });
    return NextResponse.json(data);
}

export async function PUT(request, { params }) {
    const supabase = getSupabase();
    const { id } = await params;
    const body = await request.json();

    const updates = {};
    if (body.full_name !== undefined) updates.full_name = body.full_name;
    if (body.license_number !== undefined) updates.license_number = body.license_number;
    if (body.license_expiry !== undefined) updates.license_expiry = body.license_expiry;
    if (body.safety_score !== undefined) updates.safety_score = Number(body.safety_score);
    if (body.status !== undefined) updates.status = body.status;
    if (body.total_trips_completed !== undefined) updates.total_trips_completed = Number(body.total_trips_completed);

    const { data, error } = await supabase.from('drivers').update(updates).eq('id', id).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json(data);
}

export async function DELETE(_request, { params }) {
    const supabase = getSupabase();
    const { id } = await params;
    const { error } = await supabase.from('drivers').delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ message: 'Driver deleted' });
}
