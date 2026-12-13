import {canonicalFixtureSnapshot} from "@/core/fixtures"; import type {Snapshot} from "@/core/canonical";
export function asanaFixtureSnapshot():Snapshot{const s=canonicalFixtureSnapshot();const out=JSON.parse(JSON.stringify(s).replaceAll('"trello"','"asana"')) as Snapshot;out.source="asana";return out}
