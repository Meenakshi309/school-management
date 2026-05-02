const pool = require('../config/db');

// Haversine formula to calculate distance between two coordinates (in km)
function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in km
  const toRad = (deg) => (deg * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// POST /addSchool
async function addSchool(req, res) {
  try {
    const { name, address, latitude, longitude } = req.body;

    // --- Validation ---
    const errors = [];

    if (!name || typeof name !== 'string' || name.trim() === '') {
      errors.push('name is required and must be a non-empty string.');
    }
    if (!address || typeof address !== 'string' || address.trim() === '') {
      errors.push('address is required and must be a non-empty string.');
    }
    if (latitude === undefined || latitude === null || latitude === '') {
      errors.push('latitude is required.');
    } else if (isNaN(Number(latitude)) || Number(latitude) < -90 || Number(latitude) > 90) {
      errors.push('latitude must be a valid number between -90 and 90.');
    }
    if (longitude === undefined || longitude === null || longitude === '') {
      errors.push('longitude is required.');
    } else if (isNaN(Number(longitude)) || Number(longitude) < -180 || Number(longitude) > 180) {
      errors.push('longitude must be a valid number between -180 and 180.');
    }

    if (errors.length > 0) {
      return res.status(400).json({ success: false, errors });
    }

    const lat = parseFloat(latitude);
    const lon = parseFloat(longitude);
    const cleanName = name.trim();
    const cleanAddress = address.trim();

    // --- Insert into DB ---
    const [result] = await pool.query(
      'INSERT INTO schools (name, address, latitude, longitude) VALUES (?, ?, ?, ?)',
      [cleanName, cleanAddress, lat, lon]
    );

    return res.status(201).json({
      success: true,
      message: 'School added successfully.',
      data: {
        id: result.insertId,
        name: cleanName,
        address: cleanAddress,
        latitude: lat,
        longitude: lon,
      },
    });
  } catch (err) {
    console.error('addSchool error:', err);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
}

// GET /listSchools
async function listSchools(req, res) {
  try {
    const { latitude, longitude } = req.query;

    // --- Validation ---
    const errors = [];

    if (latitude === undefined || latitude === '') {
      errors.push('Query param latitude is required.');
    } else if (isNaN(Number(latitude)) || Number(latitude) < -90 || Number(latitude) > 90) {
      errors.push('latitude must be a valid number between -90 and 90.');
    }
    if (longitude === undefined || longitude === '') {
      errors.push('Query param longitude is required.');
    } else if (isNaN(Number(longitude)) || Number(longitude) < -180 || Number(longitude) > 180) {
      errors.push('longitude must be a valid number between -180 and 180.');
    }

    if (errors.length > 0) {
      return res.status(400).json({ success: false, errors });
    }

    const userLat = parseFloat(latitude);
    const userLon = parseFloat(longitude);

    // --- Fetch & Sort ---
    const [schools] = await pool.query('SELECT * FROM schools');

    const schoolsWithDistance = schools.map((school) => ({
      ...school,
      distance_km: parseFloat(
        haversineDistance(userLat, userLon, school.latitude, school.longitude).toFixed(2)
      ),
    }));

    schoolsWithDistance.sort((a, b) => a.distance_km - b.distance_km);

    return res.status(200).json({
      success: true,
      count: schoolsWithDistance.length,
      user_location: { latitude: userLat, longitude: userLon },
      data: schoolsWithDistance,
    });
  } catch (err) {
    console.error('listSchools error:', err);
    return res.status(500).json({ success: false, message: 'Internal server error.' });
  }
}

module.exports = { addSchool, listSchools };