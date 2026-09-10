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

  /**
   * Carousels (slick).
   */
  Drupal.behaviors.ipamSlick = {
    attach: function (context, settings) {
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
                dots: true
              }
            },
            {
              breakpoint: 768,
              settings: {
                slidesToShow: 2,
                slidesToScroll: 1
              }
            },
            {
              breakpoint: 576,
              settings: {
                slidesToShow: 1,
                slidesToScroll: 1
              }
            }
          ]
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
          speed: 1000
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
          speed: 1000
        });
      });

      once('ipam-slick-arrows', '.slick-prev', context).forEach(function (el) {
        $(el).append('<i class="fal fa-arrow-circle-left"></i>');
      });
      once('ipam-slick-arrows', '.slick-next', context).forEach(function (el) {
        $(el).append('<i class="fal fa-arrow-circle-right"></i>');
      });
    }
  };

  /**
   * Video and image modals (modaal).
   */
  Drupal.behaviors.ipamModaal = {
    attach: function (context, settings) {
      once('ipam-modaal', '.video', context).forEach(function (el) {
        $(el).modaal({type: 'video'});
      });

      once('ipam-modaal', 'a.image', context).forEach(function (el) {
        $(el).modaal({type: 'image'});
      });
    }
  };

  /**
   * Mobile off-canvas menu (mmenu). Only initialised below the desktop
   * breakpoint, matching the layout/menu-mobile.scss breakpoint.
   */
  Drupal.behaviors.ipamMobileMenu = {
    attach: function (context, settings) {
      var navEls = once('ipam-mmenu', '.nested-nav', context);
      if (navEls.length === 0) {
        return;
      }
      var $nav = $(navEls[0]);

      var $icon = $('#mobile-menu-button', context);
      var initialised = false;

      var config = {
        extensions: {
          'all': ['position-right', 'pagedim-black'],
          '(min-width: 600px)': ['listview-large']
        },
        setSelected: true,
        lazySubmenus: true,
        offCanvas: {
          position: 'bottom',
          zposition: 'front'
        },
        keyboardNavigation: {
          enable: true,
          enhance: true
        },
        navbars: [
          {
            position: 'top',
            content: ['searchfield']
          }
        ],
        searchfield: {
          showSubPanels: false,
          search: false
        }
      };

      var options = {
        offCanvas: {
          page: {
            noSelector: ['#toolbar-administration']
          }
        },
        searchfield: {
          form: {
            method: 'get',
            action: '/search'
          },
          input: {
            name: 'keywords'
          },
          submit: true
        }
      };

      var api = null;

      function initMobileMenu() {
        if (initialised) {
          return;
        }
        initialised = true;

        $nav[0].removeAttribute('style');
        $nav[0].removeAttribute('hidden');

        // The button is `hidden`/`aria-hidden` by default in the markup
        // (progressive enhancement: no JS, no button). It's a real,
        // clickable control once mmenu is initialised, so both need to go
        // — leaving aria-hidden on a focusable control is invalid ARIA and
        // Chrome logs "Blocked aria-hidden on an element because its
        // descendant retained focus" when it's clicked.
        $icon[0].removeAttribute('hidden');
        $icon[0].removeAttribute('aria-hidden');

        $nav.mmenu(config, options);
        api = $nav.data('mmenu');

        $icon.on('click', function () {
          api.open();
        });

        api.bind('open:finish', function () {
          setTimeout(function () {
            $icon.addClass('is-active');
          }, 100);
        });

        api.bind('close:finish', function () {
          setTimeout(function () {
            $icon.removeClass('is-active');
          }, 100);
        });
      }

      $(window).on('resize.ipamMobileMenu', function () {
        if (document.documentElement.clientWidth < 992) {
          initMobileMenu();
        }
        else if (api) {
          // Resized back up past the breakpoint after mmenu was actually
          // initialised. mmenu doesn't offer a clean teardown (no
          // destroy() in this build), and it restructures .nested-nav
          // deeply enough — panels are position:absolute, its own
          // theming, etc. — that trying to force it back into a normal
          // Bootstrap sidebar via CSS doesn't hold up (confirmed: every
          // layer fixed exposed another one underneath). A reload is
          // simple and guaranteed-correct for a transition real users
          // hit rarely (resizing an actual browser window across the
          // breakpoint, not just rotating a phone).
          window.location.reload();
        }
      });
      $(window).trigger('resize.ipamMobileMenu');
    }
  };

  /**
   * Date field widget (uses Drupal core's jquery.ui.datepicker library).
   */
  Drupal.behaviors.ipamDatepicker = {
    attach: function (context, settings) {
      once('ipam-datepicker', '[id^=edit-field-date-amended-value], [id^=edit-field-date-amended-value-1]', context)
        .forEach(function (el) {
          $(el).datepicker({
            dateFormat: 'yy-mm-dd',
            altField: 'input[data-drupal-selector=edit-created]',
            altFormat: 'yy/mm/dd 23:59:59',
            changeMonth: true,
            changeYear: true,
            showAnim: 'slideDown',
            showOn: 'both',
            buttonImage: "data:image/svg+xml,%3C%3Fxml version='1.0' encoding='iso-8859-1'%3F%3E%3C!-- Generator: Adobe Illustrator 16.0.0, SVG Export Plug-In . SVG Version: 6.00 Build 0) --%3E%3C!DOCTYPE svg PUBLIC '-//W3C//DTD SVG 1.1//EN' 'http://www.w3.org/Graphics/SVG/1.1/DTD/svg11.dtd'%3E%3Csvg version='1.1' id='Capa_1' xmlns='http://www.w3.org/2000/svg' xmlns:xlink='http://www.w3.org/1999/xlink' x='0px' y='0px' width='511.634px' height='511.634px' viewBox='0 0 511.634 511.634' style='enable-background:new 0 0 511.634 511.634;' xml:space='preserve'%3E%3Cg%3E%3Cpath d='M482.513,83.942c-7.225-7.233-15.797-10.85-25.694-10.85h-36.541v-27.41c0-12.56-4.477-23.315-13.422-32.261 C397.906,4.475,387.157,0,374.591,0h-18.268c-12.565,0-23.318,4.475-32.264,13.422c-8.949,8.945-13.422,19.701-13.422,32.261v27.41 h-109.63v-27.41c0-12.56-4.475-23.315-13.422-32.261C178.64,4.475,167.886,0,155.321,0H137.05 c-12.562,0-23.317,4.475-32.264,13.422c-8.945,8.945-13.421,19.701-13.421,32.261v27.41H54.823c-9.9,0-18.464,3.617-25.697,10.85 c-7.233,7.232-10.85,15.8-10.85,25.697v365.453c0,9.89,3.617,18.456,10.85,25.693c7.232,7.231,15.796,10.849,25.697,10.849h401.989 c9.897,0,18.47-3.617,25.694-10.849c7.234-7.234,10.852-15.804,10.852-25.693V109.639 C493.357,99.739,489.743,91.175,482.513,83.942z M137.047,475.088H54.823v-82.23h82.224V475.088z M137.047,374.59H54.823v-91.358 h82.224V374.59z M137.047,264.951H54.823v-82.223h82.224V264.951z M130.627,134.333c-1.809-1.809-2.712-3.946-2.712-6.423V45.686 c0-2.474,0.903-4.617,2.712-6.423c1.809-1.809,3.946-2.712,6.423-2.712h18.271c2.474,0,4.617,0.903,6.423,2.712 c1.809,1.807,2.714,3.949,2.714,6.423v82.224c0,2.478-0.909,4.615-2.714,6.423c-1.807,1.809-3.946,2.712-6.423,2.712H137.05 C134.576,137.046,132.436,136.142,130.627,134.333z M246.683,475.088h-91.365v-82.23h91.365V475.088z M246.683,374.59h-91.365 v-91.358h91.365V374.59z M246.683,264.951h-91.365v-82.223h91.365V264.951z M356.323,475.088h-91.364v-82.23h91.364V475.088z M356.323,374.59h-91.364v-91.358h91.364V374.59z M356.323,264.951h-91.364v-82.223h91.364V264.951z M349.896,134.333 c-1.807-1.809-2.707-3.946-2.707-6.423V45.686c0-2.474,0.9-4.617,2.707-6.423c1.808-1.809,3.949-2.712,6.427-2.712h18.268 c2.478,0,4.617,0.903,6.427,2.712c1.808,1.807,2.707,3.949,2.707,6.423v82.224c0,2.478-0.903,4.615-2.707,6.423 c-1.807,1.809-3.949,2.712-6.427,2.712h-18.268C353.846,137.046,351.697,136.142,349.896,134.333z M456.812,475.088h-82.228v-82.23 h82.228V475.088z M456.812,374.59h-82.228v-91.358h82.228V374.59z M456.812,264.951h-82.228v-82.223h82.228V264.951z'/%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3Cg%3E%3C/g%3E%3C/svg%3E%0A",
            buttonImageOnly: true,
            beforeShow: function (input, inst) {
              // Handle calendar position before showing it. Not supported by
              // Datepicker itself (for now) so we need to use its internal
              // variables.
              var calendar = inst.dpDiv;

              // Dirty hack, but we can't do anything without it (for now, in
              // jQuery UI 1.8.20).
              setTimeout(function () {
                calendar.position({
                  my: 'left top',
                  at: 'left bottom',
                  collision: 'none',
                  of: input
                });
              }, 1);
            }
          });
        });
    }
  };

  /**
   * Misc page behaviors: help flyout, external links, amended-reasons
   * view header. Nav folder toggling and active-trail expansion live in
   * Drupal.behaviors.ipamToc below.
   */
  Drupal.behaviors.ipamMisc = {
    attach: function (context, settings) {
      once('ipam-misc-flyout', '.help-link', context).forEach(function (el) {
        $(el).on('click', function () {
          $('.flyout-container').show('slide', {direction: 'left'}, 500);
        });
      });

      once('ipam-misc-flyout', '.close-link', context).forEach(function (el) {
        $(el).on('click', function () {
          $('.flyout-container').hide('slide', {direction: 'right'}, 500);
        });
      });

      once('ipam-misc-extlink', "a:not([href^='#']):not([href^='/']):not([href^='node/']):not([href=''])", context)
        .forEach(function (el) {
          el.setAttribute('target', '_blank');
        });

      once('ipam-misc-amended', '.view-amended-reasons', context).forEach(function (el) {
        var $view = $(el);
        $view.prepend("<input type='checkbox' id='chck1'>");
        $view.find('.view-header').replaceWith('<label for="chck1" class="mt-3 h4">Amended Reasons</label>');
      });
    }
  };

})(jQuery, Drupal, once);
