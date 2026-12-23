/**
 * Build config: the default `@wordpress/scripts` config, plus an ABSPATH guard on the
 * generated *.asset.php files (WordPress.org requires one in every PHP file that runs code).
 */
const defaultConfig = require( '@wordpress/scripts/config/webpack.config' );

class AbspathGuardPlugin {
	apply( compiler ) {
		const { Compilation, sources } = compiler.webpack;
		compiler.hooks.thisCompilation.tap(
			'AbspathGuardPlugin',
			( compilation ) => {
				compilation.hooks.processAssets.tap(
					{
						name: 'AbspathGuardPlugin',
						stage: Compilation.PROCESS_ASSETS_STAGE_REPORT,
					},
					() => {
						for ( const name of Object.keys(
							compilation.assets
						) ) {
							if ( name.endsWith( '.asset.php' ) ) {
								const php = compilation.assets[ name ]
									.source()
									.toString();
								compilation.updateAsset(
									name,
									new sources.RawSource(
										php.replace(
											/^<\?php\s/,
											"<?php defined( 'ABSPATH' ) || exit; "
										)
									)
								);
							}
						}
					}
				);
			}
		);
	}
}

module.exports = {
	...defaultConfig,
	plugins: [ ...( defaultConfig.plugins || [] ), new AbspathGuardPlugin() ],
};
