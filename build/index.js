/**
 * Giant Accordion — Editor script (no build step required).
 */
( function () {
	'use strict';

	if ( ! window.wp || ! window.wp.blocks || ! window.wp.element ) return;

	var __            = wp.i18n.__;
	var el            = wp.element.createElement;
	var useState      = wp.element.useState;
	var useEffect     = wp.element.useEffect;
	var Fragment      = wp.element.Fragment;

	var useBlockProps     = wp.blockEditor.useBlockProps;
	var InnerBlocks       = wp.blockEditor.InnerBlocks;
	var InspectorControls = wp.blockEditor.InspectorControls;
	var RichText          = wp.blockEditor.RichText;
	var useSettings       = wp.blockEditor.useSettings;

	var PanelBody      = wp.components.PanelBody;
	var SelectControl  = wp.components.SelectControl;
	var ToggleControl  = wp.components.ToggleControl;
	var RangeControl   = wp.components.RangeControl;
	var TextControl    = wp.components.TextControl;
	var ColorPicker    = wp.components.ColorPicker;
	var ColorPalette   = wp.components.ColorPalette;
	var Popover        = wp.components.Popover;
	var Button         = wp.components.Button;
	var ButtonGroup    = wp.components.ButtonGroup;

	var registerBlockType = wp.blocks.registerBlockType;

	/* ── Icon SVGs (inline) ── */
	var ICONS = {
		chevron:  el( 'svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 24 24', width: 20, height: 20, fill: 'none', stroke: 'currentColor', strokeWidth: '2.5', strokeLinecap: 'round', strokeLinejoin: 'round' }, el( 'polyline', { points: '6 9 12 15 18 9' } ) ),
		arrow:    el( 'svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 24 24', width: 20, height: 20, fill: 'none', stroke: 'currentColor', strokeWidth: '2.5', strokeLinecap: 'round', strokeLinejoin: 'round' }, el( 'line', { x1: '12', y1: '5', x2: '12', y2: '19' } ), el( 'polyline', { points: '19 12 12 19 5 12' } ) ),
		plus:     el( 'svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 24 24', width: 20, height: 20, fill: 'none', stroke: 'currentColor', strokeWidth: '2.5', strokeLinecap: 'round', strokeLinejoin: 'round' }, el( 'line', { x1: '12', y1: '5', x2: '12', y2: '19' } ), el( 'line', { x1: '5', y1: '12', x2: '19', y2: '12' } ) ),
		caret:    el( 'svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 18.89 12.98', width: 16, height: 12 }, el( 'polygon', { points: '9.44 12.98 0 3.54 3.54 0 9.44 5.91 15.35 0 18.89 3.54 9.44 12.98', fill: 'currentColor' } ) ),
		triangle: el( 'svg', { xmlns: 'http://www.w3.org/2000/svg', viewBox: '0 0 24 24', width: 20, height: 20 }, el( 'polygon', { points: '12 17 2 7 22 7', fill: 'currentColor' } ) ),
	};

	var ICON_OPTIONS = [
		{ label: 'Chevron (V shape)',  value: 'chevron'  },
		{ label: 'Arrow (downward)',   value: 'arrow'    },
		{ label: 'Plus / Minus',       value: 'plus'     },
		{ label: 'Caret (filled)',     value: 'caret'    },
		{ label: 'Triangle (filled)',  value: 'triangle' },
	];

	/* ── Colour field: theme palette swatches + custom picker + transparent ── */
	var CHECKERBOARD = 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'8\' height=\'8\'%3E%3Crect width=\'4\' height=\'4\' fill=\'%23ccc\'/%3E%3Crect x=\'4\' y=\'4\' width=\'4\' height=\'4\' fill=\'%23ccc\'/%3E%3C/svg%3E")';

	function ColourField( props ) {
		/* Pull the active theme/global palette */
		var settingsResult = useSettings( 'color.palette' );
		var rawPalette     = ( settingsResult && settingsResult[0] ) || [];
		// Flatten — keep only plain colour entries (ignore segmented bucket objects)
		var themePalette = [];
		if ( rawPalette.length ) {
			rawPalette.forEach( function ( entry ) {
				if ( entry && typeof entry === 'object' && entry.color ) {
					themePalette.push( entry );
				}
			} );
		}
		var hasPalette = themePalette.length > 0;

		var customState   = useState( ! hasPalette );
		var showCustom    = customState[0];
		var setShowCustom = customState[1];

		var isTransparent = ! props.value || props.value === 'transparent';

		var swatchStyle = {
			display:      'inline-block',
			width:        18,
			height:       18,
			borderRadius: 2,
			border:       '1px solid rgba(0,0,0,0.15)',
			flexShrink:   0,
			background:   isTransparent
				? CHECKERBOARD + ', #fff'
				: props.value,
		};

		return el( 'div', { style: { marginBottom: 16 } },
			el( 'p', { style: { fontSize: 11, fontWeight: 600, textTransform: 'uppercase', marginBottom: 8, color: '#757575' } }, props.label ),

			/* Current value swatch */
			el( 'div', { style: { display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 } },
				el( 'span', { style: swatchStyle } ),
				el( 'span', { style: { fontSize: 12, color: '#444' } }, isTransparent ? 'Transparent' : props.value )
			),

			/* Theme palette swatches — only shown when the theme defines colours */
			hasPalette && el( ColorPalette, {
				colors:              themePalette,
				value:               ( ! isTransparent && props.value ) || '',
				onChange: function ( v ) {
					props.onChange( v || 'transparent' );
					setShowCustom( false );
				},
				disableCustomColors: true,
				clearable:           true,
			} ),

			/* Custom colour toggle — always visible; open by default when no palette */
			el( 'button', {
				type:    'button',
				onClick: function () { setShowCustom( ! showCustom ); },
				style:   { fontSize: 12, color: '#1a9ad6', background: 'none', border: 'none', cursor: 'pointer', padding: '4px 0', textDecoration: 'underline', display: 'block', marginTop: 4 },
			}, showCustom ? 'Hide custom colour' : 'Custom colour…' ),

			/* Custom colour picker (full hex/rgba + alpha) */
			showCustom && el( 'div', { style: { marginTop: 8, border: '1px solid #e0e0e0', borderRadius: 4, overflow: 'hidden' } },
				el( ColorPicker, {
					color:       ( ! isTransparent && props.value ) || '#ffffff',
					enableAlpha: true,
					onChange: function ( v ) { props.onChange( v ); },
				} ),
				el( 'div', { style: { padding: '4px 12px 10px' } },
					el( 'button', {
						type:    'button',
						onClick: function () { props.onChange( 'transparent' ); setShowCustom( false ); },
						style:   { fontSize: 12, color: '#1a9ad6', background: 'none', border: 'none', cursor: 'pointer', padding: 0, textDecoration: 'underline' },
					}, 'Set transparent' )
				)
			)
		);
	}

	/* ═══════════════════════════════════════════
	 * ACCORDION ITEM block
	 * ═══════════════════════════════════════════ */
	registerBlockType( 'giant-accordion/item', {
		title:    __( 'Accordion Item', 'giant-accordion' ),
		icon:     'editor-ul',
		category: 'text',
		parent:   [ 'giant-accordion/accordion' ],
		supports: { html: false, reusable: false },

		attributes: {
			title:           { type: 'string',  default: '' },
			titleColor:      { type: 'string',  default: '#1a2f5a' },
			titleFontSize:   { type: 'number',  default: 18 },
			titleFontWeight: { type: 'string',  default: '700' },
			icon:            { type: 'string',  default: 'chevron' },
			iconColor:       { type: 'string',  default: '#1a9ad6' },
			openBgColor:     { type: 'string',  default: 'transparent' },
			closedBgColor:   { type: 'string',  default: 'transparent' },
			openTitleColor:  { type: 'string',  default: '' },
			defaultOpen:     { type: 'boolean', default: false },
		},

		edit: function ( props ) {
			var attrs    = props.attributes;
			var setAttrs = props.setAttributes;

			var state      = useState( attrs.defaultOpen );
			var isOpen     = state[0];
			var setIsOpen  = state[1];

			var blockProps = useBlockProps( { className: 'ga-item-editor' + ( isOpen ? ' ga-item-editor--open' : '' ) } );

			var headerBg    = isOpen ? attrs.openBgColor : attrs.closedBgColor;
			var activeTitleColor = ( isOpen && attrs.openTitleColor ) ? attrs.openTitleColor : attrs.titleColor;
			var iconEl      = ICONS[ attrs.icon ] || ICONS.chevron;

			var fontWeightOptions = [
				{ label: 'Normal (400)',     value: '400' },
				{ label: 'Medium (500)',     value: '500' },
				{ label: 'Semi-bold (600)', value: '600' },
				{ label: 'Bold (700)',       value: '700' },
				{ label: 'Extra-bold (800)',value: '800' },
			];

			return el( Fragment, null,

				/* ── Inspector ── */
				el( InspectorControls, null,

					el( PanelBody, { title: __( 'Title Styling', 'giant-accordion' ), initialOpen: true },
						el( RangeControl, {
							label:    __( 'Font size (px)', 'giant-accordion' ),
							value:    attrs.titleFontSize,
							min:      12,
							max:      48,
							onChange: function ( v ) { setAttrs( { titleFontSize: v } ); },
						} ),
						el( SelectControl, {
							label:    __( 'Font weight', 'giant-accordion' ),
							value:    attrs.titleFontWeight,
							options:  fontWeightOptions,
							onChange: function ( v ) { setAttrs( { titleFontWeight: v } ); },
						} ),
						el( ColourField, {
							label:    __( 'Title colour', 'giant-accordion' ),
							value:    attrs.titleColor,
							onChange: function ( v ) { setAttrs( { titleColor: v } ); },
						} )
					),

					el( PanelBody, { title: __( 'Icon', 'giant-accordion' ), initialOpen: false },
						el( SelectControl, {
							label:    __( 'Icon style', 'giant-accordion' ),
							value:    attrs.icon,
							options:  ICON_OPTIONS,
							onChange: function ( v ) { setAttrs( { icon: v } ); },
						} ),
						el( ColourField, {
							label:    __( 'Icon colour', 'giant-accordion' ),
							value:    attrs.iconColor,
							onChange: function ( v ) { setAttrs( { iconColor: v } ); },
						} )
					),

					el( PanelBody, { title: __( 'Background Colours', 'giant-accordion' ), initialOpen: false },
						el( ColourField, {
							label:    __( 'Closed background', 'giant-accordion' ),
							value:    attrs.closedBgColor,
							onChange: function ( v ) { setAttrs( { closedBgColor: v } ); },
						} ),
						el( ColourField, {
							label:    __( 'Open background', 'giant-accordion' ),
							value:    attrs.openBgColor,
							onChange: function ( v ) { setAttrs( { openBgColor: v } ); },
						} ),
						el( ColourField, {
							label:    __( 'Open title colour', 'giant-accordion' ),
							value:    attrs.openTitleColor || attrs.titleColor,
							onChange: function ( v ) { setAttrs( { openTitleColor: v } ); },
						} )
					),

					el( PanelBody, { title: __( 'Behaviour', 'giant-accordion' ), initialOpen: false },
						el( ToggleControl, {
							label:    __( 'Open by default', 'giant-accordion' ),
							checked:  attrs.defaultOpen,
							onChange: function ( v ) { setAttrs( { defaultOpen: v } ); setIsOpen( v ); },
						} )
					)
				),

				/* ── Editor UI ── */
				el( 'div', blockProps,

					/* Header row */
					el( 'div', {
						className: 'ga-item-editor__header',
						style: {
							backgroundColor: headerBg,
							borderRadius:    6,
							display:         'flex',
							alignItems:      'center',
							justifyContent:  'space-between',
							padding:         '16px 24px',
							cursor:          'pointer',
							transition:      'background-color 0.3s ease',
						},
						onClick: function () { setIsOpen( ! isOpen ); },
					},
						/* Title (RichText) */
						el( RichText, {
							tagName:       'span',
							className:     'ga-item-editor__title',
							value:         attrs.title,
							onChange:      function ( v ) { setAttrs( { title: v } ); },
							placeholder:   __( 'Accordion title…', 'giant-accordion' ),
							allowedFormats: [ 'core/bold', 'core/italic' ],
							style: {
								color:      activeTitleColor,
								fontSize:   attrs.titleFontSize + 'px',
								fontWeight: attrs.titleFontWeight,
								flex:       1,
								pointerEvents: 'auto',
								transition: 'color 0.3s ease',
							},
							onClick: function ( e ) { e.stopPropagation(); },
						} ),

						/* Icon */
						el( 'span', {
							className: 'ga-item-editor__icon' + ( isOpen ? ' ga-item-editor__icon--open' : '' ),
							style: {
								color:      attrs.iconColor,
								display:    'flex',
								alignItems: 'center',
								transition: 'transform 0.3s ease',
								transform:  isOpen ? 'rotate(180deg)' : 'rotate(0deg)',
								marginLeft: 16,
								flexShrink: 0,
							},
						}, iconEl )
					),

					/* Body (collapsible in editor via overflow hidden) */
					el( 'div', {
						className: 'ga-item-editor__body',
						style: {
							overflow:   'hidden',
							maxHeight:  isOpen ? '2000px' : '0px',
							transition: 'max-height 0.4s ease',
						},
					},
						el( 'div', {
							style: {
								padding: '20px 24px',
							},
						},
							el( InnerBlocks, {
								templateLock: false,
								template: [
									[ 'core/paragraph', { placeholder: __( 'Add accordion content here…', 'giant-accordion' ) } ],
								],
							} )
						)
					)
				)
			);
		},

		save: function () {
			return el( InnerBlocks.Content, null );
		},
	} );

	/* ═══════════════════════════════════════════
	 * ACCORDION wrapper block
	 * ═══════════════════════════════════════════ */
	registerBlockType( 'giant-accordion/accordion', {

		edit: function ( props ) {
			var attrs    = props.attributes;
			var setAttrs = props.setAttributes;

			var blockProps = useBlockProps( { className: 'ga-accordion-editor' } );

			return el( Fragment, null,

				el( InspectorControls, null,
					el( PanelBody, { title: __( 'Accordion Settings', 'giant-accordion' ), initialOpen: true },
						el( ToggleControl, {
							label:    __( 'Allow multiple items open', 'giant-accordion' ),
							help:     __( 'When off, opening one item closes the others.', 'giant-accordion' ),
							checked:  attrs.allowMultiple,
							onChange: function ( v ) { setAttrs( { allowMultiple: v } ); },
						} )
					)
				),

				el( 'div', blockProps,
					el( InnerBlocks, {
						allowedBlocks: [ 'giant-accordion/item' ],
						template: [
							[ 'giant-accordion/item', { title: 'Accordion item 1' } ],
							[ 'giant-accordion/item', { title: 'Accordion item 2' } ],
						],
						templateLock: false,
					} )
				)
			);
		},

		save: function () {
			return el( InnerBlocks.Content, null );
		},
	} );

} )();
