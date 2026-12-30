<?php
/**
 * The "taste builder" block: its editable texts and its markup.
 */
if (!defined('ABSPATH')) {
	exit();
}

function hail_taste_fields() {
	return [
		'd_slip' => 'عنوان الورقة',
		'd_type' => 'عنوان القهوة',
		'd_t1' => 'القهوة 1',
		'd_t2' => 'القهوة 2',
		'd_t3' => 'القهوة 3 (تظهر بالحليب)',
		'd_hail' => 'عنوان الهيل',
		'd_l1' => 'الهيل 1',
		'd_l2' => 'الهيل 2',
		'd_l3' => 'الهيل 3',
		'd_rl' => 'الهيل في الطلب (افصل بـ |)',
		'd_sugar' => 'عنوان السكر',
		'd_s1' => 'السكر 1',
		'd_s2' => 'السكر 2',
		'd_s3' => 'السكر 3',
		'd_rs' => 'السكر في الطلب (افصل بـ |)',
		'd_copy' => 'زر النسخ',
		'd_copied' => 'رسالة النجاح',
		'd_fail' => 'رسالة التعذّر',
		'brand' => 'الاسم في النص المنسوخ',
	];
}
add_action('init', function () {
	$attrs = [];
	$ar = hail_text('ar');
	foreach (hail_taste_fields() as $k => $label) {
		$attrs[$k] = ['type' => 'string', 'default' => $ar['taste'][$k]];
	}
	wp_register_script(
		'hail-editor',
		plugins_url('assets/editor.js', HAIL_FILE),
		['wp-blocks', 'wp-element', 'wp-block-editor', 'wp-components', 'wp-server-side-render'],
		HAIL_VERSION,
		true,
	);
	wp_add_inline_script(
		'hail-editor',
		'window.HAIL_TASTE=' .
			wp_json_encode(['attributes' => $attrs, 'labels' => hail_taste_fields()]) .
			';',
		'before',
	);
	register_block_type('hail/taste', [
		'api_version' => 3,
		'title' => 'هَيل: جهّز قهوتك',
		'category' => 'widgets',
		'attributes' => $attrs,
		'supports' => ['html' => false, 'multiple' => false],
		'editor_script_handles' => ['hail-editor'],
		'render_callback' => 'hail_taste_render',
	]);
});
function hail_taste_render($a) {
	$three = function ($s) {
		return array_pad(array_map('trim', explode('|', $s)), 3, '');
	};
	$t = [
		'types' => [$a['d_t1'], $a['d_t2'], $a['d_t3']],
		'levels' => [$a['d_l1'], $a['d_l2'], $a['d_l3']],
		'rl' => $three($a['d_rl']),
		'rs' => $three($a['d_rs']),
		'brand' => $a['brand'],
		'copied' => $a['d_copied'],
		'fail' => $a['d_fail'],
	];
	$radios = function ($legend, $name, $opts) {
		$h = '<fieldset><legend>' . esc_html($legend) . '</legend>';
		foreach ($opts as $i => $o) {
			$h .= sprintf(
				'<label><input type="radio" name="%s" value="%d"%s><span>%s</span></label>',
				esc_attr($name),
				$i + 1,
				$i ? '' : ' checked',
				esc_html($o),
			);
		}
		return $h . '</fieldset>';
	};
	return '<div class="cupstage" aria-hidden="true"><div class="ring"></div><div class="cup"><img src="' .
		esc_url(plugins_url('assets/sprite-cup.webp', HAIL_FILE)) .
		'" alt=""><i class="milk"></i></div></div>' .
		'<form class="slip" id="slip" data-t="' .
		esc_attr(wp_json_encode($t)) .
		'"><h3>' .
		esc_html($a['d_slip']) .
		'</h3>' .
		$radios($a['d_type'], 't', $t['types']) .
		'<div class="field"><label for="hl">' .
		esc_html($a['d_hail']) .
		'</label><input id="hl" type="range" min="1" max="3" value="2" step="1"><output id="hlo" for="hl">' .
		esc_html($a['d_l2']) .
		'</output></div>' .
		$radios($a['d_sugar'], 's', [$a['d_s1'], $a['d_s2'], $a['d_s3']]) .
		'<p class="result" id="result" aria-live="polite"></p><button type="submit" class="btn dark">' .
		esc_html($a['d_copy']) .
		'</button><p class="status" id="status" role="status"></p></form>';
}
