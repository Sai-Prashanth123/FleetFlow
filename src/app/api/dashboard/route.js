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

    // Fetch all data in parallel
    const [vehiclesRes, tripsRes, maintenanceRes, expensesRes, driversRes] = await Promise.all([
        supabase.from('vehicles').select('*'),
        supabase.from('trips').select('*'),
        supabase.from('maintenance_logs').select('*'),
        supabase.from('expenses').select('*'),
        supabase.from('drivers').select('*'),
    ]);

    const vehicles = vehiclesRes.data || [];
    const trips = tripsRes.data || [];
    const maintenance = maintenanceRes.data || [];
    const expenses = expensesRes.data || [];
    const drivers = driversRes.data || [];

    // Active Fleet (vehicles not out_of_service)
    const activeFleet = vehicles.filter(v => v.status !== 'out_of_service').length;

    // Maintenance Alerts (vehicles in_shop or maintenance due soon)
    const maintenanceAlerts = vehicles.filter(v => v.status === 'in_shop').length;

    // Utilization Rate (on_trip / (available + on_trip))
    const onTrip = vehicles.filter(v => v.status === 'on_trip').length;
    const available = vehicles.filter(v => v.status === 'available').length;
    const utilizationRate = (onTrip + available) > 0
        ? Math.round((onTrip / (onTrip + available)) * 100)
        : 0;

    // Pending Cargo (draft trips)
    const pendingCargo = trips.filter(t => t.status === 'draft').length;

    // Total revenue
    const totalRevenue = trips
        .filter(t => t.status === 'completed')
        .reduce((sum, t) => sum + Number(t.revenue || 0), 0);

    // Total expenses
    const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);

    // Active drivers
    const activeDrivers = drivers.filter(d => d.status === 'on_duty').length;

    // Completed trips
    const completedTrips = trips.filter(t => t.status === 'completed').length;

    return NextResponse.json({
        activeFleet,
        maintenanceAlerts,
        utilizationRate,
        pendingCargo,
        totalRevenue,
        totalExpenses,
        activeDrivers,
        completedTrips,
        totalVehicles: vehicles.length,
        totalDrivers: drivers.length,
        recentTrips: trips.slice(0, 5),
        vehiclesByStatus: {
            available,
            on_trip: onTrip,
            in_shop: vehicles.filter(v => v.status === 'in_shop').length,
            out_of_service: vehicles.filter(v => v.status === 'out_of_service').length,
        },
    });
}
