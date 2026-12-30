<?php
/**
 * Plugin Name: Hail Site
 * Description: صفحة هَيل الرئيسية المتحركة بالعربية والإنجليزية. تنشئ مسودتين قابلتين للتعديل ولا تنشر شيئًا.
 * Version: 1.1.0
 * Requires at least: 6.8
 * Requires PHP: 7.4
 * Text Domain: hail-site
 */
if (!defined('ABSPATH')) {
	exit();
}

const HAIL_VERSION = '1.1.0';
const HAIL_FILE = __FILE__;
const HAIL_DIR = __DIR__;
const HAIL_IMAGES = [
	900001 => 'burst',
	900002 => 'table',
	900003 => 'pour',
	900004 => 'sprite-pod',
	900005 => 'sprite-open',
	900006 => 'sprite-bean',
	900007 => 'sprite-cup',
];

function hail_text($lang) {
	static $all = null;
	if (null === $all) {
		$all = json_decode(file_get_contents(__DIR__ . '/content/site.json'), true);
	}
	return $all[$lang];
}
/** Language of a Hail page, or '' for every other page on the site. */
function hail_lang($id) {
	$l = $id ? get_post_meta($id, '_hail_lang', true) : '';
	return in_array($l, ['ar', 'en'], true) ? $l : '';
}
function hail_current() {
	return is_singular('page') ? hail_lang(get_queried_object_id()) : '';
}

foreach (['setup', 'taste-block', 'front-end', 'animate-blocks', 'links', 'editor'] as $hail_part) {
	require_once HAIL_DIR . "/inc/$hail_part.php";
}
