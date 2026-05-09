import { tool } from "@opencode-ai/plugin";
import path from "path";

const DEFAULT_BASE_URL = "http://localhost:8787";

async function apiFetch(baseUrl: string, endpoint: string, options?: RequestInit) {
	const url = `${baseUrl.replace(/\/$/, "")}${endpoint}`;
	const res = await fetch(url, options);
	if (!res.ok) {
		const text = await res.text();
		throw new Error(`API error ${res.status}: ${text}`);
	}
	return res;
}

export const generate = tool({
	description: "Generate a map poster PNG image via the MapToPoster REST API",
	args: {
		baseUrl: tool.schema.string().optional().describe("API base URL (default: http://localhost:8787)"),
		lat: tool.schema.number().describe("Latitude"),
		lon: tool.schema.number().describe("Longitude"),
		zoom: tool.schema.number().optional().describe("Zoom level"),
		renderMode: tool.schema.string().optional().describe("Render mode: tile or artistic"),
		theme: tool.schema.string().optional().describe("Standard theme ID (e.g., minimal, dark, satellite)"),
		artisticTheme: tool.schema.string().optional().describe("Artistic theme ID (e.g., cyber_noir, aurora_glow)"),
		width: tool.schema.number().optional().describe("Output width in pixels"),
		height: tool.schema.number().optional().describe("Output height in pixels"),
		showMarker: tool.schema.boolean().optional().describe("Show a marker on the map"),
		markerLat: tool.schema.number().optional().describe("Marker latitude"),
		markerLon: tool.schema.number().optional().describe("Marker longitude"),
		showLabels: tool.schema.boolean().optional().describe("Show city/location labels"),
		showCountry: tool.schema.boolean().optional().describe("Show country name"),
		showCoords: tool.schema.boolean().optional().describe("Show coordinates"),
		city: tool.schema.string().optional().describe("City name to display"),
		country: tool.schema.string().optional().describe("Country name to display"),
		filename: tool.schema.string().optional().describe("Output filename (default: MapToPoster-{timestamp}.png)"),
	},
	async execute(args, context) {
		const baseUrl = args.baseUrl || DEFAULT_BASE_URL;
		const config: Record<string, unknown> = {
			lat: args.lat,
			lon: args.lon,
		};
		if (args.zoom !== undefined) config.zoom = args.zoom;
		if (args.renderMode) config.renderMode = args.renderMode;
		if (args.theme) config.theme = args.theme;
		if (args.artisticTheme) config.artisticTheme = args.artisticTheme;
		if (args.width) config.width = args.width;
		if (args.height) config.height = args.height;
		if (args.showMarker !== undefined) config.showMarker = args.showMarker;
		if (args.markerLat !== undefined) config.markerLat = args.markerLat;
		if (args.markerLon !== undefined) config.markerLon = args.markerLon;
		if (args.showLabels !== undefined) config.showLabels = args.showLabels;
		if (args.showCountry !== undefined) config.showCountry = args.showCountry;
		if (args.showCoords !== undefined) config.showCoords = args.showCoords;
		if (args.city) config.city = args.city;
		if (args.country) config.country = args.country;

		const res = await apiFetch(baseUrl, "/api/generate", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(config),
		});

		const buffer = await res.arrayBuffer();
		const filename = args.filename || `MapToPoster-${Date.now()}.png`;
		const filepath = path.join(context.directory, filename);
		await Bun.write(filepath, buffer);
		return `Generated poster saved to ${filepath} (${buffer.byteLength} bytes)`;
	},
});

export const themes = tool({
	description: "List available MapToPoster map themes (standard and artistic)",
	args: {
		baseUrl: tool.schema.string().optional().describe("API base URL (default: http://localhost:8787)"),
	},
	async execute(args) {
		const baseUrl = args.baseUrl || DEFAULT_BASE_URL;
		const res = await apiFetch(baseUrl, "/api/themes");
		const data = await res.json();
		return JSON.stringify(data, null, 2);
	},
});

export const presets = tool({
	description: "List available MapToPoster output size presets",
	args: {
		baseUrl: tool.schema.string().optional().describe("API base URL (default: http://localhost:8787)"),
	},
	async execute(args) {
		const baseUrl = args.baseUrl || DEFAULT_BASE_URL;
		const res = await apiFetch(baseUrl, "/api/presets");
		const data = await res.json();
		return JSON.stringify(data, null, 2);
	},
});

export const geocode = tool({
	description: "Geocode a location query using the MapToPoster API",
	args: {
		baseUrl: tool.schema.string().optional().describe("API base URL (default: http://localhost:8787)"),
		query: tool.schema.string().describe("Location query (e.g., 'Tokyo, Japan')"),
		limit: tool.schema.number().optional().describe("Maximum number of results (default: 5)"),
	},
	async execute(args) {
		const baseUrl = args.baseUrl || DEFAULT_BASE_URL;
		const res = await apiFetch(baseUrl, "/api/geocode", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ query: args.query, limit: args.limit ?? 5 }),
		});
		const data = await res.json();
		return JSON.stringify(data, null, 2);
	},
});

export const route = tool({
	description: "Get a driving route between two or more points using the MapToPoster API",
	args: {
		baseUrl: tool.schema.string().optional().describe("API base URL (default: http://localhost:8787)"),
		points: tool.schema.array(tool.schema.array(tool.schema.number())).describe("Array of [lat, lon] points"),
	},
	async execute(args) {
		const baseUrl = args.baseUrl || DEFAULT_BASE_URL;
		const res = await apiFetch(baseUrl, "/api/route", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ points: args.points }),
		});
		const data = await res.json();
		return JSON.stringify(data, null, 2);
	},
});
