import { renderPNG } from '../browser-render.js';

export async function generatePoster(request, env) {
	const config = await request.json();
	const pngBuffer = await renderPNG(config, env);

	return new Response(pngBuffer, {
		status: 200,
		headers: {
			'Content-Type': 'image/png',
			'Content-Disposition': `attachment; filename="MapToPoster-${Date.now()}.png"`
		}
	});
}
