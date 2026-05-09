import { state, updateState, getSelectedTheme, getSelectedArtisticTheme } from '../core/state.js';
import { themes } from '../core/themes.js';
import { artisticThemes } from '../core/artistic-themes.js';
import { searchLocation } from '../map/geocoder.js';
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
import { outputPresets } from '../core/output-presets.js';
import { exportToPNG, exportToPNGBlob } from '../core/export.js';

/**
 * MapToPoster SDK — Programmatic API for generating map posters.
 *
 * Usage:
 *   const poster = new MapToPoster();
 *   await poster.searchLocation("Tokyo");
 *   poster.setTheme("cyber_noir").setZoom(13).setOutputSize(1920, 1080);
 *   const pngBlob = await poster.exportPNG();
 */
export class MapToPoster {
	constructor() {
		this._state = state;
	}

	// ─── Location ───

	setLocation(lat, lon) {
		updateState({ lat, lon });
		updateMapPosition(lat, lon);
		return this;
	}

	async searchLocation(query) {
		const results = await searchLocation(query, { limit: 1 });
		if (results.length === 0) {
			throw new Error(`No results found for "${query}"`);
		}
		const r = results[0];
		const newMarkers = [...(state.markers || [])];
		if (newMarkers.length > 0) {
			newMarkers[0] = { lat: r.lat, lon: r.lon };
		} else {
			newMarkers.push({ lat: r.lat, lon: r.lon });
		}
		updateState({
			city: (r.shortName || r.name || '').toUpperCase(),
			country: (r.country || '').toUpperCase(),
			lat: r.lat,
			lon: r.lon,
			markers: newMarkers
		});
		updateMapPosition(r.lat, r.lon);
		updateMarkerStyles(state);
		return this;
	}

	setCity(name) {
		updateState({ cityOverride: String(name).toUpperCase() });
		return this;
	}

	setCountry(name) {
		updateState({ countryOverride: String(name).toUpperCase() });
		return this;
	}

	// ─── Zoom ───

	setZoom(level) {
		updateState({ zoom: level });
		updateMapPosition(undefined, undefined, level);
		return this;
	}

	// ─── Themes ───

	setTheme(id) {
		updateState({ theme: id });
		if (state.renderMode === 'tile') {
			const theme = getSelectedTheme();
			if (theme && theme.tileUrl) updateMapTheme(theme.tileUrl);
		}
		return this;
	}

	setArtisticTheme(id) {
		updateState({ artisticTheme: id });
		if (state.renderMode === 'artistic') {
			const theme = getSelectedArtisticTheme();
			updateArtisticStyle(theme);
			updateRouteStyles(state);
		}
		return this;
	}

	setRenderMode(mode) {
		updateState({ renderMode: mode });
		updateRouteStyles(state);
		updateMarkerStyles(state);
		return this;
	}

	// ─── Markers ───

	addMarker(lat, lon) {
		const markers = [...(state.markers || []), { lat, lon }];
		updateState({ markers });
		updateMarkerStyles(state);
		return this;
	}

	removeMarker(index) {
		const markers = [...(state.markers || [])];
		if (index >= 0 && index < markers.length) {
			markers.splice(index, 1);
			updateState({ markers });
			updateMarkerStyles(state);
		}
		return this;
	}

	clearMarkers() {
		updateState({ markers: [], showMarker: false });
		updateMarkerStyles(state);
		return this;
	}

	setMarkerIcon(icon) {
		updateState({ markerIcon: icon });
		updateMarkerStyles(state);
		return this;
	}

	setMarkerSize(size) {
		updateState({ markerSize: size });
		updateMarkerStyles(state);
		return this;
	}

	showMarker(bool) {
		updateState({ showMarker: bool });
		if (bool && (!state.markers || state.markers.length === 0)) {
			updateState({ markers: [{ lat: state.lat, lon: state.lon }] });
		}
		updateMarkerStyles(state);
		return this;
	}

	// ─── Route ───

	async addRoute({ start, end, via = [] }) {
		updateState({
			showRoute: true,
			routeStartLat: start[0],
			routeStartLon: start[1],
			routeEndLat: end[0],
			routeEndLon: end[1],
			routeViaPoints: via.map(p => ({ lat: p[0], lon: p[1] }))
		});
		await updateRouteGeometry();
		updateRouteStyles(state);
		return this;
	}

	clearRoute() {
		updateState({
			showRoute: false,
			routeViaPoints: [],
			routeGeometry: []
		});
		updateRouteStyles(state);
		return this;
	}

	// ─── Overlay ───

	setOverlay(type, size, x, y) {
		const updates = {};
		if (type !== undefined) updates.overlayBgType = type;
		if (size !== undefined) updates.overlaySize = size;
		if (x !== undefined) updates.overlayX = x;
		if (y !== undefined) updates.overlayY = y;
		updateState(updates);
		return this;
	}

