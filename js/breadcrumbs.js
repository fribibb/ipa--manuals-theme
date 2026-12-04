/**
 * @file
 * Builds the breadcrumb trail in #breadcrumb-container from .nested-nav.
 *
 * Moved out of an inline script in templates/_includes/footer.html.twig.
 * Only attached when the theme's "Enable breadcrumbs" setting is checked.
 * See ipam.libraries.yml and ipam_preprocess_html() in ipam.theme.
 */

(function (Drupal, once) {
  'use strict';

  const trimTrailingSlashes = (path) => path.replace(/\/+$/, '');

  Drupal.behaviors.ipamBreadcrumbs = {
    attach(context, settings) {
      for (const container of once('ipam-breadcrumbs', '#breadcrumb-container', context)) {
        generateBreadcrumbs(container, settings);
      }
    },
  };

  function generateBreadcrumbs(container, settings) {
    // Find the navigation container.
    const navContainer = document.querySelector('.nested-nav');
    if (!navContainer) {
      return;
    }

    // Use the manual alias on direct node URLs and the current path elsewhere.
    const currentPath = trimTrailingSlashes(settings?.ipam?.navigationPath ?? window.location.pathname);

    // Find the navigation link matching the current page.
    let currentLink;
    for (const link of navContainer.querySelectorAll('a[href]')) {
      if (trimTrailingSlashes(link.getAttribute('href')) === currentPath) {
        currentLink = link;
        break;
      }
    }
    if (!currentLink) {
      return;
    }

    // Start the breadcrumb trail with the current page.
    const trail = [currentLink];

    // Find the list item containing the current link.
    let item = currentLink.closest('li');

    // Walk up the containing lists to find parent items.
    while (item?.parentElement?.tagName === 'UL') {
      // Each submenu follows its parent list item as a sibling.
      item = item.parentElement.previousElementSibling;

      // Stop when the list has no parent item.
      if (item?.tagName !== 'LI') {
        break;
      }
      const parentLink = item.querySelector('a');
      if (parentLink) {
        trail.push(parentLink);
      }
    }

    // The first link in the menu is the manual home. Add it once.
    const homeLink = navContainer.querySelector('ul > li:first-child a');
    if (homeLink) {
      const homeHref = homeLink.getAttribute('href');
      if (!trail.some((link) => link.getAttribute('href') === homeHref)) {
        trail.push(homeLink);
      }
    }

    if (trail.length < 2) {
      return;
    }

    // Generate the breadcrumb markup with the manual home first.
    const nav = document.createElement('nav');
    nav.setAttribute('aria-label', 'breadcrumb');
    const list = document.createElement('ol');
    list.className = 'breadcrumb';
    for (const source of trail.reverse()) {
      const li = document.createElement('li');
      li.className = 'breadcrumb-item';
      const title = source.textContent.trim();
      if (source === currentLink) {
        li.classList.add('active');
        li.setAttribute('aria-current', 'page');
        li.textContent = title;
      } else {
        const link = document.createElement('a');
        link.textContent = title;
        link.title = title;
        const href = source.getAttribute('href');

        // Allow only local or HTTP(S) links from menu fragments.
        if (href) {
          try {
            const url = new URL(href, window.location.href);
            if (url.protocol === 'http:' || url.protocol === 'https:') {
              link.href = url.href;
            }
          } catch {
            // Keep malformed navigation links as readable text.
          }
        }
        li.appendChild(link);
      }
      list.appendChild(li);
    }
    nav.appendChild(list);
    container.replaceChildren(nav);
  }
})(Drupal, once);
