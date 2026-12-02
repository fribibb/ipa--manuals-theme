/**
 * @file
 * IPAM theme custom behaviors.
 *
 * Plain jQuery, no build step. Loaded after the vendor scripts in
 * js/vendor/ (see ipam.libraries.yml), so slick, modaal and mmenu are
 * already available as jQuery plugins by the time this file runs.
 *
 * Uses Drupal core's `once()` function (core/once), not jQuery's old
 * `.once()` plugin (core/jquery.once, removed in Drupal 11).
 */
(function ($, Drupal, once) {
  'use strict';

  Drupal.behaviors.ipamBackToTop = {
    attach(context) {
      once('ipam-back-to-top', '#button-top', context).forEach((button) => {
        let visible;
        const update = () => {
          const nextVisible = window.scrollY > 50;
          if (nextVisible === visible) {
            return;
          }
          visible = nextVisible;
          button.style.display = visible ? 'block' : 'none';
        };
        window.addEventListener('scroll', update, { passive: true });
        update();
      });
    },
  };

  /**
   * Carousels (slick).
   */
  Drupal.behaviors.ipamSlick = {
    attach(context, settings) {
      once('ipam-slick', '.view-electrical-safety-resources .view-content', context).forEach(function (el) {
        $(el).slick({
          dots: true,
          infinite: true,
          cssEase: 'linear',
          speed: 300,
          slidesToShow: 3,
          slidesToScroll: 1,
          arrows: true,
          responsive: [
            {
              breakpoint: 1024,
              settings: {
                slidesToShow: 3,
                slidesToScroll: 1,
                infinite: true,
                dots: true,
              },
            },
            {
              breakpoint: 768,
              settings: {
                slidesToShow: 2,
                slidesToScroll: 1,
              },
            },
            {
              breakpoint: 576,
              settings: {
                slidesToShow: 1,
                slidesToScroll: 1,
              },
            },
          ],
        });
      });

      once('ipam-slick', '.path-frontpage .field--name-field-components', context).forEach(function (el) {
        $(el).slick({
          slidesToShow: 1,
          slidesToScroll: 1,
          dots: true,
          infinite: true,
          cssEase: 'linear',
          autoplay: true,
          speed: 1000,
        });
      });

      once('ipam-slick', '.view-video-slider .view-content', context).forEach(function (el) {
        $(el).slick({
          slidesToShow: 1,
          slidesToScroll: 1,
          dots: true,
          infinite: true,
          cssEase: 'linear',
          autoplay: false,
          arrows: true,
          speed: 1000,
        });
      });

      once('ipam-slick-arrows', '.slick-prev', context).forEach(function (el) {
        $(el).append('<i class="fal fa-arrow-circle-left"></i>');
      });
      once('ipam-slick-arrows', '.slick-next', context).forEach(function (el) {
        $(el).append('<i class="fal fa-arrow-circle-right"></i>');
      });
    },
  };

  /**
   * Video and image modals (modaal).
   */
  Drupal.behaviors.ipamModaal = {
    attach(context, settings) {
      once('ipam-modaal', '.video', context).forEach(function (el) {
        $(el).modaal({ type: 'video' });
      });

      once('ipam-modaal', 'a.image', context).forEach(function (el) {
        $(el).modaal({ type: 'image' });
      });
    },
  };

  /**
   * Mobile off-canvas menu (mmenu). Only initialised below the desktop
   * breakpoint, matching the layout/menu-mobile.scss breakpoint.
   */
  Drupal.behaviors.ipamMobileMenu = {
    attach(context) {
      const [nav] = once('ipam-mmenu', '.nested-nav', context);
      if (!nav) {
        return;
      }
      const $nav = $(nav);

      // The header button can sit outside Drupal's current attach context.
      const $opener = $('#mobile-menu-button');
      const [opener] = $opener;
      if (!opener) {
        return;
      }

      // Read the desktop form so both searches submit to the same manual.
      const searchForm = document.querySelector('#header form');
      const searchInput = searchForm?.querySelector('input[name]');

      const config = {
        extensions: {
          all: ['position-right', 'pagedim-black'],
          '(min-width: 600px)': ['listview-large'],
        },
        setSelected: true,
        lazySubmenus: true,

        // This mmenu version disables its keyboard add-on on touch devices.
        keyboardNavigation: false,
        navbars: [
          {
            position: 'top',
            content: ['searchfield', 'close'],
          },
        ],
        searchfield: {
          show: !!searchInput,
          showSubPanels: false,
          search: false,
        },
      };

      const options = {
        offCanvas: {
          page: {
            noSelector: ['#toolbar-administration'],
          },
        },
        searchfield: {
          form: {
            method: 'get',
            action: searchForm?.getAttribute('action') ?? '',
          },
          input: {
            name: searchInput?.name ?? 'keys',
          },
          submit: true,
        },
      };

      let api = null;
      let cancelOpening = false;
      let inertBackground = [];

      function setBackgroundInert(inert) {
        inertBackground.forEach((element) => {
          element.inert = inert;
        });
      }

      // Recheck which controls are visible after the user switches panels.
      function menuControls() {
        return Array.from(nav.querySelectorAll('a[href], button, input, select, textarea, [tabindex]')).filter(
          (control) =>
            control.tabIndex >= 0 &&
            !control.disabled &&
            control.getClientRects().length > 0 &&
            !control.closest('[hidden], [aria-hidden="true"]'),
        );
      }

      function closeMenu() {
        // The opening class clears before mmenu resets its opened flag.
        if (document.documentElement.classList.contains('mm-wrapper_opening')) {
          api.close();
        }
      }

      function requestClose() {
        if ($opener.attr('aria-expanded') === 'true') {
          closeMenu();
        } else {
          // Defer closing until mmenu finishes opening.
          cancelOpening = true;
        }
      }

      function menuKeydown(event) {
        if (!$nav.hasClass('mm-menu_opened')) {
          return;
        }
        if (event.key === 'Escape') {
          event.preventDefault();
          event.stopPropagation();
          requestClose();
        } else if (event.key === 'Tab') {
          // Stop mmenu's window handler from cancelling Tab on touch devices.
          event.stopPropagation();
          if (event.ctrlKey || event.metaKey || event.altKey) {
            return;
          }
          event.preventDefault();
          const controls = menuControls();
          if (!controls.length) {
            return;
          }
          const index = controls.indexOf(document.activeElement);
          const next = event.shiftKey ? (index <= 0 ? controls.length : index) - 1 : (index + 1) % controls.length;
          controls[next].focus();
        }
      }

      function initMobileMenu() {
        if (api) {
          return;
        }

        nav.removeAttribute('style');
        nav.removeAttribute('hidden');

        // Wait for mmenu's panel ID before exposing the button.
        $nav.mmenu(config, options);
        api = $nav.data('mmenu');
        $nav.find('form.mm-searchfield a.mm-searchfield__btn').each(function () {
          // A native submit button handles keyboard activation.
          const button = document.createElement('button');
          button.type = 'submit';
          button.className = 'mm-btn mm-searchfield__btn ipam-search-submit';
          button.setAttribute('aria-label', Drupal.t('Search'));
          button.innerHTML =
            '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">' +
            '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>';
          this.replaceWith(button);
        });

        // A button lets Space activate mmenu's generated close control.
        const closeLink = $nav.find('.mm-btn_close')[0];
        const closeButton = document.createElement('button');
        closeButton.type = 'button';
        closeButton.className = closeLink.className;
        closeButton.setAttribute('aria-label', Drupal.t('Close menu'));
        closeButton.addEventListener('click', requestClose);
        closeLink.replaceWith(closeButton);
        $nav.attr({
          tabindex: '-1',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': $opener.attr('aria-label'),
        });
        $opener.attr({
          'aria-controls': nav.id,
          'aria-expanded': 'false',
        });

        // The markup hides the opener until JavaScript initializes mmenu.
        // Clear aria-hidden so screen readers can reach the button.
        // Chrome warns when a button with aria-hidden holds focus.
        $opener.removeAttr('hidden aria-hidden');

        nav.addEventListener('keydown', menuKeydown, true);
        opener.addEventListener('keydown', menuKeydown, true);
        $opener.on('click', () => {
          if ($nav.hasClass('mm-menu_opened')) {
            requestClose();
          } else {
            api.open();
          }
        });

        // Move focus before hiding the background, which contains the opener.
        api.bind('open:start', function () {
          nav.focus({ preventScroll: true });

          // Include the toolbar, which sits outside the page wrapper.
          inertBackground = $nav.siblings('.mm-page, #toolbar-administration').not('[inert]').get();
          setBackgroundInert(true);
        });

        // Use menu events so ARIA also tracks keyboard and overlay closes.
        api.bind('open:finish', function () {
          // The overlay may already have started closing during opening.
          if (!document.documentElement.classList.contains('mm-wrapper_opening')) {
            return;
          }
          if (cancelOpening) {
            cancelOpening = false;
            closeMenu();
            return;
          }
          $opener.attr('aria-expanded', 'true');
          (menuControls()[0] || nav).focus();
          setTimeout(function () {
            $opener.addClass('is-active');
          }, 100);
        });

        api.bind('close:finish', function () {
          setBackgroundInert(false);
          inertBackground = [];
          cancelOpening = false;
          $opener.attr('aria-expanded', 'false');
          opener.focus({ preventScroll: true });
          setTimeout(function () {
            $opener.removeClass('is-active');
          }, 100);
        });
      }

      const desktop = window.matchMedia('(min-width: 992px)');
      function updateLayout() {
        if (!desktop.matches) {
          initMobileMenu();
        } else if (api) {
          // mmenu moves the menu into absolutely positioned panels.
          // This mmenu build has no teardown API.
          // CSS alone cannot restore the original Bootstrap sidebar.
          // Reload only when crossing to desktop with an initialized drawer.
          window.location.reload();
        }
      }
      desktop.addEventListener('change', updateLayout);
      updateLayout();
    },
  };

  /**
   * Date field widget (uses Drupal core's jquery.ui.datepicker library).
   */
  Drupal.behaviors.ipamDatepicker = {
    attach(context, settings) {
      once(
        'ipam-datepicker',
        '[id^=edit-field-date-amended-value], [id^=edit-field-date-amended-value-1]',
        context,
      ).forEach(function (el) {
        $(el).datepicker({
          dateFormat: 'yy-mm-dd',
          altField: 'input[data-drupal-selector=edit-created]',
          altFormat: 'yy/mm/dd 23:59:59',
          changeMonth: true,
          changeYear: true,
          showAnim: 'slideDown',
          showOn: 'both',
          buttonImage:
            "data:image/svg+xml,%3C%3Fxml version='1.0' encoding='iso-8859-1'%3F%3E%3C!-- Generator: Adobe Illustrator 16.0.0, SVG Export Plug-In . SVG Version: 6.00 Build 0) --%3E%3C!DOCTYPE svg PUBLIC '-//W3C//DTD SVG 1.1//EN' 'http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd'%3E%3Csvg version='1.1' id='Capa_1' xmlns='http://www.w3.org/2000/svg' xmlns:xlink='http://www.w3.org/1999/xlink' x='0px' y='0px' width='511.634px' height='511.634px' viewBox='0 0 511.634 511.634' style='enable-background:new 0 0 511.634 511.634;' xml:space='preserve'%3E%3Cg%3E%3Cpath d='M482.513,83.942c-7.225-7.233-15.797-10.85-25.694-10.85h-36.541v-27.41c0-12.56-4.477-23.315-13.422-32.261 C397.906,4.475,387.157,0,374.591,0h-18.268c-12.565,0-23.318,4.475-32.264,13.422c-8.949,8.945-13.422,19.701-13.422,32.261v27.41 h-109.63v-27.41c0-12.56-4.475-23.315-13.422-32.261C178.64,4.475,167.886,0,155.321,0H137.05 c-12.562,0-23.317,4.475-32.264,13.422c-8.945,8.945-13.421,19.701-13.421,32.261v27.41H54.823c-9.9,0-18.464,3.617-25.697,10.85 c-7.233,7.232-10.85,15.8-10.85,25.697v365.453c0,9.89,3.617,18.456,10.85,25.693c7.232,7.231,15.796,10.849,25.697,10.849h401.989 c9.897,0,18.47-3.617,25.694-10.849c7.234-7.234,10.852-15.804,10.852-25.693V109.639 C493.357,99.739,489.743,91.175,482.513,83.942z M137.047,475.088H54.823v-82.23h82.224V475.088z M137.047,374.59H54.823v-91.358 h82.224V374.59z M137.047,264.951H54.823v-82.223h82.224V264.951z M130.627,134.333c-1.809-1.809-2.712-3.946-2.712-6.423V45.686 c0-2.474,0.903-4.617,2.712-6.423c1.809-1.809,3.946-2.712,6.423-2.712h18.271c2.474,0,4.617,0.903,6.423,2.712 c1.809,1.807,2.714,3.949,2.714,6.423v82.224c0,2.478-0.909,4.615-2.714,6.423c-1.807,1.809-3.946,2.712-6.423,2.712H137.05 C134.576,137.046,132.436,136.142,130.627,134.333z M246.683,475.088h-91.365v-82.23h91.365V475.088z M246.683,374.59h-91.365 v-91.358h91.365V374.59z M246.683,264.951h-91.365v-82.223h91.365V264.951z M356.323,475.088h-91.364v-82.23h91.364V475.088z M356.323,374.59h-91.364v-91.358h91.364V374.59z M356.323,264.951h-91.364v-82.223h91.364V264.951z M349.896,134.333 c-1.807-1.809-2.707-3.946-2.707-6.423V45.686c0-2.474,0.9-4.617,2.707-6.423c1.808-1.809,3.949-2.712,6.427-2.712h18.268 c2.478,0,4.617,0.903,6.427,2.712c1.808,1.807,2.707,3.949,2.707,6.423v82.224c0,2.478-0.903,4.615-2.707,6.423 c-1.807,1.809-3.949,2.712-6.427,2.712h-18.268C353.846,137.046,351.697,136.142,349.896,134.333z M456.812,475.088h-82.228v-82.23 h82.228V475.088z M456.812,374.59h-82.228v-91.358h82.228V374.59z M456.812,264.951h-82.228v-82.223h82.228V264.951z'/%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3C/svg%3E%0A",
          buttonImageOnly: true,
          beforeShow(input, inst) {
            // Use the picker's internal calendar for positioning.
            const calendar = inst.dpDiv;

            // Reposition after jQuery UI places the popup.
            setTimeout(function () {
              calendar.position({
                my: 'left top',
                at: 'left bottom',
                collision: 'none',
                of: input,
              });
            }, 1);
          },
        });
      });
    },
  };

  /**
   * Misc page behaviors: help flyout, external links, amended-reasons
   * view header. Nav folder toggling and active-trail expansion live in
   * Drupal.behaviors.ipamToc below.
   */
  Drupal.behaviors.ipamMisc = {
    attach(context, settings) {
      once('ipam-misc-flyout', '.help-link', context).forEach(function (el) {
        $(el).on('click', function () {
          $('.flyout-container').show('slide', { direction: 'left' }, 500);
        });
      });

      once('ipam-misc-flyout', '.close-link', context).forEach(function (el) {
        $(el).on('click', function () {
          $('.flyout-container').hide('slide', { direction: 'right' }, 500);
        });
      });

      once(
        'ipam-misc-extlink',
        "a:not([href^='#']):not([href^='/']):not([href^='node/']):not([href=''])",
        context,
      ).forEach(function (el) {
        el.setAttribute('target', '_blank');
      });

      once('ipam-misc-amended', '.view-amended-reasons', context).forEach(function (el) {
        const $view = $(el);
        $view.prepend("<input type='checkbox' id='chck1'>");
        $view.find('.view-header').replaceWith('<label for="chck1" class="mt-3 h4">Amended Reasons</label>');
      });
    },
  };
})(jQuery, Drupal, once);
