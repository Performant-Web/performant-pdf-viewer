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
