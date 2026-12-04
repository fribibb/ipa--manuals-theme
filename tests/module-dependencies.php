<?php

/**
 * @file
 * Checks that required template functions cannot be removed from the site.
 */

// Check that Drupal blocks uninstalling Twig Tweak.
$reasons = Drupal::service('module_required_by_themes_uninstall_validator')->validate('twig_tweak');
if (!$reasons) {
  throw new RuntimeException('Twig Tweak must be protected from uninstall while IPAM is installed.');
}
echo "Twig Tweak is protected by the installed theme dependency\n";
