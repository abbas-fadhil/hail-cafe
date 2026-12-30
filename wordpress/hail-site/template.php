<?php
/**
 * The document around a Hail page. The sections themselves come from the page content.
 * $links and $book are escaped in hail_links().
 */
if (!defined('ABSPATH')) {
	exit();
}

$lang = hail_current();
$t = hail_text($lang);
[$links, $book] = hail_links($lang);

$sprites = [];
foreach (['pod', 'pod2', 'open', 'bean', 'bean2', 'seeds', 'cup'] as $name) {
	$sprites[$name] = plugins_url("assets/sprite-$name.webp", HAIL_FILE);
}
?><!doctype html>
<html lang="<?php echo esc_attr($lang); ?>" dir="<?php echo 'ar' === $lang ? 'rtl' : 'ltr'; ?>">
<head>
	<meta charset="<?php bloginfo('charset'); ?>">
	<meta name="viewport" content="width=device-width,initial-scale=1">
	<meta name="theme-color" content="#0a140e">
	<?php wp_head(); ?>
</head>
<body <?php body_class(); ?>>
<?php wp_body_open(); ?>
<a class="skip" href="#main"><?php echo esc_html($t['skip']); ?></a>

<header class="top">
	<nav aria-label="<?php echo esc_attr($t['brand']); ?>">
		<a class="mark" href="#top"><?php echo esc_html($t['brand']); ?></a>
		<div class="links"><?php echo $links; ?></div>
		<details class="menu">
			<summary><?php echo esc_html($t['menu_label']); ?></summary>
			<div><?php echo $links; ?></div>
		</details>
		<?php echo $book; ?>
	</nav>
</header>

<main id="main">
<?php
while (have_posts()) {
	the_post();
	the_content();
}
?>
</main>

<footer>
	<a class="mark" href="#top"><?php echo esc_html($t['brand']); ?></a>
	<nav aria-label="<?php echo esc_attr($t['menu_label']); ?>"><?php echo $links; ?></nav>
	<a href="#top"><?php echo esc_html($t['f_top']); ?> ↑</a>
</footer>

<script type="application/json" id="data"><?php echo wp_json_encode(['img' => $sprites]); ?></script>
<?php wp_footer(); ?>
</body>
</html>
