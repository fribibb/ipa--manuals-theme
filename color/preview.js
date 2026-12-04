/**
 * @file
 * Live Color module preview for IPAM, adapted from Bartik.
 * Edit this source directly. The preview no longer uses a transpiled copy.
 */

(function ($, Drupal, drupalSettings) {
  Drupal.color = {
    logoChanged: false,
    callback(context, settings, $form) {
      const $preview = $form.find('.color-preview');
      if (!$preview.length) {
        return;
      }

      const $palette = $form.find('.js-color-palette');
      const paletteColor = (name) => $palette.find(`input[name="palette[${name}]"]`).val();

      // Change the logo to the real one.
      if (!this.logoChanged) {
        $preview.find('.color-preview-logo img').attr('src', drupalSettings.color.logo);
        this.logoChanged = true;
      }

      // Remove the logo if the setting is toggled off.
      if (drupalSettings.color.logo === null) {
        $preview.find('.color-preview-logo').remove();
      }

      const text = '.color-preview-page-title, .color-preview-main h2, .preview-content';

      // Solid background.
      $preview.css('background-color', paletteColor('bg'));

      // Text preview.
      $preview.find(text).css('color', paletteColor('text'));
      $preview.find('.color-preview-content a').css('color', paletteColor('link'));
      $preview.find('.preview-button').css({
        '--preview-button-color': paletteColor('button'),
        '--preview-button-hover': paletteColor('buttonhover'),
      });

      // Sidebar block.
      $preview.find('.color-preview-sidebar .color-preview-block').css({
        'background-color': paletteColor('sidebar'),
        'border-color': paletteColor('sidebarborders'),
      });

      // Footer wrapper background.
      $preview.find('.color-preview-footer-wrapper').css('background-color', paletteColor('footer'));

      // Colour the header sections that replaced the old gradient.
      $preview.find('.color-preview-header-top').css('background-color', paletteColor('top'));
      $preview.find('.color-preview-header').css('background-color', paletteColor('bottom'));
      $preview.find('.color-preview-site-name').css('color', paletteColor('titleslogan'));
    },
  };
})(jQuery, Drupal, drupalSettings);
