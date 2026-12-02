<?php

/**
 * @file
 * Checks that the optional Color preview references real IPAM assets.
 */

use Drupal\Core\Extension\ThemeSettingsProvider;

$path = DRUPAL_ROOT . '/' . Drupal::service('extension.list.theme')->getPath('ipam');
include $path . '/color/color.inc';

// Drupal copies these files when it generates a Color scheme.
foreach ($info['copy'] as $asset) {
  if (!is_file($path . '/' . $asset)) {
    throw new RuntimeException("Missing Color copy asset: $asset.");
  }
}

// Resolve the preview library through Drupal to check both scripts and styles.
[$extension, $name] = explode('/', $info['preview_library']);
$library = Drupal::service('library.discovery')->getLibraryByName($extension, $name);
if (empty($library['js']) || empty($library['css'])) {
  throw new RuntimeException('Color preview must declare its scripts and styles.');
}

// The preview should reflect the logo selected in the theme settings.
$expected = Drupal::service(ThemeSettingsProvider::class)->getSetting('logo.url', 'ipam');
if ($info['#attached']['drupalSettings']['color']['logo'] !== $expected) {
  throw new RuntimeException('Color preview must use the IPAM logo setting.');
}
echo "Optional Color preview library and logo checks passed\n";
