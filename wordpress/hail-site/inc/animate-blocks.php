<?php
/**
 * Adds the wrappers and classes the animation needs while a page is rendered.
 */
if (!defined('ABSPATH')) {
	exit();
}

/** Turn plain editable blocks into the pieces the animation needs. The saved content stays ordinary blocks. */
add_filter(
	'render_block',
	function ($html, $b) {
		$cls = ' ' . ($b['attrs']['className'] ?? '') . ' ';
		if (is_admin() || !hail_current()) {
			return $html;
		}
		if ('core/button' === $b['blockName']) {
			return preg_replace(
				'/class="(?=[^"]*wp-block-button__link)/',
				'class="' . (strpos($cls, ' as-link ') !== false ? 'txt ' : 'btn '),
				$html,
				1,
			);
		}
		if ('core/cover' === $b['blockName']) {
			$html = preg_replace(
				'/class="(?=[^"]*wp-block-cover__image-background)/',
				'class="photo ',
				$html,
				1,
			);
			if (strpos($cls, ' stage ') !== false) {
				$html = preg_replace(
					'/<img[^>]*wp-block-cover__image-background[^>]*>/',
					'<div class="window">$0</div>',
					$html,
					1,
				);
			}
			return $html;
		}
		if (
			'core/heading' === $b['blockName'] &&
			preg_match('/ hail-(title|lines|fill) /', $cls, $m) &&
			preg_match('/^(\s*<h[1-6][^>]*>)(.*)(<\/h[1-6]>\s*)$/s', $html, $p)
		) {
			if ('fill' === $m[1]) {
				return $p[1] . '<span>' . $p[2] . '</span>' . $p[3];
			}
			if ('lines' === $m[1]) {
				return $p[1] .
					'<span>' .
					implode(' </span><span>', preg_split('/<br\s*\/?>/', $p[2])) .
					'</span>' .
					$p[3];
			}
			$n = 0;
			$key = false;
			$out = '';
			foreach (
				preg_split('/(<[^>]+>|\s+)/u', $p[2], -1, PREG_SPLIT_DELIM_CAPTURE | PREG_SPLIT_NO_EMPTY)
				as $x
			) {
				if ('<' === $x[0]) {
					if (preg_match('/^<(\/?)em\b/', $x, $e)) {
						$key = !$e[1];
					} elseif (0 === stripos($x, '<br')) {
						$out .= ' ';
					}
					continue;
				}
				$out .=
					'' === trim($x)
						? ' '
						: '<span class="hw' .
							($key ? ' key' : '') .
							'"><i style="--n:' .
							$n++ .
							'">' .
							$x .
							'</i></span>';
			}
			return preg_replace(
				'/>$/',
				' aria-label="' . esc_attr(trim(wp_strip_all_tags(str_replace('<br', ' <br', $p[2])))) . '">',
				$p[1],
			) .
				'<span aria-hidden="true">' .
				$out .
				'</span>' .
				$p[3];
		}
		return $html;
	},
	10,
	2,
);
