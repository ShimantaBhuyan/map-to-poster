export async function geocode(request, env) {
	const { query, limit = 15 } = await request.json();

	if (!query || query.length < 2) {
		return new Response(JSON.stringify({ error: 'Query must be at least 2 characters' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' }
		});
	}

	const url = `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=${limit}&addressdetails=1`;
	const response = await fetch(url, {
		headers: {
			'Accept': 'application/json',
			'User-Agent': 'MapToPoster/1.0'
		}
	});

	if (!response.ok) {
		const text = await response.text();
		throw new Error(`Geocoding service returned ${response.status}: ${text.slice(0, 200)}`);
	}

	const data = await response.json();

	const results = data.map(item => ({
		name: item.display_name,
		lat: parseFloat(item.lat),
		lon: parseFloat(item.lon),
		shortName: item.name || (item.display_name && item.display_name.split(',')[0]) || item.display_name,
		country: item.address ? item.address.country : ''
	}));

	return new Response(JSON.stringify(results), {
		headers: { 'Content-Type': 'application/json' }
	});
}
