/**
 * @file
 * Keep wide body tables reachable without scrolling the whole page.
 */
(function (Drupal, once) {
  'use strict';

  const observers = new WeakMap();
  const selector = '.field--name-body table';

  function tables(context) {
    // Drupal can attach behaviors to a table directly as well as its parent.
    const elements = [...context.querySelectorAll(selector)];
    if (context.matches?.(selector)) {
      elements.unshift(context);
    }
    return elements;
  }

  Drupal.behaviors.ipamTables = {
    attach(context) {
      once('ipam-tables', tables(context)).forEach((table) => {
        let wrapper = table.parentElement;
        if (!wrapper?.classList.contains('ipam-table-scroll')) {
          wrapper = document.createElement('div');
          wrapper.className = 'ipam-table-scroll';
          table.before(wrapper);
          wrapper.appendChild(table);
        }

        let scrollable;
        const update = () => {
          // Allow for rounding so an almost fitting table adds no tab stop.
          const next = wrapper.scrollWidth > wrapper.clientWidth + 1;
          if (next === scrollable) {
            return;
          }
          scrollable = next;
          if (scrollable) {
            wrapper.setAttribute('tabindex', '0');
            wrapper.setAttribute('role', 'region');
            wrapper.setAttribute('aria-label', Drupal.t('Scrollable table'));
          } else {
            wrapper.removeAttribute('tabindex');
            wrapper.removeAttribute('role');
            wrapper.removeAttribute('aria-label');
          }
        };

        // Watch the table too so a content change can alter keyboard access.
        const observer = new ResizeObserver(update);
        observer.observe(wrapper);
        observer.observe(table);
        observers.set(table, observer);
        update();
      });
    },
    detach(context, settings, trigger) {
      if (trigger === 'unload') {
        once.remove('ipam-tables', tables(context)).forEach((table) => {
          observers.get(table)?.disconnect();
          observers.delete(table);
        });
      }
    },
  };
})(Drupal, once);
