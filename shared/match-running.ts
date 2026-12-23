import { FieldState, MatchState, MatchStateMap } from "./types";

/**
 * How long a field state read by the scraper stays valid. The scraper reports
 * changes only, and a match changes state at least every ~2.5 minutes, so an
 * older report means the FieldMonitor tab is gone.
 */
export const SCRAPED_STATE_TTL_MS = 1000 * 60 * 4;

export interface ScrapedFieldState {
	field: FieldState;
	at: number;
}

/**
 * Whether a match is running. In scraping mode the FMS source is never started,
 * so its frame is ignored and the scraper's last report decides. No report, or
 * an old one, reads as not running so polling cannot stay blocked.
 */
export function isFieldRunning(opts: {
	scraping: boolean;
	sourceField: FieldState;
	scraped: ScrapedFieldState | undefined;
	now: number;
}): boolean {
	if (!opts.scraping) return MatchStateMap[opts.sourceField] === MatchState.RUNNING;
	if (!opts.scraped || opts.now - opts.scraped.at > SCRAPED_STATE_TTL_MS) return false;
	return MatchStateMap[opts.scraped.field] === MatchState.RUNNING;
}
