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
    const { data, error } = await supabase.from('drivers').select('*').order('created_at', { ascending: false });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json(data);
}

export async function POST(request) {
    const supabase = getSupabase();
    const body = await request.json();

    const { full_name, license_number, license_expiry, safety_score, status } = body;

    if (!full_name || !license_number || !license_expiry) {
        return NextResponse.json({ error: 'Name, license number, and license expiry are required.' }, { status: 400 });
    }

    const { data, error } = await supabase.from('drivers').insert([{
        full_name,
        license_number,
        license_expiry,
        safety_score: Number(safety_score) || 100,
        status: status || 'off_duty',
    }]).select().single();

    if (error) {
        if (error.code === '23505') {
            return NextResponse.json({ error: 'A driver with this license number already exists.' }, { status: 409 });
        }
        return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json(data, { status: 201 });
}
