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

    const [vehiclesRes, tripsRes, maintenanceRes, expensesRes] = await Promise.all([
        supabase.from('vehicles').select('*'),
        supabase.from('trips').select('*'),
        supabase.from('maintenance_logs').select('*'),
        supabase.from('expenses').select('*'),
    ]);

    const vehicles = vehiclesRes.data || [];
    const trips = tripsRes.data || [];
    const maintenance = maintenanceRes.data || [];
    const expenses = expensesRes.data || [];

    // Per-vehicle analytics
    const vehicleAnalytics = vehicles.map(vehicle => {
        const vehicleTrips = trips.filter(t => t.vehicle_id === vehicle.id && t.status === 'completed');
        const vehicleExpenses = expenses.filter(e => e.vehicle_id === vehicle.id);
        const vehicleMaintenance = maintenance.filter(m => m.vehicle_id === vehicle.id);

        // Total distance
        const totalDistance = vehicleTrips.reduce((sum, t) => sum + Number(t.distance_km || 0), 0);

        // Total revenue
        const totalRevenue = vehicleTrips.reduce((sum, t) => sum + Number(t.revenue || 0), 0);

        // Fuel expenses
        const fuelExpenses = vehicleExpenses.filter(e => e.category === 'fuel');
        const totalFuelCost = fuelExpenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
        const totalFuelLiters = fuelExpenses.reduce((sum, e) => sum + Number(e.fuel_liters || 0), 0);

        // Maintenance cost
        const maintenanceCost = vehicleMaintenance.reduce((sum, m) => sum + Number(m.cost || 0), 0);
        const expenseMaintenanceCost = vehicleExpenses
            .filter(e => e.category === 'maintenance')
            .reduce((sum, e) => sum + Number(e.amount || 0), 0);

        const totalMaintenanceCost = maintenanceCost + expenseMaintenanceCost;

        // Total Operational Cost = Fuel + Maintenance
        const totalOperationalCost = totalFuelCost + totalMaintenanceCost;

        // Fuel Efficiency (km / L)
        const fuelEfficiency = totalFuelLiters > 0 ? (totalDistance / totalFuelLiters).toFixed(2) : 'N/A';

        // Vehicle ROI = (Revenue - (Maintenance + Fuel)) / Acquisition Cost
        const acquisitionCost = Number(vehicle.acquisition_cost || 0);
        const roi = acquisitionCost > 0
            ? (((totalRevenue - totalOperationalCost) / acquisitionCost) * 100).toFixed(2)
            : 'N/A';

        return {
            id: vehicle.id,
            name_model: vehicle.name_model,
            license_plate: vehicle.license_plate,
            status: vehicle.status,
            totalTrips: vehicleTrips.length,
            totalDistance,
            totalRevenue,
            totalFuelCost,
            totalFuelLiters,
            totalMaintenanceCost,
            totalOperationalCost,
            fuelEfficiency,
            roi,
            acquisitionCost,
        };
    });

    // Fleet-wide totals
    const fleetTotals = {
        totalRevenue: vehicleAnalytics.reduce((sum, v) => sum + v.totalRevenue, 0),
        totalFuelCost: vehicleAnalytics.reduce((sum, v) => sum + v.totalFuelCost, 0),
        totalMaintenanceCost: vehicleAnalytics.reduce((sum, v) => sum + v.totalMaintenanceCost, 0),
        totalOperationalCost: vehicleAnalytics.reduce((sum, v) => sum + v.totalOperationalCost, 0),
        totalDistance: vehicleAnalytics.reduce((sum, v) => sum + v.totalDistance, 0),
        totalTrips: vehicleAnalytics.reduce((sum, v) => sum + v.totalTrips, 0),
    };

    return NextResponse.json({ vehicleAnalytics, fleetTotals });
}
