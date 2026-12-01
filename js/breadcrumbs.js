/**
 * @file
 * Builds the breadcrumb trail in #breadcrumb-container from .nested-nav.
 *
 * Moved out of an inline <script> that used to live at the bottom of
 * templates/_includes/footer.html.twig. Only attached when the theme's
 * "Enable breadcrumbs" setting is checked (see ipam.libraries.yml and
 * ipam_preprocess_html() in ipam.theme).
 */
(function (Drupal, once) {
  'use strict';

  Drupal.behaviors.ipamBreadcrumbs = {
    attach(context, settings) {
      once('ipam-breadcrumbs', '#breadcrumb-container', context).forEach(function () {
        generateBreadcrumbs();
      });
    },
  };

  function generateBreadcrumbs() {
    // Get current page URL
    const currentPath = window.location.pathname;

    // Find the navigation container
    const navContainer = document.querySelector('.nested-nav');
    if (!navContainer) {
      console.error('Navigation container not found');
      return;
    }

    // Find all links in the navigation
    const allLinks = navContainer.querySelectorAll('a');
    let currentLink = null;

    // Find the link matching the current page
    for (const link of allLinks) {
      if (link.getAttribute('href') === currentPath) {
        currentLink = link;
        break;
      }
    }

    if (!currentLink) {
      console.error('Current page not found in navigation');
      return;
    }

    // Build breadcrumb trail by finding parent items
    const breadcrumbItems = [];

    // Add current page
    breadcrumbItems.push({
      title: currentLink.textContent.trim(),
      href: currentLink.getAttribute('href'),
      isCurrent: true,
    });

    // Find the <li> containing the current link
    let currentLi = currentLink.closest('li');

    // Traverse up to find parent items
    while (currentLi) {
      // Find the <ul> that contains this <li>
      const parentUl = currentLi.parentElement;

      if (!parentUl || parentUl.tagName !== 'UL') {
        break;
      }

      // In this structure, the parent <li> is the previous sibling of the <ul>
      const parentLi = parentUl.previousElementSibling;

      // Make sure it's an <li> element
      if (parentLi && parentLi.tagName === 'LI') {
        const parentLink = parentLi.querySelector('a');
        if (parentLink) {
          breadcrumbItems.unshift({
            title: parentLink.textContent.trim(),
            href: parentLink.getAttribute('href'),
            isCurrent: false,
          });
        }
        currentLi = parentLi;
      } else {
        // No more parents found
        break;
      }
    }

    // Always add Home link at the beginning (first <li> in the nav)
    const homeLink = navContainer.querySelector('ul > li:first-child a');
    if (homeLink && homeLink !== currentLink) {
      // Check if Home is not already in breadcrumbs
      const homeHref = homeLink.getAttribute('href');
      const homeAlreadyAdded = breadcrumbItems.some((item) => item.href === homeHref);

      if (!homeAlreadyAdded) {
        breadcrumbItems.unshift({
          title: homeLink.textContent.trim(),
          href: homeHref,
          isCurrent: false,
        });
      }
    }
    // Generate breadcrumb HTML
    const breadcrumbHtml = `
    <nav aria-label="breadcrumb">
      <ol class="breadcrumb">
        ${breadcrumbItems
          .map((item) => {
            if (item.isCurrent) {
              return `<li class="breadcrumb-item active" aria-current="page">${item.title}</li>`;
            } else {
              return `<li class="breadcrumb-item">
              <a title="${item.title}" href="${item.href}">${item.title}</a>
            </li>`;
            }
          })
          .join('\n        ')}
      </ol>
    </nav>
  `;

    const breadcrumbContainer = document.querySelector('#breadcrumb-container');
    if (breadcrumbContainer && breadcrumbItems.length > 1) {
      breadcrumbContainer.innerHTML = breadcrumbHtml;
    }
  }
})(Drupal, once);
