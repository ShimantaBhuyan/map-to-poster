const REST_ENDPOINTS = {
	themes: '/api/themes',
	presets: '/api/presets',
	generate: '/api/generate',
	geocode: '/api/geocode',
	route: '/api/route'
};

function getRestUrl(env, path) {
	const base = env.REST_API_URL || 'http://localhost:8787';
	return `${base}${path}`;
}

async function blobToBase64(blob) {
	const arr = await blob.arrayBuffer();
	const bytes = new Uint8Array(arr);
	let binary = '';
	for (let i = 0; i < bytes.byteLength; i++) {
		binary += String.fromCharCode(bytes[i]);
	}
	return btoa(binary);
}

export function listTools() {
	return [
		{
			name: 'configure_poster',
			description: 'Set full poster config in one call. Any fields provided will override the current session config.',
			parameters: {
				type: 'object',
				properties: {
					lat: { type: 'number', description: 'Latitude' },
					lon: { type: 'number', description: 'Longitude' },
					zoom: { type: 'number', description: 'Map zoom level (1-18)' },
					city: { type: 'string', description: 'City name' },
					country: { type: 'string', description: 'Country name' },
					theme: { type: 'string', description: 'Standard theme ID' },
					artisticTheme: { type: 'string', description: 'Artistic theme ID' },
					renderMode: { type: 'string', enum: ['tile', 'artistic'] },
					width: { type: 'number', description: 'Output width in pixels' },
					height: { type: 'number', description: 'Output height in pixels' },
					overlayBgType: { type: 'string', description: 'Overlay type: none or vignette' },
					overlaySize: { type: 'string', description: 'Overlay size: none, small, medium, large' },
					overlayX: { type: 'number', description: 'Overlay X position (0-1)' },
					overlayY: { type: 'number', description: 'Overlay Y position (0-1)' },
					showMarker: { type: 'boolean' },
					markers: { type: 'array', description: 'Array of {lat, lon} objects' },
					markerIcon: { type: 'string' },
					markerSize: { type: 'number' },
					showRoute: { type: 'boolean' },
					routeStartLat: { type: 'number' },
					routeStartLon: { type: 'number' },
					routeEndLat: { type: 'number' },
					routeEndLon: { type: 'number' },
					routeViaPoints: { type: 'array', description: 'Array of {lat, lon} via points' },
					cityFont: { type: 'string' },
					countryFont: { type: 'string' },
					coordsFont: { type: 'string' },
					matEnabled: { type: 'boolean' },
					matWidth: { type: 'number' },
					matShowBorder: { type: 'boolean' },
					showLabels: { type: 'boolean' },
					showCountry: { type: 'boolean' },
					showCoords: { type: 'boolean' }
				}
			}
		},
		{
			name: 'set_location',
			description: 'Set location by coordinates or search query',
			parameters: {
				type: 'object',
				properties: {
					lat: { type: 'number' },
					lon: { type: 'number' },
					query: { type: 'string', description: 'Search query (e.g. "Tokyo")' }
				}
			}
		},
		{
			name: 'set_theme',
			description: 'Choose visual theme',
			parameters: {
				type: 'object',
				properties: {
					theme: { type: 'string', description: 'Standard theme ID' },
					artisticTheme: { type: 'string', description: 'Artistic theme ID' },
					renderMode: { type: 'string', enum: ['tile', 'artistic'] }
				}
			}
		},
		{
			name: 'add_marker',
			description: 'Add a location marker',
			parameters: {
				type: 'object',
				properties: {
					lat: { type: 'number' },
					lon: { type: 'number' },
					icon: { type: 'string' },
					size: { type: 'number' }
				},
				required: ['lat', 'lon']
			}
		},
		{
			name: 'remove_markers',
			description: 'Remove markers by index or clear all',
			parameters: {
				type: 'object',
				properties: {
					index: { type: 'number', description: 'Index to remove, omit to clear all' }
				}
			}
		},
		{
			name: 'add_route',
			description: 'Configure a route from A to B with optional via points',
			parameters: {
				type: 'object',
				properties: {
					start: { type: 'array', description: '[lat, lon]' },
					end: { type: 'array', description: '[lat, lon]' },
					via: { type: 'array', description: 'Array of [lat, lon] points' }
				},
				required: ['start', 'end']
			}
		},
		{
			name: 'configure_overlay',
			description: 'Set overlay effect and position',
			parameters: {
				type: 'object',
				properties: {
					type: { type: 'string' },
					size: { type: 'string' },
					x: { type: 'number' },
					y: { type: 'number' }
				}
			}
		},
		{
			name: 'configure_typography',
			description: 'Set fonts for city, country, and coordinates',
			parameters: {
				type: 'object',
				properties: {
					cityFont: { type: 'string' },
					countryFont: { type: 'string' },
					coordsFont: { type: 'string' }
				}
			}
		},
		{
			name: 'configure_mat',
			description: 'Set mat/passepartout',
			parameters: {
				type: 'object',
				properties: {
					enabled: { type: 'boolean' },
					width: { type: 'number' },
					border: { type: 'boolean' }
				},
				required: ['enabled']
			}
		},
		{
			name: 'set_output_size',
			description: 'Set dimensions or use a preset',
			parameters: {
				type: 'object',
				properties: {
					width: { type: 'number' },
					height: { type: 'number' },
					preset: { type: 'string', description: 'Preset name like "Instagram Square"' }
				}
			}
		},
		{
			name: 'generate_poster',
			description: 'Generate and return the PNG poster',
			parameters: {
				type: 'object',
				properties: {
					filename: { type: 'string' }
				}
			}
		},
		{
			name: 'list_themes',
			description: 'List available themes',
			parameters: {
				type: 'object',
				properties: {
					type: { type: 'string', enum: ['standard', 'artistic'] }
				}
			}
		},
		{
			name: 'list_presets',
			description: 'List output size presets',
			parameters: {
				type: 'object',
				properties: {
					group: { type: 'string' }
				}
			}
		},
		{
			name: 'get_current_config',
			description: 'Get current poster config state',
			parameters: {
				type: 'object',
				properties: {}
			}
		}
	];
}

