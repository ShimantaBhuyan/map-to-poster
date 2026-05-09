export async function getRoute(request, env) {
	const { points } = await request.json();

	if (!points || !Array.isArray(points) || points.length < 2) {
		return new Response(JSON.stringify({ error: 'At least 2 points required' }), {
			status: 400,
			headers: { 'Content-Type': 'application/json' }
		});
	}

	const coordsStr = points.map(p => `${p[1]},${p[0]}`).join(';');
	const url = `https://router.project-osrm.org/route/v1/driving/${coordsStr}?overview=full&geometries=geojson`;

	const response = await fetch(url);
	const data = await response.json();

	if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
		return new Response(JSON.stringify({
			geometry: data.routes[0].geometry.coordinates
		}), {
			headers: { 'Content-Type': 'application/json' }
		});
	}

	// Fallback: straight line
	return new Response(JSON.stringify({
		geometry: points.map(p => [p[1], p[0]])
	}), {
		headers: { 'Content-Type': 'application/json' }
	});
}
