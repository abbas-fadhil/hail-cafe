/** Hail menu: category tabs, and a sheet with one item's details, extras and total. */
(() => {
  const root = document.querySelector('.cmenu');
  if (!root) return;
  const text = JSON.parse(document.querySelector('#menu-data').textContent);
  const tabs = [...root.querySelectorAll('.tabs a')];
  const panels = tabs.map((tab) => document.getElementById(tab.hash.slice(1)));
  const price = (value) => `${value.toLocaleString('en-US')} ${text.currency}`;

  /* ---------- Tabs. Without JavaScript they are links to five open lists. ---------- */
  const tablist = root.querySelector('.tabs');
  tablist.setAttribute('role', 'tablist');
  tabs.forEach((tab, i) => {
    tab.setAttribute('role', 'tab');
    tab.id = `tab-${i}`;
    tab.setAttribute('aria-controls', panels[i].id);
    panels[i].setAttribute('role', 'tabpanel');
    panels[i].setAttribute('aria-labelledby', tab.id);
  });

  const show = (index, animate = true) => {
    const before = root.offsetHeight;
    tabs.forEach((tab, i) => {
      const on = i === index;
      tab.setAttribute('aria-selected', on);
      tab.tabIndex = on ? 0 : -1;
      panels[i].hidden = !on;
      panels[i].classList.toggle('fresh', on && animate);
    });
    // Bring the chosen tab into view on phones, without moving the page.
    const tab = tabs[index].getBoundingClientRect();
    const list = tablist.getBoundingClientRect();
    tablist.scrollBy({ left: tab.left + tab.width / 2 - (list.left + list.width / 2) });
    // The scroll scenes below depend on this section's height.
    if (root.offsetHeight !== before) window.ScrollTrigger?.refresh();
  };
  tabs.forEach((tab, i) => {
    tab.addEventListener('click', (e) => {
      e.preventDefault();
      show(i);
    });
    tab.addEventListener('keydown', (e) => {
      const forward = document.documentElement.dir === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
      const back = forward === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
      const last = tabs.length - 1;
      const next = { [forward]: i === last ? 0 : i + 1, [back]: i === 0 ? last : i - 1, Home: 0, End: last }[
        e.key
      ];
      if (next === undefined) return;
      e.preventDefault();
      show(next);
      tabs[next].focus({ preventScroll: true });
    });
  });
  show(
    Math.max(
      0,
      panels.findIndex((panel) => `#${panel.id}` === location.hash),
    ),
    false,
  );

  /* ---------- The item sheet ---------- */
  const sheet = document.querySelector('.sheet');
  const find = (selector) => sheet.querySelector(selector);
  const extras = find('fieldset');
  let base = 0;

  const updateTotal = () => {
    const added = [...extras.querySelectorAll(':checked')].reduce((sum, box) => sum + +box.value, 0);
    find('output').value = price(base + added);
  };
  const open = (item) => {
    const { price: itemPrice, other, extras: keys } = item.dataset;
    base = +itemPrice;
    find('img').src = item.querySelector('img').src;
    find('h3').textContent = item.querySelector('h4').textContent;
    find('.other').textContent = other;
    find('.about').textContent = item.querySelector('.about').textContent;
    find('.facts').textContent = item.querySelector('.facts').textContent;
    extras.querySelectorAll('label').forEach((label) => label.remove());
    extras.hidden = !keys;
    for (const key of keys ? keys.split(' ') : []) {
      const [name, value] = text.extras[key];
      const label = document.createElement('label');
      const box = document.createElement('input');
      const cost = document.createElement('span');
      box.type = 'checkbox';
      box.value = value;
      cost.textContent = `+ ${price(value)}`;
      label.append(box, name, cost);
      extras.append(label);
    }
    updateTotal();
    sheet.showModal();
    find('.sbody').scrollTop = 0;
    sheet.scrollTop = 0; // on phones the whole sheet scrolls: always start at the photo
  };
  root.addEventListener('click', (e) => {
    const button = e.target.closest('.open');
    if (button) open(button.closest('.item'));
  });
  extras.addEventListener('change', updateTotal);
  find('.shut').addEventListener('click', () => sheet.close());
  sheet.addEventListener('click', (e) => {
    if (e.target === sheet) sheet.close(); // the area outside
  });
  // The page must not scroll behind the open sheet.
  const onWheel = (e) => {
    const scrolls = e.target.closest('.sbody') || sheet.scrollHeight > sheet.clientHeight;
    if (e.target === sheet || !scrolls) e.preventDefault();
  };
  sheet.addEventListener('wheel', onWheel, { passive: false });
})();