	// ─── Typography ───

	setCityFont(font) {
		updateState({ cityFont: font });
		return this;
	}

	setCountryFont(font) {
		updateState({ countryFont: font });
		return this;
	}

	setCoordsFont(font) {
		updateState({ coordsFont: font });
		return this;
	}

	// ─── Mat ───

	setMat(enabled, width = 40, border = true) {
		updateState({
			matEnabled: enabled,
			matWidth: width,
			matShowBorder: border
		});
		return this;
	}

	// ─── Output Size ───

	setOutputSize(w, h) {
		updateState({ width: w, height: h });
		return this;
	}

	usePreset(presetName) {
		for (const group of Object.values(outputPresets)) {
			const preset = group.find(p => p.name === presetName);
			if (preset) {
				updateState({ width: preset.width, height: preset.height });
				return this;
			}
		}
		throw new Error(`Preset "${presetName}" not found`);
	}

	// ─── Visibility ───

	showCountry(bool) {
		updateState({ showCountry: bool });
		return this;
	}

	showCoords(bool) {
		updateState({ showCoords: bool });
		return this;
	}

	showLabels(bool) {
		updateState({ showLabels: bool });
		return this;
	}

	// ─── Export ───

	async exportPNG(filename) {
		const posterContainer = document.getElementById('poster-container');
		if (!posterContainer) {
			throw new Error('poster-container element not found');
		}

		// Wait for map to be ready
		if (state.renderMode === 'artistic') {
			await waitForArtisticIdle(3000);
		} else {
			await waitForTilesLoad(5000);
		}

		const fn = filename || `MapToPoster-${state.city.replace(/\s+/g, '-')}-${Date.now()}.png`;
		await exportToPNG(posterContainer, fn, null);
		return this;
	}

	async exportPNGBlob() {
		const posterContainer = document.getElementById('poster-container');
		if (!posterContainer) {
			throw new Error('poster-container element not found');
		}

		// Wait for map to be ready
		if (state.renderMode === 'artistic') {
			await waitForArtisticIdle(3000);
		} else {
			await waitForTilesLoad(5000);
		}

		return exportToPNGBlob(posterContainer);
	}

	// ─── State / Config ───

	getState() {
		return { ...state };
	}

	toConfig() {
		return {
			city: state.city,
			cityOverride: state.cityOverride,
			country: state.country,
			countryOverride: state.countryOverride,
			cityFont: state.cityFont,
			countryFont: state.countryFont,
			coordsFont: state.coordsFont,
			lat: state.lat,
			lon: state.lon,
			zoom: state.zoom,
			theme: state.theme,
			width: state.width,
			height: state.height,
			overlayBgType: state.overlayBgType,
			overlaySize: state.overlaySize,
			showLabels: state.showLabels,
			renderMode: state.renderMode,
			artisticTheme: state.artisticTheme,
			matEnabled: state.matEnabled,
			matWidth: state.matWidth,
			matShowBorder: state.matShowBorder,
			matBorderWidth: state.matBorderWidth,
			matBorderOpacity: state.matBorderOpacity,
			showMarker: state.showMarker,
			markers: [...(state.markers || [])],
			markerIcon: state.markerIcon,
			markerSize: state.markerSize,
			showRoute: state.showRoute,
			routeStartLat: state.routeStartLat,
			routeStartLon: state.routeStartLon,
			routeEndLat: state.routeEndLat,
			routeEndLon: state.routeEndLon,
			routeViaPoints: [...(state.routeViaPoints || [])],
			overlayX: state.overlayX,
			overlayY: state.overlayY,
			showCountry: state.showCountry,
			showCoords: state.showCoords
		};
	}

	fromConfig(config) {
		if (!config || typeof config !== 'object') {
			throw new Error('Config must be an object');
		}

		const updates = {};
		const keys = [
			'city', 'cityOverride', 'country', 'countryOverride',
			'cityFont', 'countryFont', 'coordsFont',
			'lat', 'lon', 'zoom', 'theme', 'width', 'height',
			'overlayBgType', 'overlaySize', 'showLabels', 'renderMode', 'artisticTheme',
			'matEnabled', 'matWidth', 'matShowBorder', 'matBorderWidth', 'matBorderOpacity',
			'showMarker', 'markers', 'markerIcon', 'markerSize',
			'showRoute', 'routeStartLat', 'routeStartLon', 'routeEndLat', 'routeEndLon', 'routeViaPoints',
			'overlayX', 'overlayY', 'showCountry', 'showCoords'
		];

			for (const k of keys) {
			if (k in config) updates[k] = config[k];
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
		updateRouteStyles(state);

		return this;
	}
}

export default MapToPoster;
