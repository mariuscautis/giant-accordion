/**
 * Giant Accordion — Frontend script (no build step required).
 * Handles open/close animation with smooth height transition.
 */
( function () {
	'use strict';

	function initAccordions() {
		var accordions = document.querySelectorAll( '.ga-accordion' );

		accordions.forEach( function ( accordion ) {
			var allowMultiple = accordion.dataset.allowMultiple === 'true';
			var items         = accordion.querySelectorAll( '.ga-item' );

			items.forEach( function ( item ) {
				var header = item.querySelector( '.ga-item__header' );
				var body   = item.querySelector( '.ga-item__body' );

				if ( ! header || ! body ) return;

				/* Set initial height so CSS transition has a known start value. */
				if ( item.classList.contains( 'ga-item--open' ) ) {
					body.style.maxHeight = body.scrollHeight + 'px';
					body.setAttribute( 'aria-hidden', 'false' );
					header.setAttribute( 'aria-expanded', 'true' );
					applyOpenBg( item );
				} else {
					body.style.maxHeight = '0px';
					body.setAttribute( 'aria-hidden', 'true' );
					header.setAttribute( 'aria-expanded', 'false' );
					applyClosedBg( item );
				}

				header.addEventListener( 'click', function () {
					var isCurrentlyOpen = item.classList.contains( 'ga-item--open' );

					/* Close all siblings if allowMultiple is false */
					if ( ! allowMultiple && ! isCurrentlyOpen ) {
						items.forEach( function ( sibling ) {
							if ( sibling !== item && sibling.classList.contains( 'ga-item--open' ) ) {
								closeItem( sibling );
							}
						} );
					}

					if ( isCurrentlyOpen ) {
						closeItem( item );
					} else {
						openItem( item );
					}
				} );
			} );
		} );
	}

	function openItem( item ) {
		var header = item.querySelector( '.ga-item__header' );
		var body   = item.querySelector( '.ga-item__body' );

		item.classList.add( 'ga-item--open' );
		body.setAttribute( 'aria-hidden', 'false' );
		header.setAttribute( 'aria-expanded', 'true' );

		/* Let the browser paint the 0px state before animating to full height */
		body.style.maxHeight = body.scrollHeight + 'px';

		applyOpenBg( item );
	}

	function closeItem( item ) {
		var header = item.querySelector( '.ga-item__header' );
		var body   = item.querySelector( '.ga-item__body' );

		item.classList.remove( 'ga-item--open' );
		body.setAttribute( 'aria-hidden', 'true' );
		header.setAttribute( 'aria-expanded', 'false' );

		/* Collapse by setting explicit current height first, then animating to 0 */
		body.style.maxHeight = body.scrollHeight + 'px';
		requestAnimationFrame( function () {
			requestAnimationFrame( function () {
				body.style.maxHeight = '0px';
			} );
		} );

		applyClosedBg( item );
	}

	function applyOpenBg( item ) {
		var header = item.querySelector( '.ga-item__header' );
		var title  = item.querySelector( '.ga-item__title' );
		if ( header ) {
			header.style.backgroundColor = item.dataset.openBg || '';
		}
		if ( title && item.dataset.openTitleColor ) {
			title.style.color = item.dataset.openTitleColor;
		}
	}

	function applyClosedBg( item ) {
		var header = item.querySelector( '.ga-item__header' );
		var title  = item.querySelector( '.ga-item__title' );
		if ( header ) {
			header.style.backgroundColor = item.dataset.closedBg || '';
		}
		if ( title && item.dataset.closedTitleColor ) {
			title.style.color = item.dataset.closedTitleColor;
		}
	}

	if ( document.readyState === 'loading' ) {
		document.addEventListener( 'DOMContentLoaded', initAccordions );
	} else {
		initAccordions();
	}

} )();
