<?php

/**
 * @file
 * Checks the theme settings registration in a disposable Drupal site.
 */

use Symfony\Component\Yaml\Yaml;

$typed = Drupal::service('config.typed');
if (!$typed->hasConfigSchema('ipam.settings')) {
  throw new RuntimeException('IPAM settings must have a registered schema.');
}
$path = DRUPAL_ROOT . '/' . Drupal::service('extension.list.theme')->getPath('ipam');

// Check the install defaults regardless of settings saved on the test site.
$defaults = Yaml::parseFile($path . '/config/install/ipam.settings.yml');
// Include the flyout settings saved by Drupal's Barrio theme settings form.
$saved = $defaults + [
  'bootstrap_barrio_region_clean_flyout' => 0,
  'bootstrap_barrio_region_class_flyout' => 'row',
];
$settings = $typed->createFromNameAndData('ipam.settings', $saved);

// Check custom IPAM fields and one inherited Barrio field.
$types = [
  'ipam_breadcrumbs_enabled' => 'boolean',
  'ipam_custom_css' => 'string',
  'bootstrap_barrio_library' => 'string',
  'bootstrap_barrio_region_clean_flyout' => 'integer',
  'bootstrap_barrio_region_class_flyout' => 'string',
];
foreach ($types as $key => $type) {
  if ($settings->get($key)->getDataDefinition()->getDataType() !== $type) {
    throw new RuntimeException("Incorrect schema type for $key.");
  }
}
if ($defaults['ipam_breadcrumbs_enabled'] !== TRUE || $defaults['ipam_custom_css'] !== '') {
  throw new RuntimeException('Unexpected IPAM settings defaults.');
}
$violations = $settings->validate();
if (count($violations) > 0) {
  throw new RuntimeException((string) $violations);
}
echo "IPAM defaults and inherited Barrio settings schema checks passed\n";
