<?php
/**
 * How the pages look inside the editor.
 */
if (!defined('ABSPATH')) {
	exit();
}

add_action('enqueue_block_assets', function () {
	if (!is_admin()) {
		return;
	}
	$lang = hail_lang(get_the_ID());
	if (!$lang) {
		return;
	}
	wp_enqueue_style('hail-editor', plugins_url('assets/editor.css', HAIL_FILE), [], HAIL_VERSION);
	wp_add_inline_style(
		'hail-editor',
		'.editor-styles-wrapper .is-root-container{direction:' . ('ar' === $lang ? 'rtl' : 'ltr') . '}',
	);
});
