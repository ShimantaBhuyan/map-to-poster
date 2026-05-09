export async function listThemes(request, env) {
	const standardThemes = [
		{ id: 'standard', name: 'Classic Street' },
		{ id: 'dark', name: 'Midnight Dark' },
		{ id: 'minimal', name: 'Minimal White' },
		{ id: 'voyager', name: 'Modern Voyager' },
		{ id: 'satellite', name: 'Satellite View' }
	];

	const artisticThemes = [
		{ id: 'ancient_woodland', name: 'Ancient Woodland' },
		{ id: 'arctic_frost', name: 'Arctic Frost' },
		{ id: 'arid_canyon', name: 'Arid Canyon' },
		{ id: 'aurora_glow', name: 'Aurora Glow' },
		{ id: 'autumn_whisper', name: 'Autumn Whisper' },
		{ id: 'blueprint_classic', name: 'Blueprint Classic' },
		{ id: 'charcoal_sketch', name: 'Charcoal Sketch' },
		{ id: 'copper_patina', name: 'Copper Patina' },
		{ id: 'cyber_glitch', name: 'Cyber Glitch' },
		{ id: 'cyber_noir', name: 'Cyber Noir' },
		{ id: 'desert_mirage', name: 'Desert Mirage' },
		{ id: 'deep_ocean', name: 'Deep Ocean' },
		{ id: 'dark_gold', name: 'Dark Gold' },
		{ id: 'emerald_valley', name: 'Emerald Valley' },
		{ id: 'ethereal_ghost', name: 'Ethereal Ghost' },
		{ id: 'forest_shadow', name: 'Forest Shadow' },
		{ id: 'golden_era', name: 'Golden Era' },
		{ id: 'lavender_mist', name: 'Lavender Mist' },
		{ id: 'mint_fizz', name: 'Mint Fizz' },
		{ id: 'midnight_neon', name: 'Midnight Neon' },
		{ id: 'monochrome_pro', name: 'Monochrome Pro' },
		{ id: 'mangrove_maze', name: 'Mangrove Maze' },
		{ id: 'paper_heritage', name: 'Paper Heritage' },
		{ id: 'riverine_flow', name: 'Riverine Flow' },
		{ id: 'retro_synth', name: 'Retro Synth' },
		{ id: 'royal_velvet', name: 'Royal Velvet' },
		{ id: 'rustic_clay', name: 'Rustic Clay' },
		{ id: 'sakura_bloom', name: 'Sakura Bloom' },
		{ id: 'solar_flare', name: 'Solar Flare' },
		{ id: 'steel_metropolis', name: 'Steel Metropolis' },
		{ id: 'sunset_blush', name: 'Sunset Blush' },
		{ id: 'volcanic_ash', name: 'Volcanic Ash' }
	];

	const body = JSON.stringify({ standard: standardThemes, artistic: artisticThemes });
	return new Response(body, {
		headers: { 'Content-Type': 'application/json' }
	});
}
