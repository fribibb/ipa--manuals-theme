/**
 * @file
 * Live Color module preview for IPAM, adapted from Bartik.
 * Edit this source directly. The preview no longer uses a transpiled copy.
 */

(function ($, Drupal, drupalSettings) {
  Drupal.color = {
    logoChanged: false,
    callback: function callback(context, settings, $form) {
      // Change the logo to the real one.
      if (!this.logoChanged) {
        $('.color-preview .color-preview-logo img').attr('src', drupalSettings.color.logo);
        this.logoChanged = true;
      }

      // Remove the logo if the setting is toggled off.
      if (drupalSettings.color.logo === null) {
        $('div').remove('.color-preview-logo');
      }

      const $colorPreview = $form.find('.color-preview');
      const $colorPalette = $form.find('.js-color-palette');

      // Solid background.
      $colorPreview.css('backgroundColor', $colorPalette.find('input[name="palette[bg]"]').val());

      // Text preview.
      $colorPreview
        .find('.color-preview-page-title, .color-preview-main h2, .color-preview .preview-content')
        .css('color', $colorPalette.find('input[name="palette[text]"]').val());
      $colorPreview
        .find('.color-preview-content a')
        .css('color', $colorPalette.find('input[name="palette[link]"]').val());
      $colorPreview
        .find('.preview-button')
        .css('background-color', $colorPalette.find('input[name="palette[button]"]').val());
      $colorPreview
        .find('.preview-button')
        .css('border-color', $colorPalette.find('input[name="palette[button]"]').val());
      $colorPreview.find('.preview-button').hover(
        function () {
          $(this).css('background-color', $colorPalette.find('input[name="palette[buttonhover]"]').val());
        },
        function () {
          $(this).css('background-color', $colorPalette.find('input[name="palette[button]"]').val());
        },
      );

      // Sidebar block.
      const $colorPreviewBlock = $colorPreview.find('.color-preview-sidebar .color-preview-block');
      $colorPreviewBlock.css('background-color', $colorPalette.find('input[name="palette[sidebar]"]').val());
      $colorPreviewBlock.css('border-color', $colorPalette.find('input[name="palette[sidebarborders]"]').val());

      // Footer wrapper background.
      $colorPreview
        .find('.color-preview-footer-wrapper')
        .css('background-color', $colorPalette.find('input[name="palette[footer]"]').val());

      // Colour the header sections that replaced the old gradient.
      $colorPreview
        .find('.color-preview-header-top')
        .css('background-color', $colorPalette.find('input[name="palette[top]"]').val());
      $colorPreview
        .find('.color-preview-header')
        .css('background-color', $colorPalette.find('input[name="palette[bottom]"]').val());

      $colorPreview
        .find('.color-preview-site-name')
        .css('color', $colorPalette.find('input[name="palette[titleslogan]"]').val());
    },
  };
})(jQuery, Drupal, drupalSettings);
