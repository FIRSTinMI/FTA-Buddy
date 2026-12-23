import { describe, expect, test } from "bun:test";
import { isFieldRunning, SCRAPED_STATE_TTL_MS } from "../../shared/match-running";
import { FieldState } from "../../shared/types";

const now = 1_000_000_000;
const base = { scraping: true, sourceField: FieldState.UNKNOWN, now };

describe("match running check", () => {
	test("scraping with a fresh running report", () => {
		const scraped = { field: FieldState.MATCH_RUNNING_TELEOP, at: now - 150_000 };
		expect(isFieldRunning({ ...base, scraped })).toBe(true);
	});

	test("scraping with an old or missing report is not running", () => {
		const scraped = { field: FieldState.MATCH_RUNNING_TELEOP, at: now - SCRAPED_STATE_TTL_MS - 1 };
		expect(isFieldRunning({ ...base, scraped })).toBe(false);
		expect(isFieldRunning({ ...base, scraped: undefined })).toBe(false);
	});

	test("scraping with a finished match", () => {
		const scraped = { field: FieldState.MATCH_OVER, at: now };
		expect(isFieldRunning({ ...base, scraped })).toBe(false);
	});

	test("SignalR and Cheesy modes use the source frame only", () => {
		const scraped = { field: FieldState.MATCH_OVER, at: now };
		const live = { scraping: false, now, scraped };
		expect(isFieldRunning({ ...live, sourceField: FieldState.MATCH_RUNNING_AUTO })).toBe(true);
		const stale = { field: FieldState.MATCH_RUNNING_AUTO, at: now };
		expect(isFieldRunning({ ...live, scraped: stale, sourceField: FieldState.MATCH_OVER })).toBe(false);
	});
});
