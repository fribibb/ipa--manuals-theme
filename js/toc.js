/**
 * @file
 * Sidebar table-of-contents behavior for .nested-nav.
 *
 * Ported from a prototype in scripts.js, toc.css and variables.css.
 * Folder links used to switch between navigating and toggling the submenu.
 * The link now navigates and JavaScript adds a separate toggle button.
 *
 * At every level, a folder's <li> is followed by its <ul> as a sibling.
 */
(function (Drupal, once) {
  'use strict';

  function setExpanded(submenu, button, expanded) {
    submenu.style.display = expanded ? '' : 'none';
    button?.classList.toggle('open', expanded);
    button?.setAttribute('aria-expanded', String(expanded));
  }

  Drupal.behaviors.ipamToc = {
    attach(context, settings) {
      once('ipam-toc-folder', '.nested-nav a.folder', context).forEach(function (anchor) {
        const li = anchor.parentElement;
        const submenu = li.nextElementSibling;
        if (submenu?.tagName !== 'UL') {
          return;
        }
        li.classList.add('toc-item-has-children');
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'toc-item-toggle';
        button.setAttribute('aria-label', 'Toggle ' + anchor.textContent.trim());
        button.innerHTML = '<span class="fa fa-chevron-right fa-fw" aria-hidden="true"></span>';
        anchor.insertAdjacentElement('afterend', button);
        setExpanded(submenu, button, false);
        button.addEventListener('click', function () {
          setExpanded(submenu, button, submenu.style.display === 'none');
        });
      });

      once('ipam-toc-trail', '.nested-nav', context).forEach(function (nav) {
        const path = (settings?.ipam?.navigationPath ?? window.location.pathname).replace(/\/$/, '');
        nav.querySelectorAll('a').forEach(function (anchor) {
          if ((anchor.getAttribute('href') ?? '').replace(/\/$/, '') !== path) {
            return;
          }
          anchor.classList.add('active');
          let node = anchor.parentElement;
          while (node && node !== nav) {
            node.classList.add('in-active-trail');
            if (node.tagName === 'LI') {
              const submenu = node.nextElementSibling;
              if (submenu?.tagName === 'UL') {
                setExpanded(submenu, node.querySelector('.toc-item-toggle'), true);
              }
            }
            if (node.tagName === 'UL') {
              const parent = node.previousElementSibling;
              if (parent?.tagName === 'LI') {
                parent.classList.add('has-active-children');
                setExpanded(node, parent.querySelector('.toc-item-toggle'), true);
              } else {
                node.style.display = '';
              }
            }
            node = node.parentElement;
          }
        });
      });
    },
  };
})(Drupal, once);
