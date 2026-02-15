const NodeGeocoder = require('node-geocoder');

const options = {
  provider: 'openstreetmap'
};

const geocoder = NodeGeocoder(options);

// Fixed Coordinates of NIT Andhra Pradesh
const VENUE_COORDS = {
    lat: 16.8325, 
    lng: 81.5293 
};

// The Haversine Formula
const getDistanceInKm = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Radius of the earth in km
    const dLat = deg2rad(lat2 - lat1);
    const dLon = deg2rad(lon2 - lon1);
    
    const a =
        Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(deg2rad(lat1)) * Math.cos(deg2rad(lat2)) *
        Math.sin(dLon / 2) * Math.sin(dLon / 2);
        
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const d = R * c; // Distance in km
    
    return d;
};

const deg2rad = (deg) => {
    return deg * (Math.PI / 180);
};

// Export the Checker Function
exports.checkDistanceEligibility = async (city) => {
    if (!city) return false;

    try {
        const res = await geocoder.geocode(city);
        
        if (!res || res.length === 0) {
            return false; // City not found
        }

        const { latitude, longitude } = res[0];
        const distance = getDistanceInKm(VENUE_COORDS.lat, VENUE_COORDS.lng, latitude, longitude);
        
        return distance > 50; // Return TRUE if distance is more than 50km
    } catch (error) {
        console.error("Geocoding error:", error);
        return false; // Fail safe
    }
};