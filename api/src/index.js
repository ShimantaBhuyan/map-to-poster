import { generatePoster } from './routes/generate.js';
import { listThemes } from './routes/themes.js';
import { listPresets } from './routes/presets.js';
import { geocode } from './routes/geocode.js';
import { getRoute } from './routes/route.js';

function corsHeaders() {
	return {
		'Access-Control-Allow-Origin': '*',
		'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
		'Access-Control-Allow-Headers': 'Content-Type',
	};
}

export default {
	async fetch(request, env) {
		if (request.method === 'OPTIONS') {
			return new Response(null, { status: 204, headers: corsHeaders() });
		}

		const url = new URL(request.url);
		const pathname = url.pathname;

		try {
			let response;
			if (pathname === '/api/generate' && request.method === 'POST') {
				response = await generatePoster(request, env);
			} else if (pathname === '/api/themes' && request.method === 'GET') {
				response = await listThemes(request, env);
			} else if (pathname === '/api/presets' && request.method === 'GET') {
				response = await listPresets(request, env);
			} else if (pathname === '/api/geocode' && request.method === 'POST') {
				response = await geocode(request, env);
			} else if (pathname === '/api/route' && request.method === 'POST') {
				response = await getRoute(request, env);
			} else {
				response = new Response(JSON.stringify({ error: 'Not found' }), {
					status: 404,
					headers: { 'Content-Type': 'application/json', ...corsHeaders() }
				});
			}

			// Add CORS headers to all responses
			const headers = new Headers(response.headers);
			for (const [key, val] of Object.entries(corsHeaders())) {
				headers.set(key, val);
			}
			return new Response(response.body, { status: response.status, headers });
		} catch (err) {
			console.error('API Error:', err);
			return new Response(JSON.stringify({ error: err.message }), {
				status: 500,
				headers: { 'Content-Type': 'application/json', ...corsHeaders() }
			});
		}
	}
};
