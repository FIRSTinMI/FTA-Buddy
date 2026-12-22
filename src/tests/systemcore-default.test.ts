import { describe, expect, test } from "bun:test";
import { mergePages } from "../../scripts/corpus/fetch-wpilib";
import sources from "../../scripts/corpus/lib/sources.json";
import { inScope } from "../../scripts/corpus/lib/sphinx";
import { autoEventLabel } from "../../shared/issue-severity";
import { trees } from "../../shared/troubleshooting";
import { symptoms } from "../../shared/troubleshooting/symptoms";

describe("SystemCore default, roboRIO still supported", () => {
	const shared = "docs/networking/networking-introduction/ip-configurations.html";
	const rio = "docs/software/roborio-info/roborio-brownouts.html";
	const core = "docs/software/systemcore-info/systemcore-introduction.html";

	test("2027 pages win, 2026 fills in the roboRIO pages", () => {
		const pages = mergePages([shared, core], [shared, rio]);
		expect(pages).toContain(`https://docs.wpilib.org/en/latest/${shared}`);
		expect(pages).toContain(`https://docs.wpilib.org/en/latest/${core}`);
		expect(pages).toContain(`https://docs.wpilib.org/en/stable/${rio}`);
		expect(pages).not.toContain(`https://docs.wpilib.org/en/stable/${shared}`);
	});

	test("roboRIO pages are on the keep list, so a refresh does not prune them", () => {
		expect(inScope(rio, sources.sources.wpilib.keep)).toBe(true);
		expect(inScope("docs/zero-to-robot/step-3/roborio2-imaging.html", sources.sources.wpilib.keep)).toBe(true);
	});

	test("both controllers have a guide, SystemCore first", () => {
		const ids = trees.map((t) => t.id);
		expect(ids).toContain("roborio");
		expect(ids.indexOf("systemcore")).toBeLessThan(ids.indexOf("roborio"));
	});

	test("every guide is reachable from the landing list, SystemCore before roboRIO", () => {
		const listed = symptoms.map((s) => s.tree);
		expect([...listed].sort()).toEqual(trees.map((t) => t.id).sort());
		expect(listed.indexOf("systemcore")).toBeLessThan(listed.indexOf("roborio"));
	});

	test("the stored RIO disconnect event shows both controllers", () => {
		expect(autoEventLabel("RIO disconnect")).toBe("SystemCore/RIO disconnect");
		expect(autoEventLabel("Brownout")).toBe("Brownout");
	});
});
