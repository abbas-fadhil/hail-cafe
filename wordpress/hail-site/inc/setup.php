<?php
/**
 * Activation: creates the images, two draft pages and two menus. Publishes nothing.
 */
if (!defined('ABSPATH')) {
	exit();
}

register_activation_hook(HAIL_FILE, function () {
	update_option('hail_setup_pending', 1, false);
});
add_action('admin_init', function () {
	if (wp_doing_ajax() || !get_option('hail_setup_pending') || !current_user_can('activate_plugins')) {
		return;
	}
	delete_option('hail_setup_pending');
	hail_setup();
});
function hail_image($name) {
	$ids = (array) get_option('hail_images', []);
	if (!empty($ids[$name]) && wp_get_attachment_url($ids[$name])) {
		return (int) $ids[$name];
	}
	require_once ABSPATH . 'wp-admin/includes/image.php';
	$up = wp_upload_bits("hail-$name.webp", null, file_get_contents(HAIL_DIR . "/assets/$name.webp"));
	if (!empty($up['error'])) {
		return new WP_Error('hail_upload', $up['error']);
	}
	$id = wp_insert_attachment(
		['post_mime_type' => 'image/webp', 'post_title' => "Hail $name", 'post_status' => 'inherit'],
		$up['file'],
		0,
		true,
	);
	if (is_wp_error($id)) {
		return $id;
	}
	wp_update_attachment_metadata($id, wp_generate_attachment_metadata($id, $up['file']));
	$ids[$name] = $id;
	update_option('hail_images', $ids, false);
	return $id;
}
function hail_setup() {
	$pages = (array) get_option('hail_pages', []);
	$menus = (array) get_option('hail_menus', []);
	$swap = [];
	foreach (HAIL_IMAGES as $n => $name) {
		$id = hail_image($name);
		if (is_wp_error($id)) {
			update_option('hail_error', $id->get_error_message(), false);
			return;
		}
		$swap[(string) $n] = (string) $id;
		$swap["https://hail.invalid/$name.webp"] = wp_get_attachment_url($id);
	}
	foreach (['ar', 'en'] as $lang) {
		$t = hail_text($lang);
		if (empty($pages[$lang]) || !get_post($pages[$lang])) {
			$id = wp_insert_post(
				wp_slash([
					'post_type' => 'page',
					'post_status' => 'draft',
					'post_title' => $t['title'],
					'post_excerpt' => $t['desc'],
					'post_name' => 'ar' === $lang ? 'hail' : 'hail-en',
					'comment_status' => 'closed',
					'ping_status' => 'closed',
					'post_content' => strtr(file_get_contents(HAIL_DIR . "/content/$lang.html"), $swap),
					'meta_input' => ['_hail_lang' => $lang],
				]),
				true,
			);
			if (is_wp_error($id)) {
				update_option('hail_error', $id->get_error_message(), false);
				return;
			}
			$pages[$lang] = $id;
			update_option('hail_pages', $pages, false);
		}
		if (empty($menus[$lang]) || !wp_get_nav_menu_object($menus[$lang])) {
			$name = 'ar' === $lang ? 'هَيل: القائمة العربية' : 'Hail: English menu';
			$old = wp_get_nav_menu_object($name);
			if ($old) {
				$menus[$lang] = $old->term_id;
			} else {
				$m = wp_create_nav_menu($name);
				if (!is_wp_error($m)) {
					foreach ($t['menu'] as $i => $x) {
						wp_update_nav_menu_item(
							$m,
							0,
							wp_slash([
								'menu-item-title' => $x[0],
								'menu-item-url' => $x[1],
								'menu-item-attr-title' => $x[2] ?? '',
								'menu-item-classes' => isset($x[2]) ? 'hail-book' : '',
								'menu-item-status' => 'publish',
								'menu-item-type' => 'custom',
								'menu-item-position' => $i + 1,
							]),
						);
					}
					$menus[$lang] = $m;
				}
			}
			update_option('hail_menus', $menus, false);
		}
	}
	delete_option('hail_error');
	set_transient('hail_ready', 1, DAY_IN_SECONDS);
}
add_action('init', function () {
	register_nav_menus(['hail_ar' => 'هَيل: القائمة العربية', 'hail_en' => 'Hail: English menu']);
});
add_action('admin_notices', function () {
	if (!current_user_can('edit_pages')) {
		return;
	}
	$err = get_option('hail_error');
	if ($err) {
		echo '<div class="notice notice-error"><p>' .
			esc_html('تعذّر تجهيز صفحات هَيل: ' . $err . ' أصلح السبب ثم عطّل الإضافة وفعّلها من جديد.') .
			'</p></div>';
		return;
	}
	$screen = get_current_screen();
	if (!$screen || 'plugins' !== $screen->id || !get_transient('hail_ready')) {
		return;
	}
	$p = (array) get_option('hail_pages', []);
	echo '<div class="notice notice-success is-dismissible"><p>صفحتا هَيل جاهزتان كمسودة ولم يُنشر شيء. ';
	foreach (['ar' => 'العربية', 'en' => 'الإنجليزية'] as $l => $n) {
		if (!empty($p[$l])) {
			printf(
				'%s: <a href="%s">تعديل</a>، <a href="%s">معاينة</a>. ',
				esc_html($n),
				esc_url(get_edit_post_link($p[$l])),
				esc_url(get_preview_post_link($p[$l])),
			);
		}
	}
	echo '</p></div>';
});
