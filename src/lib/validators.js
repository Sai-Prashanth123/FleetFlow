/**
 * FleetFlow — Business Logic Validators
 */

/**
 * Validation 1: Cargo Weight Check
 * Prevents trip creation if cargo weight strictly exceeds vehicle max capacity.
 */
export function validateCargoWeight(cargoWeightKg, vehicleMaxCapacityKg) {
    if (cargoWeightKg > vehicleMaxCapacityKg) {
        return {
            valid: false,
            error: `Cargo weight (${cargoWeightKg} kg) exceeds vehicle max capacity (${vehicleMaxCapacityKg} kg).`,
        };
    }
    return { valid: true, error: null };
}

/**
 * Validation 2: Driver License Expiry Check
 * Blocks assigning a driver if their license is expired.
 */
export function validateDriverLicense(licenseExpiry) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expiry = new Date(licenseExpiry);
    expiry.setHours(0, 0, 0, 0);

    if (expiry < today) {
        return {
            valid: false,
            error: `Driver's license expired on ${expiry.toLocaleDateString()}. Cannot assign to trip.`,
        };
    }
    return { valid: true, error: null };
}

/**
 * Validate required fields are present and non-empty
 */
export function validateRequired(fields) {
    const errors = [];
    for (const [key, value] of Object.entries(fields)) {
        if (value === null || value === undefined || value === '') {
            errors.push(`${key} is required.`);
        }
    }
    return errors.length > 0
        ? { valid: false, errors }
        : { valid: true, errors: [] };
}

/**
 * Validate numeric field is positive
 */
export function validatePositiveNumber(value, fieldName) {
    const num = Number(value);
    if (isNaN(num) || num <= 0) {
        return { valid: false, error: `${fieldName} must be a positive number.` };
    }
    return { valid: true, error: null };
}
