import { state, updateState } from '../core/state.js';
import {
	updateMapPosition,
	updateMapTheme,
	updateArtisticStyle,
	updateMarkerStyles,
	updateRouteStyles,
	waitForTilesLoad,
	waitForArtisticIdle
} from '../map/map-init.js';
import { updateRouteGeometry } from '../map/route-manager.js';
import { getSelectedTheme, getSelectedArtisticTheme } from '../core/state.js';
import { exportToPNGBlob } from '../core/export.js';
import { themes } from '../core/themes.js';
import { artisticThemes } from '../core/artistic-themes.js';

/**
 * Parse URL search params and apply them as initial state.
 * Supports all SAVED_KEYS plus convenience aliases.
 *
 * Example URL:
 *   ?lat=12.9767&lon=77.5899&zoom=12
 *   &city=BENGALURU&country=INDIA
 *   &theme=minimal&artisticTheme=golden_era&renderMode=artistic
 *   &width=1080&height=1080
 *   &overlay=vignette&overlaySize=medium&overlayX=0.5&overlayY=0.85
 *   &showMarker=true&markerIcon=pin&markerSize=1
 *   &showRoute=true&routeStart=12.97,77.58&routeEnd=12.92,77.60
 *   &cityFont=Playfair+Display&countryFont=Outfit
 *   &mat=true&matWidth=40
 *   &showLabels=true&showCountry=true&showCoords=true
 *   &export=true   // auto-trigger export after loading
 */

function parseBool(v) {
	if (v === undefined || v === null) return undefined;
	const s = String(v).toLowerCase().trim();
	if (s === 'true' || s === '1' || s === 'yes' || s === 'on') return true;
	if (s === 'false' || s === '0' || s === 'no' || s === 'off') return false;
	return undefined;
}

function parseNumber(v) {
	if (v === undefined || v === null) return undefined;
	const n = Number(String(v).replace(/,/g, '.'));
	return Number.isFinite(n) ? n : undefined;
}

function parseLatLonPair(v) {
	if (!v) return null;
	const parts = String(v).split(',').map(s => s.trim());
	if (parts.length !== 2) return null;
	const lat = parseNumber(parts[0]);
	const lon = parseNumber(parts[1]);
	if (lat === undefined || lon === undefined) return null;
	return [lat, lon];
}

function parseMarkers(v) {
	if (!v) return undefined;
	const pairs = String(v).split(';');
	const markers = [];
	for (const p of pairs) {
		const pair = parseLatLonPair(p);
		if (pair) markers.push({ lat: pair[0], lon: pair[1] });
	}
	return markers.length > 0 ? markers : undefined;
}

export function parseUrlParams() {
	const params = new URLSearchParams(window.location.search);
	const updates = {};

	// Direct state keys
	const directMappings = {
		lat: 'lat',
		lon: 'lon',
		zoom: 'zoom',
		city: 'city',
		country: 'country',
		cityOverride: 'cityOverride',
		countryOverride: 'countryOverride',
		cityFont: 'cityFont',
		countryFont: 'countryFont',
		coordsFont: 'coordsFont',
		theme: 'theme',
		artisticTheme: 'artisticTheme',
		renderMode: 'renderMode',
		width: 'width',
		height: 'height',
		overlayBgType: 'overlayBgType',
		overlaySize: 'overlaySize',
		overlayX: 'overlayX',
		overlayY: 'overlayY',
		markerIcon: 'markerIcon',
		matWidth: 'matWidth',
		matBorderWidth: 'matBorderWidth',
		matBorderOpacity: 'matBorderOpacity'
	};

	for (const [paramKey, stateKey] of Object.entries(directMappings)) {
		if (params.has(paramKey)) {
			const v = params.get(paramKey);
			if (['lat', 'lon', 'zoom', 'overlayX', 'overlayY', 'markerSize', 'matWidth', 'matBorderWidth', 'matBorderOpacity', 'width', 'height'].includes(stateKey)) {
				const n = parseNumber(v);
				if (n !== undefined) updates[stateKey] = n;
			} else {
				updates[stateKey] = v;
			}
		}
	}

	// Boolean flags
	const boolMappings = {
		showMarker: 'showMarker',
		showRoute: 'showRoute',
		showLabels: 'showLabels',
		showCountry: 'showCountry',
		showCoords: 'showCoords',
		mat: 'matEnabled',
		matShowBorder: 'matShowBorder'
	};

	for (const [paramKey, stateKey] of Object.entries(boolMappings)) {
		if (params.has(paramKey)) {
			const b = parseBool(params.get(paramKey));
			if (b !== undefined) updates[stateKey] = b;
		}
	}

	// Markers
	if (params.has('markers')) {
		const m = parseMarkers(params.get('markers'));
		if (m) updates.markers = m;
	}

	// Marker size (special: URL param is absolute size, state stores relative)
	if (params.has('markerSize')) {
		const n = parseNumber(params.get('markerSize'));
		if (n !== undefined) updates.markerSize = n;
	}

	// Route start / end
	if (params.has('routeStart')) {
		const pair = parseLatLonPair(params.get('routeStart'));
		if (pair) {
			updates.routeStartLat = pair[0];
			updates.routeStartLon = pair[1];
			updates.showRoute = true;
		}
	}

	if (params.has('routeEnd')) {
		const pair = parseLatLonPair(params.get('routeEnd'));
		if (pair) {
			updates.routeEndLat = pair[0];
			updates.routeEndLon = pair[1];
			updates.showRoute = true;
		}
	}

	// Via points
	if (params.has('routeVia')) {
		const viaPoints = [];
		const pairs = String(params.get('routeVia')).split(';');
		for (const p of pairs) {
			const pair = parseLatLonPair(p);
			if (pair) viaPoints.push({ lat: pair[0], lon: pair[1] });
		}
		if (viaPoints.length > 0) {
			updates.routeViaPoints = viaPoints;
		}
	}

	// Convenience aliases for overlay
	if (params.has('overlay')) {
		updates.overlayBgType = params.get('overlay');
	}

	return {
		updates,
		autoExport: parseBool(params.get('export')) === true,
		autoClose: parseBool(params.get('autoClose')) === true
	};
}

