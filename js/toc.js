/**
 * @file
 * Sidebar table-of-contents behavior for .nested-nav.
 *
 * Ported from a prototype (scripts.js/toc.css/variables.css). Replaces the
 * old behavior where clicking a folder link sometimes navigated and
 * sometimes just toggled its submenu. Now the link always navigates and a
 * dedicated toggle button (inserted here, not in the Twig template) always
 * toggles the submenu.
 *
 * Assumes the existing menu markup: a folder's <li> is immediately
 * followed by a sibling <ul> submenu (not nested inside the <li>), all the
 * way down. No template changes.
 */
(function (Drupal, once) {

  'use strict';

  Drupal.behaviors.ipamToc = {
    attach: function (context, settings) {
      once('ipam-toc-folder', 'a.folder', context).forEach(function (folderAnchor) {
        var li = folderAnchor.parentElement;
        li.classList.add('toc-item-has-children');
        var submenu = li.nextElementSibling;

        if (submenu) {
          submenu.style.display = 'none';
        }

        var btn = document.createElement('button');
        btn.className = 'toc-item-toggle';
        btn.innerHTML = '<span class="fa fa-chevron-right fa-fw" aria-hidden="true"></span><span class="sr-only">toggle menu</span>';
        btn.setAttribute('aria-expanded', 'false');
        folderAnchor.insertAdjacentElement('afterend', btn);

        btn.addEventListener('click', function () {
          var isHidden = submenu.style.display === 'none';
          if (isHidden) {
            submenu.style.display = '';
            btn.classList.add('open');
            btn.setAttribute('aria-expanded', 'true');
          }
          else {
            submenu.style.display = 'none';
            btn.classList.remove('open');
            btn.setAttribute('aria-expanded', 'false');
          }
          folderAnchor.classList.toggle('active');
        });
      });

      once('ipam-toc-trail', '.nested-nav', context).forEach(function (nav) {
        var url = window.location.pathname.replace(/\/$/, '');

        nav.querySelectorAll('a').forEach(function (anchor) {
          if (anchor.getAttribute('href') !== url) {
            return;
          }

          anchor.classList.add('active');
          var node = anchor.parentElement;

          while (node) {
            var tag = node.tagName.toLowerCase();

            if (tag === 'li') {
              node.classList.add('in-active-trail');

              var parentElementLi = node.parentElement && node.parentElement.previousElementSibling;
              if (parentElementLi && parentElementLi.tagName && parentElementLi.tagName.toLowerCase() === 'li') {
                parentElementLi.classList.add('has-active-children');
                var activeButton = parentElementLi.querySelector('button.toc-item-toggle');
                if (activeButton) {
                  activeButton.classList.add('open');
                }
              }

              var nextSibling = node.nextElementSibling;
              if (nextSibling && nextSibling.tagName.toLowerCase() === 'ul') {
                nextSibling.style.display = '';
              }

              node.querySelectorAll(':scope > a, :scope > button').forEach(function (el) {
                if (el.tagName.toLowerCase() === 'a') {
                  el.classList.add('active');
                }
              });
            }
            else if (tag === 'ul') {
              node.classList.add('in-active-trail');
              node.style.display = '';
            }

            if (node.classList.contains('nested-nav')) {
              break;
            }
            node = node.parentElement;
          }
        });
      });
    }
  };

})(Drupal, once);
