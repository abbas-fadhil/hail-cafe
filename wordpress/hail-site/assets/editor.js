(function (b, e, be, c, ssr) {
  var el = e.createElement,
    T = window.HAIL_TASTE;
  b.registerBlockType('hail/taste', {
    apiVersion: 3,
    title: 'هَيل: جهّز قهوتك',
    category: 'widgets',
    icon: 'coffee',
    attributes: T.attributes,
    supports: { html: false, multiple: false },
    edit: function (p) {
      return el(
        'div',
        be.useBlockProps(),
        el(
          be.InspectorControls,
          null,
          el(
            c.PanelBody,
            { title: 'خيارات القهوة' },
            Object.keys(T.labels).map(function (k) {
              return el(c.TextControl, {
                key: k,
                label: T.labels[k],
                value: p.attributes[k],
                __nextHasNoMarginBottom: true,
                __next40pxDefaultSize: true,
                onChange: function (v) {
                  var o = {};
                  o[k] = v;
                  p.setAttributes(o);
                },
              });
            }),
          ),
        ),
        el(c.Disabled, null, el(ssr, { block: 'hail/taste', attributes: p.attributes })),
      );
    },
    save: function () {
      return null;
    },
  });
})(
  wp.blocks,
  wp.element,
  wp.blockEditor,
  wp.components,
  wp.serverSideRender.ServerSideRender || wp.serverSideRender,
);
