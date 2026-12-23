/* eslint-disable import/no-unresolved, import/no-extraneous-dependencies -- WordPress loads the @wordpress/* packages (the build maps them to wp.* globals), so they aren't npm dependencies. */
import { createElement } from '@wordpress/element';
import { useBlockProps } from '@wordpress/block-editor';

/**
 * The saved markup is the plain link only (SPEC F1); the front end is rendered by PHP.
 *
 * @param {Object} props            Block props.
 * @param {Object} props.attributes The block's attributes.
 */
export default function save( { attributes } ) {
	const { url, text } = attributes;
	return createElement(
		'figure',
		useBlockProps.save(),
		createElement( 'a', { href: url }, text )
	);
}
