// docs.wpilib.org: hardware, networking, driver station, SystemCore, roboRIO, CAN, status lights, deploy.
// The 2027 (latest) site covers SystemCore. The 2026 (stable) site fills in every page the 2027 site
// does not have, which is where the roboRIO pages are. Page lists come from the Sphinx objects.inv
// inventories filtered to the scope in sources.json.

import type { TroubleshootChunkInsert } from "../../src/db/schema";
import { fetchText } from "./lib/fetch";
import { pageToChunks } from "./lib/html-to-chunks";
import { runStandalone, type CrawlOptions } from "./lib/run";
import sources from "./lib/sources.json";
import { inScope, sphinxDocs, sphinxLastUpdated } from "./lib/sphinx";

const { base_url: STABLE, next_url: LATEST, scope: SCOPE, exclude: EXCLUDE } = sources.sources.wpilib;

/** Every 2027 page in scope, then the 2026 pages the 2027 site has no version of. */
export function mergePages(latest: string[], stable: string[]): string[] {
	const wanted = (d: string) => inScope(d, SCOPE) && !EXCLUDE.includes(d);
	const known = new Set(latest);
	return [
		...latest
			.filter(wanted)
			.sort()
			.map((d) => LATEST + d),
		...stable
			.filter((d) => wanted(d) && !known.has(d))
			.sort()
			.map((d) => STABLE + d),
	];
}

export async function crawl(opts: CrawlOptions = {}): Promise<TroubleshootChunkInsert[]> {
	const docs = mergePages(await sphinxDocs(LATEST), await sphinxDocs(STABLE));
	const pages = opts.limit ? docs.slice(0, opts.limit) : docs;
	console.log(`[wpilib] ${pages.length} pages in scope`);
	const out: TroubleshootChunkInsert[] = [];
	for (const url of pages) {
		const html = await fetchText(url);
		if (!html) continue;
		const chunks = pageToChunks(html, { source: "wpilib", url, sourceDate: sphinxLastUpdated(html) });
		console.log(`[wpilib] ${chunks.length} chunks  ${url}`);
		out.push(...chunks);
	}
	return out;
}

if (require.main === module) runStandalone("wpilib", crawl);
