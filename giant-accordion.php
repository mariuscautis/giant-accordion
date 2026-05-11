<?php
/**
 * Plugin Name: Giant Accordion
 * Plugin URI:  https://www.gogiant.co.uk
 * Description: A Gutenberg accordion block with rich inner-block content, icon picker, colour controls, and smooth open/close animation.
 * Version:     1.0.0
 * Author:      Marius C.
 * Author URI:  https://www.gogiant.co.uk
 * License:     GPL-2.0-or-later
 * Text Domain: giant-accordion
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

/* ─────────────────────────────────────────────
 * Register assets + block types
 * ───────────────────────────────────────────── */
function giant_accordion_register(): void {

	$ver = '1.0.0';

	wp_register_script(
		'giant-accordion-editor',
		plugins_url( 'build/index.js', __FILE__ ),
		[ 'wp-blocks', 'wp-block-editor', 'wp-components', 'wp-i18n', 'wp-element' ],
		$ver,
		false
	);

	wp_register_style(
		'giant-accordion-editor-style',
		plugins_url( 'build/index.css', __FILE__ ),
		[ 'wp-edit-blocks' ],
		$ver
	);

	wp_register_style(
		'giant-accordion-style',
		plugins_url( 'build/style-index.css', __FILE__ ),
		[],
		$ver
	);

	wp_register_script(
		'giant-accordion-frontend',
		plugins_url( 'build/frontend.js', __FILE__ ),
		[],
		$ver,
		true
	);

	// ── Accordion Item (inner block) ─────────────────────────────
	register_block_type( 'giant-accordion/item', [
		'api_version'     => 3,
		'title'           => __( 'Accordion Item', 'giant-accordion' ),
		'category'        => 'text',
		'parent'          => [ 'giant-accordion/accordion' ],
		'editor_script'   => 'giant-accordion-editor',
		'style'           => 'giant-accordion-style',
		'attributes'      => [
			'title'            => [ 'type' => 'string',  'default' => '' ],
			'titleColor'       => [ 'type' => 'string',  'default' => '#1a2f5a' ],
			'titleFontSize'    => [ 'type' => 'number',  'default' => 18 ],
			'titleFontWeight'  => [ 'type' => 'string',  'default' => '700' ],
			'icon'             => [ 'type' => 'string',  'default' => 'chevron' ],
			'iconColor'        => [ 'type' => 'string',  'default' => '#1a9ad6' ],
			'openBgColor'      => [ 'type' => 'string',  'default' => 'transparent' ],
			'closedBgColor'    => [ 'type' => 'string',  'default' => 'transparent' ],
			'openTitleColor'   => [ 'type' => 'string',  'default' => '' ],
			'defaultOpen'      => [ 'type' => 'boolean', 'default' => false ],
		],
		'render_callback' => 'giant_accordion_item_render',
	] );

	// ── Accordion wrapper (outer block) ─────────────────────────
	register_block_type( 'giant-accordion/accordion', [
		'api_version'     => 3,
		'title'           => __( 'Giant Accordion', 'giant-accordion' ),
		'category'        => 'text',
		'icon'            => 'list-view',
		'attributes'      => [
			'allowMultiple' => [ 'type' => 'boolean', 'default' => false ],
		],
		'editor_script'   => 'giant-accordion-editor',
		'editor_style'    => 'giant-accordion-editor-style',
		'style'           => 'giant-accordion-style',
		'view_script'     => 'giant-accordion-frontend',
		'render_callback' => 'giant_accordion_render',
	] );
}
add_action( 'init', 'giant_accordion_register' );

/* ─────────────────────────────────────────────
 * Outer accordion wrapper render
 * ───────────────────────────────────────────── */
function giant_accordion_render( array $attrs, string $content ): string {

	if ( '' === trim( $content ) ) {
		return '';
	}

	$allow_multiple = ! empty( $attrs['allowMultiple'] ) ? 'true' : 'false';

	return sprintf(
		'<div class="ga-accordion" data-allow-multiple="%s">%s</div>',
		esc_attr( $allow_multiple ),
		$content
	);
}

/* ─────────────────────────────────────────────
 * Accordion item render
 * ───────────────────────────────────────────── */
