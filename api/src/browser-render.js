import puppeteer from '@cloudflare/puppeteer';

export async function renderPNG(config, env) {
	const appUrl = env.APP_URL || 'https://maptoposter.pages.dev';
	const url = buildUrl(config, appUrl);
	console.log('[Browser Render] Navigating to:', url);

	const browser = await puppeteer.launch(env.MYBROWSER);
	try {
		const page = await browser.newPage();

		// Capture console logs from the headless page for debugging
		page.on('console', msg => {
			const type = msg.type().toUpperCase();
			console.log(`[Headless ${type}]`, msg.text());
		});
		page.on('pageerror', err => {
			console.error('[Headless PAGE ERROR]', err.message);
		});

		const width = config.width || 1080;
		const height = config.height || 1080;

		await page.setViewport({ width, height, deviceScaleFactor: 1 });

		await page.goto(url, { waitUntil: 'networkidle0', timeout: 60000 });
		console.log('[Browser Render] Page loaded, waiting for export-done...');

		// Wait for the export-done message from the page
		let dataUrl;
		try {
			dataUrl = await page.evaluate(() => {
				return new Promise((resolve, reject) => {
					const timer = setTimeout(() => reject(new Error('Export timeout after 60s')), 60000);
					const handler = (e) => {
						if (e.data && e.data.type === 'export-done') {
							clearTimeout(timer);
							window.removeEventListener('message', handler);
							resolve(e.data.dataUrl);
						} else if (e.data && e.data.type === 'export-error') {
							clearTimeout(timer);
							window.removeEventListener('message', handler);
							reject(new Error(e.data.error || 'Export error from page'));
						}
					};
					window.addEventListener('message', handler);
				});
			});
		} catch (evaluateErr) {
			console.warn('[Browser Render] Export message timed out or errored:', evaluateErr.message);
			console.log('[Browser Render] Falling back to Puppeteer screenshot...');
			// Fallback: capture the poster container directly
			const element = await page.$('#poster-container');
			if (element) {
				const screenshotBuffer = await element.screenshot({ type: 'png' });
				return new Uint8Array(screenshotBuffer);
			}
			// Last resort: full page screenshot
			const screenshotBuffer = await page.screenshot({ type: 'png', fullPage: false });
			return new Uint8Array(screenshotBuffer);
		}

		if (!dataUrl || !dataUrl.includes(',')) {
			throw new Error('Invalid data URL received from page');
		}

		const base64 = dataUrl.split(',')[1];
		const buffer = Uint8Array.from(atob(base64), c => c.charCodeAt(0));
		return buffer;
	} finally {
		await browser.close();
	}
}

function buildUrl(config, appUrl) {
	const params = new URLSearchParams();

	const serializeValue = (key, value) => {
		if (value === undefined || value === null) return;
		if (Array.isArray(value)) {
			if (key === 'markers') {
				params.set('markers', value.map(m => `${m.lat},${m.lon}`).join(';'));
			} else if (key === 'routeViaPoints') {
				params.set('routeVia', value.map(m => `${m.lat},${m.lon}`).join(';'));
			} else {
				params.set(key, JSON.stringify(value));
			}
		} else if (typeof value === 'boolean') {
			params.set(key, value ? 'true' : 'false');
		} else {
			params.set(key, String(value));
		}
	};

	for (const [key, value] of Object.entries(config)) {
		serializeValue(key, value);
	}

	// Normalize theme mapping for artistic mode so the frontend URL params work correctly
	if (config.renderMode === 'artistic' && config.theme !== undefined && config.artisticTheme === undefined) {
		params.set('artisticTheme', String(config.theme));
	}
	if (config.renderMode === 'tile' && config.artisticTheme !== undefined && config.theme === undefined) {
		params.set('theme', String(config.artisticTheme));
	}

	params.set('export', 'true');
	params.set('autoClose', 'true');

	return `${appUrl}?${params.toString()}`;
}