export async function applyUrlParams() {
	const { updates, autoExport, autoClose } = parseUrlParams();

	if (Object.keys(updates).length === 0 && !autoExport) {
		return { applied: false };
	}

	updateState(updates);

	// Normalize theme ↔ artisticTheme based on renderMode
	if (state.renderMode === 'artistic' && updates.theme !== undefined && updates.artisticTheme === undefined) {
		state.artisticTheme = updates.theme;
		updates.artisticTheme = updates.theme;
	}
	if (state.renderMode === 'tile' && updates.artisticTheme !== undefined && updates.theme === undefined) {
		state.theme = updates.artisticTheme;
		updates.theme = updates.artisticTheme;
	}
	// Auto-infer renderMode from theme name when not explicitly set
	if (updates.renderMode === undefined && updates.theme !== undefined && updates.artisticTheme === undefined) {
		if (artisticThemes[updates.theme]) {
			state.renderMode = 'artistic';
			state.artisticTheme = updates.theme;
			updates.renderMode = 'artistic';
			updates.artisticTheme = updates.theme;
		}
	}

	// Trigger side effects
	if (updates.lat !== undefined || updates.lon !== undefined || updates.zoom !== undefined) {
		updateMapPosition(updates.lat, updates.lon, updates.zoom);
	}

	if (updates.theme !== undefined && state.renderMode === 'tile') {
		const theme = getSelectedTheme();
		if (theme && theme.tileUrl) updateMapTheme(theme.tileUrl);
	}

	if (updates.artisticTheme !== undefined && state.renderMode === 'artistic') {
		const theme = getSelectedArtisticTheme();
		updateArtisticStyle(theme);
	}

	updateMarkerStyles(state);

	if (updates.showRoute) {
		await updateRouteGeometry();
		updateRouteStyles(state);
	} else {
		updateRouteStyles(state);
	}

	// Auto-export if requested
	if (autoExport) {
		console.log('[URL Params] Auto-export requested, renderMode:', state.renderMode);
		// Wait for map to be ready
		if (state.renderMode === 'artistic') {
			console.log('[URL Params] Waiting for artistic idle...');
			await waitForArtisticIdle(5000);
			console.log('[URL Params] Artistic idle done.');
		} else {
			console.log('[URL Params] Waiting for tiles load...');
			await waitForTilesLoad(5000);
			console.log('[URL Params] Tiles load done.');
		}

		const posterContainer = document.getElementById('poster-container');
		console.log('[URL Params] posterContainer found:', !!posterContainer);
		if (posterContainer) {
			try {
				console.log('[URL Params] Starting exportToPNGBlob...');
				const blob = await exportToPNGBlob(posterContainer);
				console.log('[URL Params] exportToPNGBlob done, blob size:', blob?.size);
				const dataUrl = await blobToDataURL(blob);
				console.log('[URL Params] blobToDataURL done, dataUrl length:', dataUrl?.length);

				// Signal completion for headless browser mode
				if (window.parent !== window) {
					window.parent.postMessage({ type: 'export-done', dataUrl }, '*');
				}
				window.postMessage({ type: 'export-done', dataUrl }, '*');
				console.log('[URL Params] Sent export-done message.');

				// If autoClose is set, close the tab after a brief delay
				if (autoClose) {
					setTimeout(() => {
						window.close();
					}, 500);
				}
			} catch (err) {
				console.error('Auto-export failed:', err);
				window.postMessage({ type: 'export-error', error: err.message }, '*');
				if (window.parent !== window) {
					window.parent.postMessage({ type: 'export-error', error: err.message }, '*');
				}
			}
		}
	}

	return { applied: true, autoExport, autoClose };
}

function blobToDataURL(blob) {
	return new Promise((resolve, reject) => {
		const reader = new FileReader();
		reader.onloadend = () => resolve(reader.result);
		reader.onerror = reject;
		reader.readAsDataURL(blob);
	});
}
