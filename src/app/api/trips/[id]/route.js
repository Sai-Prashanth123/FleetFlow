import { createClient } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';

function getSupabase() {
    return createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    );
}

export async function PUT(request, { params }) {
    const supabase = getSupabase();
    const { id } = await params;
    const body = await request.json();
    const { action, ...updates } = body;

    // Get current trip
    const { data: trip, error: fetchErr } = await supabase
        .from('trips').select('*').eq('id', id).single();
    if (fetchErr || !trip) return NextResponse.json({ error: 'Trip not found.' }, { status: 404 });

    // Handle lifecycle actions
    if (action === 'dispatch') {
        if (trip.status !== 'draft') {
            return NextResponse.json({ error: 'Only draft trips can be dispatched.' }, { status: 400 });
        }

        // Re-validate driver license
        const { data: driver } = await supabase.from('drivers').select('*').eq('id', trip.driver_id).single();
        if (driver) {
            const today = new Date(); today.setHours(0, 0, 0, 0);
            const expiry = new Date(driver.license_expiry); expiry.setHours(0, 0, 0, 0);
            if (expiry < today) {
                return NextResponse.json({ error: `Driver's license expired. Cannot dispatch.` }, { status: 400 });
            }
        }

        // Update trip status to dispatched
        const { data: updated, error: uErr } = await supabase
            .from('trips')
            .update({ status: 'dispatched', dispatched_at: new Date().toISOString() })
            .eq('id', id)
            .select()
            .single();
        if (uErr) return NextResponse.json({ error: uErr.message }, { status: 400 });

        // Auto-update vehicle & driver status to on_trip
        await supabase.from('vehicles').update({ status: 'on_trip' }).eq('id', trip.vehicle_id);
        await supabase.from('drivers').update({ status: 'on_duty' }).eq('id', trip.driver_id);

        return NextResponse.json(updated);
    }

    if (action === 'complete') {
        if (trip.status !== 'dispatched') {
            return NextResponse.json({ error: 'Only dispatched trips can be completed.' }, { status: 400 });
        }

        const finalDistance = updates.distance_km || trip.distance_km;
        const finalRevenue = updates.revenue || trip.revenue;

        const { data: updated, error: uErr } = await supabase
            .from('trips')
            .update({
                status: 'completed',
                completed_at: new Date().toISOString(),
                distance_km: finalDistance,
                revenue: finalRevenue,
            })
            .eq('id', id)
            .select()
            .single();
        if (uErr) return NextResponse.json({ error: uErr.message }, { status: 400 });

        // Auto-update vehicle & driver status back to available
        await supabase.from('vehicles').update({ status: 'available' }).eq('id', trip.vehicle_id);
        await supabase.from('drivers').update({ status: 'off_duty' }).eq('id', trip.driver_id);

        // Increment driver's completed trips count
        await supabase.rpc('increment_driver_trips', { driver_uuid: trip.driver_id }).catch(() => {
            // Fallback: manual increment
            supabase.from('drivers')
                .select('total_trips_completed')
                .eq('id', trip.driver_id)
                .single()
                .then(({ data: d }) => {
                    if (d) {
                        supabase.from('drivers')
                            .update({ total_trips_completed: (d.total_trips_completed || 0) + 1 })
                            .eq('id', trip.driver_id)
                            .then(() => { });
                    }
                });
        });

        return NextResponse.json(updated);
    }

    if (action === 'cancel') {
        if (trip.status === 'completed') {
            return NextResponse.json({ error: 'Completed trips cannot be cancelled.' }, { status: 400 });
        }

        const { data: updated, error: uErr } = await supabase
            .from('trips')
            .update({ status: 'cancelled' })
            .eq('id', id)
            .select()
            .single();
        if (uErr) return NextResponse.json({ error: uErr.message }, { status: 400 });

        // If was dispatched, revert vehicle & driver status
        if (trip.status === 'dispatched') {
            await supabase.from('vehicles').update({ status: 'available' }).eq('id', trip.vehicle_id);
            await supabase.from('drivers').update({ status: 'off_duty' }).eq('id', trip.driver_id);
        }

        return NextResponse.json(updated);
    }

    // Generic update (non-lifecycle)
    const { data, error } = await supabase
        .from('trips').update(updates).eq('id', id).select().single();
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json(data);
}