export async function handleToolCall(body, env) {
	const { tool, params = {}, sessionConfig = {} } = body;

	// Deep-clone session config
	let config = JSON.parse(JSON.stringify(sessionConfig));

	switch (tool) {
		case 'configure_poster':
			Object.assign(config, params);
			return { config, message: 'Config updated' };

		case 'set_location': {
			if (params.query) {
				const url = getRestUrl(env, REST_ENDPOINTS.geocode);
				const res = await fetch(url, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({ query: params.query, limit: 1 })
				});
				const results = await res.json();
				if (results.length > 0) {
					config.lat = results[0].lat;
					config.lon = results[0].lon;
					config.city = results[0].shortName?.toUpperCase();
					config.country = results[0].country?.toUpperCase();
				}
			} else {
				if (params.lat !== undefined) config.lat = params.lat;
				if (params.lon !== undefined) config.lon = params.lon;
			}
			return { config, message: 'Location set' };
		}

		case 'set_theme':
			if (params.theme !== undefined) config.theme = params.theme;
			if (params.artisticTheme !== undefined) config.artisticTheme = params.artisticTheme;
			if (params.renderMode !== undefined) config.renderMode = params.renderMode;
			return { config, message: 'Theme updated' };

		case 'add_marker': {
			if (!config.markers) config.markers = [];
			config.markers.push({ lat: params.lat, lon: params.lon });
			config.showMarker = true;
			if (params.icon) config.markerIcon = params.icon;
			if (params.size !== undefined) config.markerSize = params.size;
			return { config, message: 'Marker added' };
		}

		case 'remove_markers': {
			if (params.index !== undefined && config.markers) {
				config.markers.splice(params.index, 1);
			} else {
				config.markers = [];
				config.showMarker = false;
			}
			return { config, message: 'Markers updated' };
		}

		case 'add_route': {
			config.showRoute = true;
			config.routeStartLat = params.start[0];
			config.routeStartLon = params.start[1];
			config.routeEndLat = params.end[0];
			config.routeEndLon = params.end[1];
			if (params.via) {
				config.routeViaPoints = params.via.map(p => ({ lat: p[0], lon: p[1] }));
			}
			return { config, message: 'Route configured' };
		}

		case 'configure_overlay': {
			if (params.type !== undefined) config.overlayBgType = params.type;
			if (params.size !== undefined) config.overlaySize = params.size;
			if (params.x !== undefined) config.overlayX = params.x;
			if (params.y !== undefined) config.overlayY = params.y;
			return { config, message: 'Overlay configured' };
		}

		case 'configure_typography': {
			if (params.cityFont !== undefined) config.cityFont = params.cityFont;
			if (params.countryFont !== undefined) config.countryFont = params.countryFont;
			if (params.coordsFont !== undefined) config.coordsFont = params.coordsFont;
			return { config, message: 'Typography configured' };
		}

		case 'configure_mat': {
			config.matEnabled = params.enabled;
			if (params.width !== undefined) config.matWidth = params.width;
			if (params.border !== undefined) config.matShowBorder = params.border;
			return { config, message: 'Mat configured' };
		}

		case 'set_output_size': {
			if (params.preset) {
				const url = getRestUrl(env, REST_ENDPOINTS.presets);
				const res = await fetch(url);
				const presets = await res.json();
				let found = false;
				for (const group of Object.values(presets)) {
					const preset = group.find(p => p.name === params.preset);
					if (preset) {
						config.width = preset.width;
						config.height = preset.height;
						found = true;
						break;
					}
				}
				if (!found) {
					return { config, message: `Preset "${params.preset}" not found`, error: true };
				}
			} else {
				if (params.width !== undefined) config.width = params.width;
				if (params.height !== undefined) config.height = params.height;
			}
			return { config, message: 'Output size set' };
		}

		case 'generate_poster': {
			const url = getRestUrl(env, REST_ENDPOINTS.generate);
			const res = await fetch(url, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify(config)
			});
			const blob = await res.blob();
			const base64 = await blobToBase64(blob);
			return {
				config,
				imageDataUrl: `data:image/png;base64,${base64}`,
				message: 'Poster generated successfully'
			};
		}

		case 'list_themes': {
			const url = getRestUrl(env, REST_ENDPOINTS.themes);
			const res = await fetch(url);
			const data = await res.json();
			if (params.type) {
				return { [params.type]: data[params.type] || [] };
			}
			return data;
		}

		case 'list_presets': {
			const url = getRestUrl(env, REST_ENDPOINTS.presets);
			const res = await fetch(url);
			const data = await res.json();
			if (params.group) {
				return { presets: data[params.group] || [] };
			}
			return data;
		}

		case 'get_current_config':
			return { config };

		default:
			throw new Error(`Unknown tool: ${tool}`);
	}
}
