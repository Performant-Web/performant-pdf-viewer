// Pure helpers for the block's editor code. No imports, so Node can test them.

const UNITS = [ 'TB', 'GB', 'MB', 'KB', 'B' ];
const MAGNITUDES = [ 1024 ** 4, 1024 ** 3, 1024 ** 2, 1024, 1 ];

/**
 * The same text as PHP's size_format( $bytes, 1 ) (English separators).
 *
 * @param {number} bytes Size in bytes.
 * @return {string} For example "1.2 MB".
 */
export function sizeFormat( bytes ) {
	let index = MAGNITUDES.findIndex( ( magnitude ) => bytes >= magnitude );
	if ( index === -1 ) {
		index = UNITS.length - 1;
	}
	const number = ( bytes / MAGNITUDES[ index ] ).toLocaleString( 'en-US', {
		minimumFractionDigits: 1,
		maximumFractionDigits: 1,
	} );
	return number + ' ' + UNITS[ index ];
}

/**
 * The size in bytes of a chosen media item, in either shape the editor gets: the
 * Media Library modal passes the admin-ajax attachment (filesizeInBytes), and the
 * REST record that core-data returns has media_details.filesize (SPEC F1, #69).
 *
 * @param {Object} item The media item.
 * @return {number|undefined} The size in bytes, when known.
 */
export function sizeInBytes( item ) {
	return item.filesizeInBytes ?? item.media_details?.filesize;
}

/**
 * The link text of a chosen PDF: title or file name, then its type and size.
 *
 * @param {string}           title    The media item's title.
 * @param {string}           filename The file name.
 * @param {number|undefined} bytes    The size in bytes, when known.
 * @return {string} The link text.
 */
export function linkText( title, filename, bytes ) {
	const name = title && title.trim() !== '' ? title : filename;
	const known = typeof bytes === 'number' && bytes >= 0;
	return name + ( known ? ' (PDF, ' + sizeFormat( bytes ) + ')' : ' (PDF)' );
}

/**
 * Whether a height is one the server accepts (ViewerSettings::normalise_height).
 *
 * @param {string} value For example "600px" or "80vh".
 * @return {boolean} Whether it is allowed.
 */
export function heightAllowed( value ) {
	const match = /^(\d+)(px|vh)$/.exec( String( value ) );
	if ( ! match ) {
		return false;
	}
	const number = Number( match[ 1 ] );
	const [ min, max ] = match[ 2 ] === 'px' ? [ 200, 3000 ] : [ 20, 100 ];
	return number >= min && number <= max;
}
