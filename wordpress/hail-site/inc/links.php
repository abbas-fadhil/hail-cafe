<?php
/**
 * Header and footer links.
 */
if (!defined('ABSPATH')) {
	exit();
}

/** Links for the header and footer; editable under Appearance > Menus. */
function hail_links($lang) {
	$loc = get_nav_menu_locations();
	$own = (array) get_option('hail_menus', []);
	$items = wp_get_nav_menu_items(!empty($loc["hail_$lang"]) ? $loc["hail_$lang"] : $own[$lang] ?? 0);
	$links = '';
	$book = '';
	foreach ($items ? $items : [] as $i) {
		if (in_array('hail-book', (array) $i->classes, true)) {
			$book =
				'<a class="book" href="' .
				esc_url($i->url) .
				'"><span class="long">' .
				esc_html($i->title) .
				'</span><span class="short">' .
				esc_html($i->attr_title ? $i->attr_title : $i->title) .
				'</span></a>';
		} else {
			$links .= '<a href="' . esc_url($i->url) . '">' . esc_html($i->title) . '</a>';
		}
	}
	$o = 'ar' === $lang ? 'en' : 'ar';
	$pages = (array) get_option('hail_pages', []);
	$id = $pages[$o] ?? 0;
	if (
		$id &&
		('publish' === get_post_status($id) || current_user_can('edit_post', $id)) &&
		'trash' !== get_post_status($id)
	) {
		$links .=
			'<a href="' .
			esc_url('publish' === get_post_status($id) ? get_permalink($id) : get_preview_post_link($id)) .
			'" lang="' .
			$o .
			'" hreflang="' .
			$o .
			'">' .
			('en' === $o ? 'English' : 'العربية') .
			'</a>';
	}
	return [$links, $book];
}