function giant_accordion_item_render( array $attrs, string $content ): string {

	$title           = $attrs['title']           ?? '';
	$title_color     = $attrs['titleColor']      ?? '#1a2f5a';
	$font_size       = absint( $attrs['titleFontSize']   ?? 18 );
	$font_weight     = $attrs['titleFontWeight'] ?? '700';
	$icon            = $attrs['icon']            ?? 'chevron';
	$icon_color      = $attrs['iconColor']       ?? '#1a9ad6';
	$open_bg         = $attrs['openBgColor']     ?? 'transparent';
	$closed_bg       = $attrs['closedBgColor']   ?? 'transparent';
	$open_title_color = $attrs['openTitleColor'] ?? '';
	$default_open    = ! empty( $attrs['defaultOpen'] );

	$open_class  = $default_open ? ' ga-item--open' : '';
	$expanded    = $default_open ? 'true' : 'false';
	$aria_hidden = $default_open ? 'false' : 'true';
	$body_height = $default_open ? '9999px' : '0px';

	$icon_svg = giant_accordion_get_icon( $icon );

	$active_title_color = ( $default_open && $open_title_color ) ? $open_title_color : $title_color;

	$header_style = 'background-color:' . esc_attr( $closed_bg ) . ';';
	$title_style  = 'color:' . esc_attr( $active_title_color ) . ';font-size:' . $font_size . 'px;font-weight:' . esc_attr( $font_weight ) . ';transition:color 0.3s ease;';
	$icon_style   = 'color:' . esc_attr( $icon_color ) . ';';

	ob_start();
	?>
	<div
		class="ga-item<?php echo esc_attr( $open_class ); ?>"
		data-closed-bg="<?php echo esc_attr( $closed_bg ); ?>"
		data-open-bg="<?php echo esc_attr( $open_bg ); ?>"
		data-closed-title-color="<?php echo esc_attr( $title_color ); ?>"
		data-open-title-color="<?php echo esc_attr( $open_title_color ?: $title_color ); ?>"
	>
		<button
			class="ga-item__header"
			aria-expanded="<?php echo esc_attr( $expanded ); ?>"
			style="<?php echo esc_attr( $header_style ); ?>"
		>
			<span class="ga-item__title" style="<?php echo esc_attr( $title_style ); ?>">
				<?php echo wp_kses( $title, [ 'strong' => [], 'em' => [] ] ); ?>
			</span>
			<span class="ga-item__icon" style="<?php echo esc_attr( $icon_style ); ?>">
				<?php echo $icon_svg; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
			</span>
		</button>
		<div
			class="ga-item__body"
			aria-hidden="<?php echo esc_attr( $aria_hidden ); ?>"
			style="max-height:<?php echo esc_attr( $body_height ); ?>;"
		>
			<div class="ga-item__body-inner">
				<?php echo $content; // phpcs:ignore WordPress.Security.EscapeOutput.OutputNotEscaped ?>
			</div>
		</div>
	</div>
	<?php
	return ob_get_clean();
}

/* ─────────────────────────────────────────────
 * Icon SVG library
 * ───────────────────────────────────────────── */
function giant_accordion_get_icon( string $icon ): string {

	$icons = [
		'chevron'  => '<svg class="ga-icon ga-icon--chevron" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><polyline points="6 9 12 15 18 9"/></svg>',
		'arrow'    => '<svg class="ga-icon ga-icon--arrow" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><line x1="12" y1="5" x2="12" y2="19"/><polyline points="19 12 12 19 5 12"/></svg>',
		'plus'     => '<svg class="ga-icon ga-icon--plus" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>',
		'caret'    => '<svg class="ga-icon ga-icon--caret" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 18.89 12.98" width="16" height="12" aria-hidden="true" focusable="false"><polygon points="9.44 12.98 0 3.54 3.54 0 9.44 5.91 15.35 0 18.89 3.54 9.44 12.98" fill="currentColor"/></svg>',
		'triangle' => '<svg class="ga-icon ga-icon--triangle" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><polygon points="12 17 2 7 22 7" fill="currentColor"/></svg>',
	];

	return $icons[ $icon ] ?? $icons['chevron'];
}
