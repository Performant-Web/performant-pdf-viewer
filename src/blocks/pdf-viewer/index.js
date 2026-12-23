/* eslint-disable import/no-unresolved -- WordPress loads the @wordpress/* packages (the build maps them to wp.* globals), so they aren't npm dependencies. */
import { registerBlockType } from '@wordpress/blocks';
import metadata from './block.json';
import edit from './edit';
import save from './save';

registerBlockType( metadata.name, {
	...metadata,
	edit,
	save,
	// Old markup stays valid here when save.js changes (STANDARDS N7).
	deprecated: [],
} );
