<?php
/**
 * Template, styles, scripts and head tags of the Hail pages.
 */
if (!defined('ABSPATH')) {
	exit();
}

add_filter(
	'template_include',
	function ($t) {
		return hail_current() ? HAIL_DIR . '/template.php' : $t;
	},
	99,
);
add_filter('pre_get_document_title', function ($t) {
	return hail_current() ? wp_strip_all_tags(get_the_title(get_queried_object_id())) : $t;
});
add_action(
	'wp_enqueue_scripts',
	function () {
		if (!hail_current()) {
			return;
		}
		foreach (wp_styles()->queue as $h) {
			// The page has its own look: leave the active theme's stylesheet out of it.
			$src = isset(wp_styles()->registered[$h]) ? wp_styles()->registered[$h]->src : '';
			if (is_string($src) && false !== strpos($src, '/themes/')) {
				wp_dequeue_style($h);
			}
		}
		$u = plugins_url('assets/', HAIL_FILE);
		wp_enqueue_style('hail', $u . 'hail.css', [], HAIL_VERSION);
		wp_enqueue_script('hail-gsap', $u . 'gsap.min.js', [], '3.15.1', true);
		wp_enqueue_script('hail-scrolltrigger', $u . 'ScrollTrigger.min.js', ['hail-gsap'], '3.15.1', true);
		wp_enqueue_script('hail', $u . 'hail.js', ['hail-scrolltrigger'], HAIL_VERSION, true);
	},
	999,
);
add_filter('body_class', function ($c) {
	if (hail_current()) {
		$c[] = 'hail';
	}
	return $c;
});
/** Description, sharing preview, icon and the link between the two languages. */
add_action(
	'wp_head',
	function () {
		$lang = hail_current();
		if (!$lang) {
			return;
		}
		$id = get_queried_object_id();
		$u = plugins_url('assets/', HAIL_FILE);
		$desc = wp_strip_all_tags(get_post_field('post_excerpt', $id));
		printf(
			'<link rel="preload" href="%s" as="font" type="font/woff2" crossorigin>' . "\n",
			esc_url($u . 'Amiri-Bold.woff2'),
		);
		if (!has_site_icon()) {
			printf('<link rel="icon" href="%s" type="image/webp">' . "\n", esc_url($u . 'sprite-open.webp'));
		}
		if ($desc) {
			printf('<meta name="description" content="%s">' . "\n", esc_attr($desc));
		}
		if ('publish' !== get_post_status($id)) {
			return;
		}
		$tags = [
			'og:type' => 'website',
			'og:title' => wp_strip_all_tags(get_the_title($id)),
			'og:description' => $desc,
			'og:url' => get_permalink($id),
			'og:image' => $u . 'table.webp',
			'og:locale' => $lang,
		];
		foreach ($tags as $k => $v) {
			printf('<meta property="%s" content="%s">' . "\n", esc_attr($k), esc_attr($v));
		}
		foreach ((array) get_option('hail_pages', []) as $l => $p) {
			if ('publish' === get_post_status($p)) {
				printf(
					'<link rel="alternate" hreflang="%s" href="%s">' . "\n",
					esc_attr($l),
					esc_url(get_permalink($p)),
				);
			}
		}
	},
	1,
);
