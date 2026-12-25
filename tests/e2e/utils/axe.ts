import { readFileSync } from 'node:fs';
import type { Page, TestInfo } from '@playwright/test';

// axe-core comes from the dev image's node_modules and is injected into the page: no
// @axe-core/playwright and no package.json change. Serious and critical violations fail;
// moderate and minor ones are attached to the report.
const TAGS = [ 'wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa' ];

type Violation = { id: string; impact: string | null; help: string; nodes: { target: unknown[] }[] };

/** Run axe inside `include` (a CSS selector) and return the serious and critical violations. */
export async function seriousViolations( page: Page, info: TestInfo, include: string, label: string, exclude: string[] = [] ): Promise< string[] > {
	const source = readFileSync( require.resolve( 'axe-core/axe.min.js' ), 'utf8' );
	await page.addScriptTag( { content: source } );
	const violations: Violation[] = await page.evaluate(
		async ( { selector, skip, tags } ) =>
			( await ( window as any ).axe.run( { include: [ selector ], exclude: skip.map( ( s ) => [ s ] ) }, { runOnly: { type: 'tag', values: tags } } ) ).violations,
		{ selector: include, skip: exclude, tags: TAGS }
	);
	const minor = violations.filter( ( v ) => v.impact !== 'serious' && v.impact !== 'critical' );
	if ( minor.length ) {
		await info.attach( `axe-moderate-minor: ${ label }`, { body: JSON.stringify( minor, null, 2 ), contentType: 'application/json' } );
	}
	return violations
		.filter( ( v ) => v.impact === 'serious' || v.impact === 'critical' )
		.map( ( v ) => `${ label }: ${ v.id } (${ v.impact }): ${ v.help }: ${ v.nodes.map( ( n ) => n.target.join( ' ' ) ).join( ' | ' ) }` );
}
