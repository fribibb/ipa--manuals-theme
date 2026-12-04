<?php

/**
 * @file
 * Checks maintained templates, YAML and declared library assets in Drupal.
 */

use Symfony\Component\Yaml\Yaml;
use Twig\Source;

$path = DRUPAL_ROOT . '/' . Drupal::service('extension.list.theme')->getPath('ipam');
$twig = Drupal::service('twig');
$templates = 0;
$assets = 0;

// Parse Twig with the site's extensions so template syntax errors surface here.
foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator($path . '/templates')) as $file) {
  if ($file->isFile() && str_ends_with($file->getFilename(), '.twig')) {
    $twig->parse($twig->tokenize(new Source(file_get_contents($file->getPathname()), $file->getPathname())));
    $templates++;
  }
}
foreach (glob($path . '/*.yml') as $file) {
  Yaml::parseFile($file);
}
foreach (new RecursiveIteratorIterator(new RecursiveDirectoryIterator($path . '/config')) as $file) {
  if ($file->isFile() && str_ends_with($file->getFilename(), '.yml')) {
    Yaml::parseFile($file->getPathname());
  }
}

// Resolve libraries and dependencies through Drupal's discovery service.
$discovery = Drupal::service('library.discovery');
foreach (Yaml::parseFile($path . '/ipam.libraries.yml') as $name => $library) {
  if (!$discovery->getLibraryByName('ipam', $name)) {
    throw new RuntimeException("Drupal cannot discover ipam/$name.");
  }
  foreach ($library['dependencies'] ?? [] as $dependency) {
    [$extension, $dependency_name] = explode('/', $dependency);
    if (!$discovery->getLibraryByName($extension, $dependency_name)) {
      throw new RuntimeException("Missing library dependency: $dependency.");
    }
  }
  $files = $library['js'] ?? [];
  foreach ($library['css'] ?? [] as $group) {
    $files += $group;
  }
  foreach ($files as $file => $options) {
    if ($name === 'datepicker' && str_ends_with($file, '/ui/widget.js')) {
      throw new RuntimeException('The datepicker library includes the unused Widget Factory.');
    }
    if (preg_match('@^(?:https?:)?//@', $file)) {
      continue;
    }
    $asset = str_starts_with($file, '/') ? DRUPAL_ROOT . $file : $path . '/' . $file;
    if (!is_file($asset)) {
      throw new RuntimeException("Missing library asset: $file.");
    }
    $assets++;
  }
}
echo "$templates Twig templates, YAML and $assets library assets passed\n";
