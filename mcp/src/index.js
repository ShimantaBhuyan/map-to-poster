import { handleToolCall, listTools } from './tools.js';

function corsHeaders() {
	return {
		'Access-Control-Allow-Origin': '*',
		'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
		'Access-Control-Allow-Headers': 'Content-Type',
	};
}

function jsonResponse(data, status = 200) {
	return new Response(JSON.stringify(data), {
		status,
		headers: { 'Content-Type': 'application/json', ...corsHeaders() }
	});
}

export default {
	async fetch(request, env) {
		if (request.method === 'OPTIONS') {
			return new Response(null, { status: 204, headers: corsHeaders() });
		}

		const url = new URL(request.url);

		try {
			if (url.pathname === '/mcp/tools') {
				return jsonResponse({ tools: listTools() });
			}

			if (url.pathname === '/mcp/call' && request.method === 'POST') {
				const body = await request.json();
				const result = await handleToolCall(body, env);
				return jsonResponse(result);
			}

			return jsonResponse({ error: 'Not found' }, 404);
		} catch (err) {
			return jsonResponse({ error: err.message }, 500);
		}
	}
};
